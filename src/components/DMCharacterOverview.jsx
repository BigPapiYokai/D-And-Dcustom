import { useState } from 'react';

export default function DMCharacterOverview({ characters, onHPUpdate }) {
  const [viewMode, setViewMode] = useState('grid'); // grid | list

  return (
    <div className="card space-y-3">
      <div className="flex justify-between items-center mb-2">
        <span className="label">Player Characters</span>
        <div className="flex gap-1">
          <button
            className={`text-[10px] px-2 py-1 rounded border ${
              viewMode === 'grid' ? 'bg-dnd-gold text-dnd-dark border-dnd-gold' : 'bg-black/20 border-dnd-gold/30 text-dnd-parchment/60'
            }`}
            onClick={() => setViewMode('grid')}
          >
            Grid
          </button>
          <button
            className={`text-[10px] px-2 py-1 rounded border ${
              viewMode === 'list' ? 'bg-dnd-gold text-dnd-dark border-dnd-gold' : 'bg-black/20 border-dnd-gold/30 text-dnd-parchment/60'
            }`}
            onClick={() => setViewMode('list')}
          >
            List
          </button>
        </div>
      </div>

      {characters.length === 0 && (
        <p className="text-xs text-dnd-parchment/50 italic text-center py-4">
          No characters in campaign yet.
        </p>
      )}

      {viewMode === 'grid' ? (
        <div className="grid grid-cols-2 gap-2">
          {characters.map((c) => (
            <div
              key={c.id}
              className="p-2 rounded border border-dnd-gold/20 bg-black/20"
            >
              <div className="flex justify-between items-start mb-1">
                <span className="text-xs font-bold text-dnd-parchment">{c.name}</span>
                <span className="text-[10px] text-dnd-gold/60">Lvl {c.level}</span>
              </div>
              <div className="text-[10px] text-dnd-parchment/50 mb-2">
                {c.race} {c.class} • {c.player_name || '—'}
              </div>
              <div className="grid grid-cols-3 gap-1">
                <div className="flex flex-col items-center">
                  <span className="text-[9px] text-dnd-gold/50 uppercase">HP</span>
                  <span className="text-xs font-mono text-dnd-parchment font-bold">
                    {c.hp_cur} / {c.hp_max}
                  </span>
                </div>
                <div className="flex flex-col items-center">
                  <span className="text-[9px] text-dnd-gold/50 uppercase">AC</span>
                  <span className="text-xs font-mono text-dnd-parchment font-bold">{c.ac}</span>
                </div>
                <div className="flex flex-col items-center">
                  <span className="text-[9px] text-dnd-gold/50 uppercase">Insp</span>
                  <span className="text-xs text-dnd-gold font-bold">{'☆'.repeat(c.inspiration || 0) || '—'}</span>
                </div>
              </div>
              <div className="mt-1 grid grid-cols-2 gap-1">
                <button
                  className="text-[9px] dnd-btn secondary px-1 py-0.5"
                  onClick={() => onHPUpdate(c.id, -1)}
                >
                  −
                </button>
                <button
                  className="text-[9px] dnd-btn secondary px-1 py-0.5"
                  onClick={() => onHPUpdate(c.id, 1)}
                >
                  +
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-1 max-h-64 overflow-y-auto">
          {characters.map((c) => (
            <div
              key={c.id}
              className="p-2 rounded border border-dnd-gold/20 bg-black/20 flex items-center justify-between"
            >
              <div className="flex items-center gap-2">
                <span className="font-medium text-dnd-parchment">{c.name}</span>
                <span className="text-[10px] text-dnd-parchment/50">{c.race} {c.class}</span>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <span className="text-dnd-parchment/60">HP</span>
                <span className="font-mono text-dnd-parchment">{c.hp_cur} / {c.hp_max}</span>
                <span className="text-dnd-parchment/60">AC</span>
                <span className="font-mono text-dnd-parchment">{c.ac}</span>
                <button
                  className="text-[10px] dnd-btn secondary px-2 py-0.5"
                  onClick={() => onHPUpdate(c.id, -1)}
                >
                  −
                </button>
                <button
                  className="text-[10px] dnd-btn secondary px-2 py-0.5"
                  onClick={() => onHPUpdate(c.id, 1)}
                >
                  +
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
