import { createContext, useContext, useState } from 'react';

const GameContext = createContext(null);

export function GameProvider({ children }) {
    const [config, setConfig] = useState(() => {
        // Try restoring from sessionStorage on load
        try {
            const saved = sessionStorage.getItem('chessLLM_config');
            return saved ? JSON.parse(saved) : null;
        } catch {
            return null;
        }
    });

    const saveConfig = (newConfig) => {
        setConfig(newConfig);
        try {
            sessionStorage.setItem('chessLLM_config', JSON.stringify(newConfig));
        } catch {
            // sessionStorage unavailable — silent fail
        }
    };

    const clearConfig = () => {
        setConfig(null);
        try {
            sessionStorage.removeItem('chessLLM_config');
        } catch {
            // ignore
        }
    };

    return (
        <GameContext.Provider value={{ config, setConfig: saveConfig, clearConfig }}>
            {children}
        </GameContext.Provider>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useGame() {
    const ctx = useContext(GameContext);
    if (!ctx) throw new Error('useGame must be used within <GameProvider>');
    return ctx;
}
