import { useEffect, useRef } from 'react';

export default function MoveHistory({ moveHistory }) {
    const endRef = useRef(null);

    useEffect(() => {
        endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [moveHistory]);

    // Pair moves: [[w_move, b_move], ...]
    const pairs = [];
    for (let i = 0; i < moveHistory.length; i += 2) {
        pairs.push([moveHistory[i], moveHistory[i + 1]]);
    }

    return (
        <div className="move-history">
            <div className="move-history-header">
                <span>📜 Move History</span>
                <span className="move-count">{moveHistory.length} moves</span>
            </div>
            <div className="move-list">
                {pairs.length === 0 && (
                    <p className="no-moves">No moves yet…</p>
                )}
                {pairs.map(([white, black], idx) => (
                    <div key={idx} className="move-pair">
                        <span className="move-number">{idx + 1}.</span>
                        <span className="move white-move">{white?.san}</span>
                        <span className="move black-move">{black?.san || ''}</span>
                    </div>
                ))}
                <div ref={endRef} />
            </div>
        </div>
    );
}
