/**
 * Gemini LLM client — uses the stable /v1 REST endpoint.
 * Supports all current models: gemini-2.0-flash, gemini-1.5-pro, etc.
 */

function buildSystemPrompt(color) {
    return `You are a chess grandmaster playing as ${color === 'w' ? 'White' : 'Black'} in a competitive chess match.

CRITICAL RULES:
- Respond with ONLY a single chess move in Standard Algebraic Notation (SAN). Examples: e4, Nf3, O-O, Qxd5+
- Do NOT include explanations, analysis, move numbers, punctuation after the move, or any other text.
- Your response must be exactly one word — the SAN move only.`;
}

function buildUserPrompt(fen, pgn, illegalAttempt, legalMoves) {
    let prompt = `Current board position (FEN): ${fen}\n\nGame history (PGN): ${pgn || '(Game just started)'}\n\n`;

    if (legalMoves && legalMoves.length > 0) {
        prompt += `Valid legal moves for your turn: ${legalMoves.join(', ')}\n\n`;
    }

    if (illegalAttempt) {
        prompt += `⚠️ Your previous move "${illegalAttempt}" was ILLEGAL and rejected.\n`;
        prompt += `You MUST choose exactly one of the valid legal moves listed above. Output only the SAN move.`;
    } else {
        prompt += `It is your turn. You MUST choose exactly one of the valid legal moves listed above. Output only the SAN move.`;
    }

    return prompt;
}

function extractMove(rawText, legalMoves) {
    if (!rawText) return null;
    let cleaned = rawText.trim().replace(/\*\*/g, '').replace(/`/g, '');

    // Attempt to find a direct match in legalMoves
    if (legalMoves && legalMoves.length > 0) {
        // Try to match the exact SAN move in the text
        for (const lm of legalMoves) {
            const escapedLm = lm.replace(/[+#=]/g, '\\$&');
            const regex = new RegExp(`(^|\\s|[.,!?;:\\[\\(])${escapedLm}($|\\s|[.,!?;:\\]\\)])`);
            if (regex.test(cleaned)) {
                return lm;
            }
        }

        // Try to handle common LLM pawn notations like "Pe4" or "e2-e4"
        for (const lm of legalMoves) {
            // Check if lm is a pawn move (doesn't start with upper case piece letter or O)
            if (!/^[KQRBN]/.test(lm) && lm !== 'O-O' && lm !== 'O-O-O') {
                const sqMatch = lm.match(/([a-h][1-8])/);
                if (sqMatch) {
                    const dest = sqMatch[1];
                    const promoMatch = lm.match(/=([QRBN])/);
                    const promo = promoMatch ? promoMatch[1] : '';

                    const prefixes = [
                        `P[-x\\s]*`,
                        `pawn[\\s\\w]*`,
                        `[a-h][1-8]?[-x\\s]*`
                    ];
                    const prefixGroup = `(?:${prefixes.join('|')})?`;
                    const promoSuffix = promo ? `(?:=?${promo})?` : '';

                    const regex = new RegExp(`(^|\\s|[.,!?;:\\[\\(])${prefixGroup}${dest}${promoSuffix}($|\\s|[.,!?;:\\]\\)])`, 'i');
                    if (regex.test(cleaned)) {
                        return lm;
                    }
                }
            }
        }
    }

    // Fallback original extraction
    cleaned = cleaned.replace(/^\d+\.\s*\.?\s*/, '');
    const firstWord = cleaned.split(/\s+/)[0];
    return firstWord.replace(/[.,!?;:]+$/, '') || null;
}

/**
 * Call Gemini via the v1 (stable) REST API.
 * @param {string} model   - Gemini model ID e.g. 'gemini-2.0-flash'
 * @param {string} apiKey  - Google AI API key
 * @param {string} color   - 'w' | 'b'
 * @param {string} fen     - current board FEN
 * @param {string} pgn     - current game PGN
 * @param {string|null} illegalAttempt
 * @param {string[]} legalMoves
 */
export async function callLLM({ provider = 'google', model, apiKey, customModelUrl, color, fen, pgn, illegalAttempt = null, legalMoves = [] }) {
    const systemPrompt = buildSystemPrompt(color);
    const userPrompt = buildUserPrompt(fen, pgn, illegalAttempt, legalMoves);

    if (provider === 'ollama') {
        // Always proxy through Vite (/api/chat → localhost:11434/api/chat)
        // This avoids browser CORS / ERR_CONNECTION_REFUSED to localhost:11434
        const url = '/api/chat';

        const body = {
            model: model,
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userPrompt }
            ],
            stream: false,
            options: {
                temperature: 0.3,
                top_p: 0.8,
                num_predict: 10,        // Limit output to ~1 move token
                stop: ['\n', ' ', '.'], // Stop at whitespace/newline after the move
            }
        };

        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        });

        if (!response.ok) {
            const errText = await response.text();
            throw new Error(`Ollama API error ${response.status}: ${errText}`);
        }

        const data = await response.json();
        const text = data?.message?.content;
        return extractMove(text, legalMoves);
    }

    // Google Gemini (default fallback)
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    const body = {
        contents: [{ role: 'user', parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }],
        generationConfig: {
            temperature: 0.3,
            maxOutputTokens: 20,
            topP: 0.8,
        },
    };

    const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
    });

    if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err?.error?.message || `Gemini API error ${response.status}`);
    }

    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    return extractMove(text, legalMoves);
}
