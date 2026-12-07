import { useState } from 'react';

export default function NPCTracker({ npcs, onUpdate, onAdd, onRemove }) {
  const [name, setName] = useState('');
  const [hp, setHp] = useState('');
  const [ac, setAc] = useState('');

  return (
    <div className="card">
      <span className="label">NPCs / Monsters</span>
      <div className="flex gap-2 mb-3">
        <input
          className="dnd-input flex-1"
          placeholder="Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <input
          className="dnd-input w-20"
          placeholder="HP"
          value={hp}
          onChange={(e) => setHp(e.target.value)}
        />
        <input
          className="dnd-input w-20"
          placeholder="AC"
          value={ac}
          onChange={(e) => setAc(e.target.value)}
        />
        <button
          className="dnd-btn px-3"
          onClick={() => {
            if (!name.trim()) return;
            onAdd({ id: crypto.randomUUID(), name, hp: parseInt(hp) || 0, ac: parseInt(ac) || 10 });
            setName('');
            setHp('');
            setAc('');
          }}
        >
          Add
        </button>
      </div>

      <div className="space-y-1 max-h-48 overflow-y-auto">
        {npcs.length === 0 && (
          <p className="text-xs text-dnd-parchment/50 italic">No NPCs tracked.</p>
        )}
        {npcs.map((n) => (
          <div
            key={n.id}
            className="p-2 rounded border border-dnd-gold/20 bg-black/20 flex justify-between items-center"
          >
            <div>
              <div className="font-medium text-dnd-parchment">{n.name}</div>
              <div className="text-xs text-dnd-parchment/50 flex gap-2">
                <span>HP <span className="text-dnd-parchment font-mono">{n.hp}</span></span>
                <span>AC <span className="text-dnd-parchment font-mono">{n.ac}</span></span>
              </div>
            </div>
            <div className="flex gap-1">
              <button
                className="text-xs dnd-btn secondary px-2 py-1"
                onClick={() => onUpdate(n.id, { hp: n.hp - 1 })}
              >
                −
              </button>
              <button
                className="text-xs dnd-btn secondary px-2 py-1"
                onClick={() => onUpdate(n.id, { hp: n.hp + 1 })}
              >
                +
              </button>
              <button
                className="text-xs dnd-btn danger px-2 py-1"
                onClick={() => onRemove(n.id)}
              >
                ✕
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
