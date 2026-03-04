import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Chessboard } from 'react-chessboard';
import { useGame } from '../context/GameContext';
import { useGameEngine } from '../hooks/useGameEngine';
import PlayerCard from '../components/PlayerCard';
import MoveHistory from '../components/MoveHistory';
import ResultModal from '../components/ResultModal';

export default function GamePage() {
    const navigate = useNavigate();
    const { config, clearConfig } = useGame();
    const {
        fen, moveHistory, status, statusMessage, result,
        isRunning, lastThought, startGame, stopGame, resetGame,
    } = useGameEngine();

    const [boardWidth, setBoardWidth] = useState(480);

    useEffect(() => {
        if (!config) { navigate('/'); return; }
        startGame(config, config.delay || 2000);

        return () => stopGame();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        const updateBoard = () => {
            const size = Math.min(window.innerWidth * 0.42, 520, window.innerHeight * 0.6);
            setBoardWidth(Math.max(280, size));
        };
        updateBoard();
        window.addEventListener('resize', updateBoard);
        return () => window.removeEventListener('resize', updateBoard);
    }, []);

    if (!config) return null;

    const currentTurn = fen?.split(' ')[1]; // 'w' or 'b'
    const whiteThinking = status === 'thinking' && currentTurn === 'w';
    const blackThinking = status === 'thinking' && currentTurn === 'b';

    const whiteMoves = moveHistory.filter((m) => m.color === 'w');
    const blackMoves = moveHistory.filter((m) => m.color === 'b');
    const lastWhiteMove = whiteMoves[whiteMoves.length - 1]?.san;
    const lastBlackMove = blackMoves[blackMoves.length - 1]?.san;

    const handleNewGame = () => {
        resetGame();
        clearConfig();
        navigate('/');
    };

    const handleRematch = () => {
        resetGame();
        setTimeout(() => {
            startGame(config, config.delay || 2000);
        }, 100);
    };

    return (
        <div className="game-page">
            <header className="game-header">
                <div className="game-logo" onClick={handleNewGame} title="Back to setup">
                    ♟️ <span>AI Chess Battle</span>
                </div>
                <div className="game-controls">
                    {isRunning ? (
                        <button className="ctrl-btn danger" onClick={stopGame}>⏹ Stop</button>
                    ) : status === 'idle' && (
                        <button className="ctrl-btn" onClick={() => startGame(config, config.delay || 2000)}>▶ Resume</button>
                    )}
                    <button className="ctrl-btn" onClick={handleNewGame}>⚙️ New Setup</button>
                </div>
            </header>

            <div className="game-content">
                {/* White Player */}
                <div className="player-panel left-panel">
                    <PlayerCard
                        side="w"
                        config={config.white}
                        lastMove={lastWhiteMove}
                        isThinking={whiteThinking}
                        moveCount={whiteMoves.length}
                    />
                    <MoveHistory moveHistory={moveHistory} />
                </div>

                {/* Board */}
                <div className="board-area">
                    <div className="board-wrapper" style={{ width: boardWidth }}>
                        <Chessboard
                            id="BasicBoard"
                            position={fen}
                            boardWidth={boardWidth}
                            arePiecesDraggable={false}
                            animationDuration={300}
                            customBoardStyle={{
                                borderRadius: '8px',
                                boxShadow: '0 0 40px rgba(124, 58, 237, 0.35)',
                            }}
                            customDarkSquareStyle={{ backgroundColor: '#4a3268' }}
                            customLightSquareStyle={{ backgroundColor: '#c8b8e8' }}
                        />
                    </div>

                    {/* Status Bar */}
                    <div className={`status-bar ${status}`}>
                        <div className="status-indicator" />
                        <span>{statusMessage || 'Ready'}</span>
                    </div>

                    {/* Turn indicator */}
                    {status === 'playing' || status === 'thinking' ? (
                        <div className="turn-indicator">
                            <div className={`turn-dot ${currentTurn === 'w' ? 'turn-white' : 'turn-black'}`} />
                            <span>{currentTurn === 'w' ? 'White' : 'Black'} to move</span>
                        </div>
                    ) : null}
                </div>

                {/* Black Player */}
                <div className="player-panel right-panel">
                    <PlayerCard
                        side="b"
                        config={config.black}
                        lastMove={lastBlackMove}
                        isThinking={blackThinking}
                        moveCount={blackMoves.length}
                    />
                    {/* LLM Thought Bubble */}
                    <div className="thought-panel">
                        <div className="thought-header">🤖 AI Responses</div>
                        {lastThought.w && (
                            <div className="thought-entry">
                                <span className="thought-side white">♔ White:</span>
                                <code>{lastThought.w}</code>
                            </div>
                        )}
                        {lastThought.b && (
                            <div className="thought-entry">
                                <span className="thought-side black">♚ Black:</span>
                                <code>{lastThought.b}</code>
                            </div>
                        )}
                        {!lastThought.w && !lastThought.b && (
                            <p className="thought-empty">Responses will appear here…</p>
                        )}
                    </div>
                </div>
            </div>

            {/* Result Modal */}
            {result && (
                <ResultModal
                    result={result}
                    whiteConfig={config.white}
                    blackConfig={config.black}
                    onPlayAgain={handleRematch}
                    onNewGame={handleNewGame}
                />
            )}
        </div>
    );
}
