import { useState } from 'react';
import { rollExpression } from '../utils/dice';

export default function DiceRoller({ onRoll, disabled, label = 'Roll' }) {
  const [expr, setExpr] = useState('d20');
  const [last, setLast] = useState(null);
  const [advantage, setAdvantage] = useState('none'); // none | adv | dis

  const handleRoll = (mode = 'none') => {
    const d20a = Math.floor(Math.random() * 20) + 1;
    const d20b = Math.floor(Math.random() * 20) + 1;
    let finalD20 = d20a;
    let detail = [];

    if (mode === 'adv') {
      finalD20 = Math.max(d20a, d20b);
      detail = [
        { type: 'dice', count: 1, sides: 20, rolls: [d20a], sign: 1, total: d20a },
        { type: 'dice', count: 1, sides: 20, rolls: [d20b], sign: 1, total: d20b },
        { type: 'flat', value: 0, sign: 1 },
      ];
    } else if (mode === 'dis') {
      finalD20 = Math.min(d20a, d20b);
      detail = [
        { type: 'dice', count: 1, sides: 20, rolls: [d20a], sign: 1, total: d20a },
        { type: 'dice', count: 1, sides: 20, rolls: [d20b], sign: 1, total: d20b },
        { type: 'flat', value: 0, sign: 1 },
      ];
    } else {
      const parsed = rollExpression(expr);
      detail = parsed.detail;
      finalD20 = parsed.total;
    }

    const total = mode !== 'none' ? finalD20 + rollExpression(expr.replace(/d20/gi, '0').replace(/[^\d+\-]/g, '').slice(0) || 0) : finalD20;

    setLast({ total, detail, mode });
    onRoll({ expression: expr, total, rolls: detail });
  };

  const flatModifier = rollExpression(expr.replace(/d20/gi, '0').replace(/[^0-9+\-]/g, '') || '0').total;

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
        <button className="dnd-btn" onClick={() => handleRoll('none')} disabled={disabled}>
          {label}
        </button>
      </div>

      <div className="flex gap-2 mt-2">
        <button
          className={`text-xs px-3 py-1.5 rounded border ${
            advantage === 'adv' ? 'bg-dnd-green text-white border-dnd-green' : 'bg-black/20 border-dnd-gold/30 text-dnd-parchment/60'
          }`}
          onClick={() => setAdvantage('adv')}
        >
          Advantage
        </button>
        <button
          className={`text-xs px-3 py-1.5 rounded border ${
            advantage === 'dis' ? 'bg-dnd-red text-white border-dnd-red' : 'bg-black/20 border-dnd-gold/30 text-dnd-parchment/60'
          }`}
          onClick={() => setAdvantage('dis')}
        >
          Disadvantage
        </button>
        <button
          className={`text-xs px-3 py-1.5 rounded border ${
            advantage === 'none' ? 'bg-dnd-gold text-dnd-dark border-dnd-gold' : 'bg-black/20 border-dnd-gold/30 text-dnd-parchment/60'
          }`}
          onClick={() => setAdvantage('none')}
        >
          Normal
        </button>
        <span className="text-[10px] text-dnd-parchment/50 self-center">
          {flatModifier >= 0 ? '+' : ''}{flatModifier}
        </span>
      </div>

      {last && (
        <div className="mt-3 flex flex-wrap gap-2 items-end">
          {last.detail.map((d, i) => {
            if (d.type === 'dice') {
              return (
                <div key={i} className="flex flex-col items-center gap-1">
                  <span className="text-xs text-dnd-parchment/50 uppercase">{d.count}d{d.sides}</span>
                  <div className="flex gap-1">
                    {d.rolls.map((r, j) => {
                      const isSelected =
                        last.mode === 'adv' && j === 1 && d.rolls[0] < d.rolls[1]
                          ? true
                        : last.mode === 'dis' && j === 1 && d.rolls[0] > d.rolls[1]
                          ? true
                        : false;
                      return (
                        <span
                          key={j}
                          className={`dice-roll d20 ${isSelected ? 'ring-2 ring-dnd-gold' : ''} ${r === (last.mode === 'adv' ? Math.max(...d.rolls) : last.mode === 'dis' ? Math.min(...d.rolls) : r) ? 'font-bold' : ''}`}
                        >
                          {r}
                        </span>
                      );
                    })}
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
          <span className="dice-roll ok text-xl border-2 border-dnd-gold">
            = {last.total}
          </span>
        </div>
      )}
    </div>
  );
}
