import { PROVIDERS } from '../config/models';

export default function PlayerCard({ side, config, lastMove, isThinking, moveCount }) {
    const colorLabel = side === 'w' ? 'White' : 'Black';
    const pieceIcon = side === 'w' ? '♔' : '♚';

    // config may be null initially, provide fallback
    const currentProvider = config ? PROVIDERS[config.provider] : PROVIDERS['google'];

    return (
        <div className={`player-card ${side === 'w' ? 'white-player' : 'black-player'} ${isThinking ? 'is-thinking' : ''}`}>
            <div className="player-header">
                <span className="piece-icon">{pieceIcon}</span>
                <div className="player-info">
                    <span className="player-color">{colorLabel}</span>
                    <span className="provider-badge">{currentProvider?.logo} {currentProvider?.name}</span>
                </div>
                {isThinking && (
                    <div className="thinking-dots">
                        <span />
                        <span />
                        <span />
                    </div>
                )}
            </div>

            {config && (
                <div className="player-model">
                    <span className="model-name">{config.modelName}</span>
                </div>
            )}

            <div className="player-stats">
                <div className="stat">
                    <span className="stat-label">Moves</span>
                    <span className="stat-value">{moveCount}</span>
                </div>
                <div className="stat">
                    <span className="stat-label">Last</span>
                    <span className="stat-value move-san">{lastMove || '—'}</span>
                </div>
            </div>

            {isThinking && (
                <div className="thinking-bar">
                    <div className="thinking-bar-fill" />
                </div>
            )}
        </div>
    );
}
