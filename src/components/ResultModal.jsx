import { PROVIDERS } from '../config/models';

export default function ResultModal({ result, whiteConfig, blackConfig, onPlayAgain, onNewGame }) {
    if (!result) return null;

    const isWhiteWinner = result.winner === 'White';
    const isDraw = !result.winner;
    const winnerConfig = isDraw ? null : (isWhiteWinner ? whiteConfig : blackConfig);
    const winnerProvider = winnerConfig ? PROVIDERS[winnerConfig.provider] : null;


    return (
        <div className="modal-overlay">
            <div className="result-modal">
                <div className="result-icon">
                    {isDraw ? '🤝' : '🏆'}
                </div>

                <h2 className="result-title">
                    {isDraw ? 'Draw!' : `${result.winner} Wins!`}
                </h2>

                {winnerProvider && (
                    <div className="result-winner-info" style={{ color: winnerProvider.color }}>
                        {winnerProvider.logo} {winnerConfig.modelName}
                    </div>
                )}

                <p className="result-method">{result.method}</p>

                <div className="result-separator" />

                <div className="result-players">
                    <div className="result-player">
                        <span className="rp-icon">♔</span>
                        <span className="rp-name">{whiteConfig?.modelName || 'White'}</span>
                        {result.winner === 'White' && <span className="rp-crown">👑</span>}
                    </div>
                    <div className="result-vs">vs</div>
                    <div className="result-player">
                        <span className="rp-icon">♚</span>
                        <span className="rp-name">{blackConfig?.modelName || 'Black'}</span>
                        {result.winner === 'Black' && <span className="rp-crown">👑</span>}
                    </div>
                </div>

                <div className="result-actions">
                    <button className="btn-primary" onClick={onPlayAgain}>
                        🔄 Rematch
                    </button>
                    <button className="btn-secondary" onClick={onNewGame}>
                        ⚙️ New Setup
                    </button>
                </div>
            </div>
        </div>
    );
}
