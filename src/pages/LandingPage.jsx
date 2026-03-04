import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { PROVIDERS } from '../config/models';
import { useGame } from '../context/GameContext';

const DEFAULT_PLAYER = { provider: 'google', model: '', modelName: '', apiKey: '', customModelUrl: '/' };

function PlayerSetup({ side, player, onChange, sharedKey, onSharedKeyChange, isFirstPlayer }) {
    const [showKey, setShowKey] = useState(false);
    const [ollamaModels, setOllamaModels] = useState([]);
    const [isLoadingModels, setIsLoadingModels] = useState(false);
    const [modelFetchError, setModelFetchError] = useState('');

    const colorLabel = side === 'w' ? 'White ♔' : 'Black ♚';
    const currentProvider = PROVIDERS[player.provider];

    useEffect(() => {
        if (player.provider !== 'ollama') return;

        let active = true;
        const fetchModels = async () => {
            setIsLoadingModels(true);
            setModelFetchError('');
            try {
                // Always use the Vite proxy route — avoids browser CORS / connection issues
                const response = await fetch('/api/tags');
                if (!response.ok) throw new Error('Failed to fetch models');
                const data = await response.json();
                if (active && data.models) {
                    const models = data.models.map(m => ({ id: m.name, name: m.name }));
                    setOllamaModels(models);
                }
            } catch (err) {
                if (active) {
                    setOllamaModels([]);
                    setModelFetchError('Could not connect to Ollama');
                }
            } finally {
                if (active) setIsLoadingModels(false);
            }
        };

        const timeoutId = setTimeout(fetchModels, 300);
        return () => {
            active = false;
            clearTimeout(timeoutId);
        };
    }, [player.provider]);

    return (
        <div className={`setup-card ${side === 'w' ? 'setup-white' : 'setup-black'}`}>
            <div className="setup-card-header">
                <h3>{colorLabel}</h3>
                <span className="side-label">{side === 'w' ? 'Moves First' : 'Responds'}</span>
            </div>

            {/* Provider Selection */}
            <div className="form-group">
                <label>AI Provider</label>
                <div className="provider-buttons">
                    {Object.values(PROVIDERS).map((p) => (
                        <button
                            key={p.id}
                            type="button"
                            className={`provider-btn ${player.provider === p.id ? 'active' : ''}`}
                            onClick={() => onChange({ ...player, provider: p.id, model: '', modelName: '' })}
                        >
                            {p.logo} {p.name}
                        </button>
                    ))}
                </div>
            </div>

            {/* Model Selection */}
            <div className="form-group">
                <label>
                    Model
                    {isLoadingModels && <span className="label-note"> • Loading...</span>}
                    {modelFetchError && <span className="label-note" style={{ color: '#ff5a00' }}> • {modelFetchError}</span>}
                </label>
                <select
                    className="form-select"
                    value={player.model}
                    onChange={(e) => {
                        if (e.target.value === 'custom') {
                            onChange({ ...player, model: 'custom', modelName: 'Custom Type-in' });
                            return;
                        }
                        const modelsList = player.provider === 'ollama' && ollamaModels.length > 0 ? ollamaModels : currentProvider.models;
                        const found = modelsList.find((m) => m.id === e.target.value);
                        onChange({ ...player, model: e.target.value, modelName: found?.name || '' });
                    }}
                >
                    <option value="">Select a model…</option>
                    {(player.provider === 'ollama' && ollamaModels.length > 0 ? ollamaModels : currentProvider.models).map((m) => (
                        <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                    {player.provider === 'ollama' && <option value="custom">Custom (Type below)</option>}
                </select>
            </div>

            {/* Custom Model Input (Ollama only) */}
            {player.provider === 'ollama' && player.model === 'custom' && (
                <div className="form-group">
                    <label>Custom Model Name</label>
                    <input
                        type="text"
                        className="form-input"
                        placeholder="e.g. llama3:latest"
                        value={player.modelName === 'Custom Type-in' ? '' : player.modelName}
                        onChange={(e) => onChange({ ...player, modelName: e.target.value })}
                    />
                </div>
            )}

            {/* Ollama URL (Ollama only) */}
            {player.provider === 'ollama' && (
                <div className="form-group">
                    <label>
                        Ollama Base URL
                        <span className="label-note"> • must allow CORS</span>
                    </label>
                    <input
                        type="text"
                        className="form-input"
                        placeholder="/"
                        value={player.customModelUrl}
                        onChange={(e) => onChange({ ...player, customModelUrl: e.target.value })}
                        autoComplete="off"
                        spellCheck={false}
                    />
                </div>
            )}

            {/* API Key (Google only) — first player shows it, second player uses shared key */}
            {player.provider === 'google' && (
                isFirstPlayer ? (
                    <div className="form-group">
                        <label>
                            Google AI API Key
                            <span className="label-note"> • stored in session only</span>
                        </label>
                        <div className="key-input-wrapper">
                            <input
                                type={showKey ? 'text' : 'password'}
                                className="form-input"
                                placeholder="Google AI API Key (both players)"
                                value={sharedKey}
                                onChange={(e) => onSharedKeyChange(e.target.value)}
                                autoComplete="off"
                                spellCheck={false}
                            />
                            <button
                                type="button"
                                className="key-toggle"
                                onClick={() => setShowKey((s) => !s)}
                                title={showKey ? 'Hide key' : 'Show key'}
                            >
                                {showKey ? '🙈' : '👁️'}
                            </button>
                        </div>
                        <p className="key-hint">One key is used for both players</p>
                    </div>
                ) : (
                    <div className="form-group">
                        <div className="key-shared-note">🔑 Uses the same API key as White</div>
                    </div>
                )
            )}
        </div>
    );
}

export default function LandingPage() {
    const navigate = useNavigate();
    const { setConfig } = useGame();
    const [white, setWhite] = useState({ ...DEFAULT_PLAYER });
    const [black, setBlack] = useState({ ...DEFAULT_PLAYER });
    const [sharedKey, setSharedKey] = useState('');
    const [delay, setDelay] = useState(2000);
    const [errors, setErrors] = useState([]);
    const [ollamaStatus, setOllamaStatus] = useState('checking'); // 'checking' | 'ok' | 'error'
    const [ollamaVersion, setOllamaVersion] = useState('');

    useEffect(() => {
        fetch('/api/version')
            .then(r => r.json())
            .then(d => { setOllamaStatus('ok'); setOllamaVersion(d.version || ''); })
            .catch(() => setOllamaStatus('error'));
    }, []);

    const delayLabels = {
        500: 'Lightning ⚡',
        1000: 'Fast',
        2000: 'Normal',
        3000: 'Slow',
        5000: 'Very Slow 🐢',
    };

    const validate = () => {
        const errs = [];
        if (!white.model) errs.push('Select a model for White');
        if (!black.model) errs.push('Select a model for Black');
        // For Ollama custom type-in, ensure user entered a name
        if (white.provider === 'ollama' && white.model === 'custom' && !white.modelName.trim())
            errs.push('Enter a custom model name for White');
        if (black.provider === 'ollama' && black.model === 'custom' && !black.modelName.trim())
            errs.push('Enter a custom model name for Black');
        if (white.provider === 'google' || black.provider === 'google') {
            if (!sharedKey.trim()) errs.push('Enter your Google AI API key');
        }
        return errs;
    };

    const handleStart = () => {
        const errs = validate();
        if (errs.length) { setErrors(errs); return; }
        setErrors([]);
        setConfig({
            white: { ...white, apiKey: sharedKey },
            black: { ...black, apiKey: sharedKey },
            delay,
        });
        navigate('/game');
    };

    return (
        <div className="landing-page">
            <div className="landing-bg-glow" />

            <header className="landing-header">
                <div className="logo-badge">♟️</div>
                <h1 className="landing-title">
                    AI <span className="gradient-text">Chess Battle</span>
                </h1>
                <p className="landing-subtitle">
                    Watch two AI models fight it out on the chess board — no humans allowed.
                </p>
                <div className="powered-by">
                    <span>✦ Powered by</span>
                    <strong>Gemini &amp; Local AI</strong>
                    <span
                        className={`ollama-status ollama-${ollamaStatus}`}
                        title={ollamaStatus === 'ok' ? `Ollama v${ollamaVersion} connected` : 'Ollama not reachable via proxy'}
                    >
                        {ollamaStatus === 'checking' && '🔄 Ollama…'}
                        {ollamaStatus === 'ok' && `🟢 Ollama v${ollamaVersion}`}
                        {ollamaStatus === 'error' && '🔴 Ollama offline'}
                    </span>
                </div>
            </header>

            <div className="setup-grid">
                <PlayerSetup
                    side="w"
                    player={white}
                    onChange={setWhite}
                    sharedKey={sharedKey}
                    onSharedKeyChange={setSharedKey}
                    isFirstPlayer={true}
                />

                <div className="vs-divider">
                    <div className="vs-line" />
                    <span className="vs-text">VS</span>
                    <div className="vs-line" />
                </div>

                <PlayerSetup
                    side="b"
                    player={black}
                    onChange={setBlack}
                    sharedKey={sharedKey}
                    onSharedKeyChange={setSharedKey}
                    isFirstPlayer={false}
                />
            </div>

            {/* Speed Control */}
            <div className="speed-control">
                <label>⚡ Move Speed</label>
                <div className="speed-options">
                    {Object.entries(delayLabels).map(([ms, label]) => (
                        <button
                            key={ms}
                            type="button"
                            className={`speed-btn ${delay === parseInt(ms) ? 'active' : ''}`}
                            onClick={() => setDelay(parseInt(ms))}
                        >
                            {label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Errors */}
            {errors.length > 0 && (
                <div className="error-box">
                    {errors.map((e, i) => <div key={i}>⚠️ {e}</div>)}
                </div>
            )}

            <button id="start-battle-btn" className="start-btn" onClick={handleStart}>
                ⚔️ Start Battle
            </button>

            <footer className="landing-footer">
                <p>
                    Get a free API key at{' '}
                    <a href="https://aistudio.google.com" target="_blank" rel="noreferrer">
                        aistudio.google.com
                    </a>
                    {' '}→ Get API Key
                </p>
                <p className="footer-note">Keys are stored only in your browser session and never sent to any third-party server.</p>
            </footer>
        </div>
    );
}
