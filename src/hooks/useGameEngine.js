import { useState, useRef, useCallback } from 'react';
import { Chess } from 'chess.js';
import { callLLM } from '../utils/llmClient';

const MAX_RETRIES = 3;
const DEFAULT_DELAY = 1500;

export function useGameEngine() {
    const chessRef = useRef(new Chess());
    const [fen, setFen] = useState(chessRef.current.fen());
    const [pgn, setPgn] = useState('');
    const [moveHistory, setMoveHistory] = useState([]); // [{san, color, timestamp}]
    const [status, setStatus] = useState('idle'); // idle | thinking | playing | gameover
    const [statusMessage, setStatusMessage] = useState('');
    const [result, setResult] = useState(null); // {winner, method}
    const [isRunning, setIsRunning] = useState(false);
    const [lastThought, setLastThought] = useState({ w: '', b: '' }); // raw LLM output
    const runningRef = useRef(false);
    const configRef = useRef(null);
    const delayRef = useRef(DEFAULT_DELAY);

    const syncState = () => {
        const game = chessRef.current;
        setFen(game.fen());
        setPgn(game.pgn());
    };

    const checkGameOver = () => {
        const game = chessRef.current;
        if (!game.isGameOver()) return false;

        let winner = null;
        let method = '';

        if (game.isCheckmate()) {
            // The side that just moved wins (opposite of current turn)
            winner = game.turn() === 'w' ? 'Black' : 'White';
            method = 'Checkmate';
        } else if (game.isStalemate()) {
            method = 'Stalemate';
        } else if (game.isInsufficientMaterial()) {
            method = 'Insufficient Material';
        } else if (game.isThreefoldRepetition()) {
            method = 'Threefold Repetition';
        } else if (game.isDraw()) {
            method = 'Draw (50-move rule)';
        }

        setResult({ winner, method });
        setStatus('gameover');
        setStatusMessage(winner ? `🏆 ${winner} wins by ${method}!` : `🤝 Draw — ${method}`);
        setIsRunning(false);
        runningRef.current = false;
        return true;
    };

    const gameLoop = useCallback(async function loop() {
        const game = chessRef.current;

        if (!runningRef.current) return;
        if (checkGameOver()) return;

        const turn = game.turn(); // 'w' | 'b'
        const playerConfig = turn === 'w' ? configRef.current.white : configRef.current.black;
        const colorName = turn === 'w' ? 'White' : 'Black';

        setStatus('thinking');
        setStatusMessage(`${colorName} (${playerConfig.modelName}) is thinking…`);

        let retries = 0;
        let illegalAttempt = null;
        let moveApplied = false;

        while (retries < MAX_RETRIES && !moveApplied) {
            const legalMoves = game.moves();

            try {
                const rawMove = await callLLM({
                    provider: playerConfig.provider,
                    model: playerConfig.model === 'custom' ? playerConfig.modelName : playerConfig.model,
                    apiKey: playerConfig.apiKey,
                    customModelUrl: playerConfig.customModelUrl,
                    color: turn,
                    fen: game.fen(),
                    pgn: game.pgn(),
                    illegalAttempt: retries > 0 ? illegalAttempt : null,
                    legalMoves,
                });

                if (!runningRef.current) return;

                setLastThought((prev) => ({ ...prev, [turn]: rawMove || '(no response)' }));

                if (!rawMove) {
                    retries++;
                    illegalAttempt = '(empty response)';
                    continue;
                }

                try {
                    const moveResult = game.move(rawMove);
                    if (moveResult) {
                        syncState();
                        setMoveHistory((prev) => [
                            ...prev,
                            { san: moveResult.san, color: turn, timestamp: Date.now() },
                        ]);
                        setStatusMessage(`${colorName} played ${moveResult.san}`);
                        moveApplied = true;
                    }
                } catch {
                    illegalAttempt = rawMove;
                    retries++;
                    console.warn(`[ChessLLM] Illegal move by ${colorName}: "${rawMove}" (attempt ${retries}/${MAX_RETRIES})`);
                }
            } catch (apiError) {
                console.error(`[ChessLLM] API error for ${colorName}:`, apiError);
                retries++;
                setStatusMessage(`⚠️ ${colorName} API error: ${apiError.message}. Retrying…`);
                illegalAttempt = null;
            }
        }

        if (!moveApplied) {
            // Forfeit
            const winner = turn === 'w' ? 'Black' : 'White';
            setResult({ winner, method: `Technical Forfeit (${colorName} made ${MAX_RETRIES} illegal moves)` });
            setStatus('gameover');
            setStatusMessage(`💀 ${colorName} forfeited — too many illegal moves! ${winner} wins!`);
            setIsRunning(false);
            runningRef.current = false;
            return;
        }

        if (!runningRef.current) return;
        if (checkGameOver()) return;

        // Continue loop after delay
        setTimeout(() => {
            if (runningRef.current) loop();
        }, delayRef.current);
    }, []);

    const startGame = useCallback((config, delay = DEFAULT_DELAY) => {
        chessRef.current = new Chess();
        configRef.current = config;
        delayRef.current = delay;
        runningRef.current = true;

        setFen(chessRef.current.fen());
        setPgn('');
        setMoveHistory([]);
        setResult(null);
        setStatus('playing');
        setStatusMessage('Game started! White moves first…');
        setIsRunning(true);
        setLastThought({ w: '', b: '' });

        // Kick off first move after short delay
        setTimeout(() => {
            if (runningRef.current) gameLoop();
        }, 800);
    }, [gameLoop]);

    const stopGame = useCallback(() => {
        runningRef.current = false;
        setIsRunning(false);
        setStatus('idle');
        setStatusMessage('Game stopped.');
    }, []);

    const resetGame = useCallback(() => {
        runningRef.current = false;
        chessRef.current = new Chess();
        setFen(chessRef.current.fen());
        setPgn('');
        setMoveHistory([]);
        setResult(null);
        setStatus('idle');
        setStatusMessage('');
        setIsRunning(false);
        setLastThought({ w: '', b: '' });
    }, []);

    return {
        fen,
        pgn,
        moveHistory,
        status,
        statusMessage,
        result,
        isRunning,
        lastThought,
        startGame,
        stopGame,
        resetGame,
    };
}
