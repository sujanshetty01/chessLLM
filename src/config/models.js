export const GEMINI_MODELS = [
    { id: 'gemini-3.1-pro-preview', name: 'Gemini 3.1 Pro Preview' },
    { id: 'gemini-3-flash-preview', name: 'Gemini 3 Flash Preview' },
    { id: 'gemini-3.1-flash-lite-preview', name: 'Gemini 3.1 Flash-Lite Preview' },
    { id: 'gemini-2.5-pro', name: 'Gemini 2.5 Pro' },
    { id: 'gemini-2.5-flash', name: 'Gemini 2.5 Flash' },
    { id: 'gemini-2.5-flash-lite', name: 'Gemini 2.5 Flash-Lite' },
];

export const PROVIDERS = {
    google: {
        id: 'google',
        name: 'Google Gemini',
        color: '#4285F4',
        logo: '✦',
        models: GEMINI_MODELS
    },
    ollama: {
        id: 'ollama',
        name: 'Ollama (Local)',
        color: '#ff5a00',
        logo: '🦙',
        // Example fallback models, user can usually type it or it can dynamically fetch, but we'll let them type it.
        models: [
            { id: 'llama3:8b', name: 'Llama 3 (8B)' },
            { id: 'llama3:70b', name: 'Llama 3 (70B)' },
            { id: 'mistral', name: 'Mistral' },
            { id: 'phi3', name: 'Phi-3' },
            { id: 'qwen2.5:7b', name: 'Qwen 2.5 (7B)' }
        ]
    }
};
