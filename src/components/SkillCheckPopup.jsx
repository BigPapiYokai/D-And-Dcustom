import { useState, useEffect } from 'react';
import { emit, on } from '../services/socket';
import { rollExpression } from '../utils/dice';

export default function SkillCheckPopup({
  check, // { skill, dc, targetIds, characterId, dmId, ts }
  myId,
  onResult,
}) {
  const [rolled, setRolled] = useState(false);
  const [result, setResult] = useState(null); // { total, success }
  const [expr, setExpr] = useState('d20');

  const isTarget = check.targetIds.includes(myId);

  useEffect(() => {
    // Auto-select dice based on skill if it's a d20-based check
    if (!rolled && expr === 'd20') setExpr('d20');
  }, [check]);

  const handleRoll = () => {
    if (rolled) return;
    const r = rollExpression(expr);
    setRolled(true);
    setResult({ total: r.total, rolls: r.detail });
    // Send result to host (DC known only to host/DM)
    emit('skill:check:result', {
      skill: check.skill,
      total: r.total,
      success: null, // host determines success vs hidden DC
      targetId: myId,
      characterId: check.characterId,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
      <div className="bg-dnd-dark border-2 border-dnd-gold rounded-lg p-6 shadow-2xl max-w-md w-full animate-in fade-in zoom-in duration-300">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-serif font-bold text-dnd-gold">Skill Check</h2>
          <span className="text-xs text-dnd-parchment/50 uppercase tracking-widest">
            {isTarget ? 'Your turn' : 'Observer'}
          </span>
        </div>

        <div className="mb-4">
          <span className="label">Skill</span>
          <p className="text-lg font-serif font-bold text-dnd-parchment">{check.skill}</p>
        </div>

        {!rolled ? (
          <>
            <p className="text-dnd-parchment/70 mb-4 text-sm">
              The Dungeon Master has called for a {check.skill} check.
              {isTarget ? 'Roll your d20.' : 'Wait for the result.'}
            </p>
            {isTarget && (
              <div className="flex flex-col gap-3">
                <span className="label">Dice expression</span>
                <input
                  className="dnd-input"
                  value={expr}
                  onChange={(e) => setExpr(e.target.value)}
                  placeholder="d20"
                />
                <button
                  className="dnd-btn w-full"
                  onClick={handleRoll}
                  disabled={!expr.trim()}
                >
                  Roll
                </button>
              </div>
            )}
            {!isTarget && (
              <div className="text-center py-4 text-dnd-parchment/50 italic text-sm">
                Waiting for the selected player(s) to roll…
              </div>
            )}
          </>
        )}

        {rolled && result && (
          <div className="text-center space-y-2">
            <div className="flex justify-center gap-2 mb-3">
              {result.rolls.map((d, i) => {
                if (d.type === 'dice') {
                  return (
                    <div key={i} className="flex flex-col items-center gap-1">
                      <span className="text-[10px] text-dnd-gold/60 uppercase">{d.count}d{d.sides}</span>
                      <div className="flex gap-1">
                        {d.rolls.map((r, j) => (
                          <span key={j} className="dice-roll d20">{r}</span>
                        ))}
                      </div>
                    </div>
                  );
                }
                return (
                  <span key={i} className={`dice-roll ${d.value >= 0 ? 'ok' : 'fail'}`}>
                    {d.value >= 0 ? '+' : ''}{d.value}
                  </span>
                );
              })}
            </div>
            <div className="dice-roll ok text-2xl border-2 border-dnd-gold py-1">
              Total: {result.total}
            </div>
            <p className="text-sm text-dnd-parchment/70">
              Result sent to the Dungeon Master.
            </p>
            <button
              className="dnd-btn secondary w-full mt-4"
              onClick={onResult}
            >
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
