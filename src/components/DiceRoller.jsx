import { useState } from 'react';
import { rollExpression } from '../utils/dice';

export default function DiceRoller({ onRoll, disabled, label = 'Roll' }) {
  const [expr, setExpr] = useState('d20');
  const [last, setLast] = useState(null);

  const handleRoll = () => {
    const result = rollExpression(expr);
    setLast(result);
    onRoll({ expression: expr, total: result.total, rolls: result.detail });
  };

  return (
    <div className="card">
      <span className="label">Dice Roller</span>
      <div className="flex gap-2">
        <input
          className="dnd-input"
          value={expr}
          onChange={(e) => setExpr(e.target.value)}
          placeholder="e.g. d20+5"
        />
        <button className="dnd-btn" onClick={handleRoll} disabled={disabled}>
          {label}
        </button>
      </div>
      {last && (
        <div className="mt-3 flex flex-wrap gap-2 items-end">
          {last.detail.map((d, i) => {
            if (d.type === 'dice') {
              return (
                <div key={i} className="flex flex-col items-center gap-1">
                  <span className="text-xs text-dnd-parchment/50 uppercase">
                    {d.count}d{d.sides}
                  </span>
                  <div className="flex gap-1">
                    {d.rolls.map((r, j) => (
                      <span
                        key={j}
                        className={`dice-roll ${r === (d.type === 'dice' && d.sides === 20 ? 20 : 0) ? '' : ''}`}
                      >
                        {r}
                      </span>
                    ))}
                  </div>
                </div>
              );
            }
            return (
              <span key={i} className="dice-roll ${d.value >= 0 ? 'ok' : 'fail'}">
                {d.value >= 0 ? '+' : ''}{d.value}
              </span>
            );
          })}
          <span className="dice-roll ok text-xl border-2 border-dnd-gold">
            = {last.total}
          </span>
        </div>
      )}
    </div>
  );
}
