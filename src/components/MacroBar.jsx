import { useState } from 'react';

const DEFAULT_MACROS = [
  { id: 'm1', name: 'Attack', expression: 'd20+5', type: 'attack' },
  { id: 'm2', name: 'Damage', expression: '1d8+3', type: 'damage' },
  { id: 'm3', name: 'Perception', expression: 'd20+3', type: 'skill' },
  { id: 'm4', name: 'Stealth', expression: 'd20+4', type: 'skill' },
];

export default function MacroBar({ character, onRollMacro }) {
  const [macros, setMacros] = useState(DEFAULT_MACROS);
  const [newName, setNewName] = useState('');
  const [newExpr, setNewExpr] = useState('');

  const handleRoll = (macro) => {
    onRollMacro(macro);
  };

  const handleAdd = () => {
    if (!newName.trim() || !newExpr.trim()) return;
    setMacros([...macros, { id: crypto.randomUUID(), name: newName, expression: newExpr, type: 'custom' }]);
    setNewName('');
    setNewExpr('');
  };

  const handleDelete = (id) => {
    setMacros(macros.filter((m) => m.id !== id));
  };

  return (
    <div className="card space-y-3">
      <div className="flex justify-between items-center mb-2">
        <span className="label">Macros</span>
        <span className="text-xs text-dnd-parchment/50 uppercase tracking-widest">One-click rolls</span>
      </div>

      <div className="space-y-2">
        {macros.length === 0 && (
          <p className="text-xs text-dnd-parchment/50 italic text-center py-2">No macros yet.</p>
        )}
        {macros.map((m) => (
          <div
            key={m.id}
            className="flex items-center justify-between p-2 rounded bg-black/20 border border-dnd-gold/20 hover:border-dnd-gold/50 transition"
          >
            <div className="flex items-center gap-2">
              <span className={`text-xs font-bold ${m.type === 'attack' ? 'text-dnd-red' : m.type === 'damage' ? 'text-dnd-green' : 'text-dnd-blue'}`}>
                {m.type === 'attack' ? '⚔' : m.type === 'damage' ? '💥' : '🎯'}
              </span>
              <span className="text-xs text-dnd-parchment">{m.name}</span>
              <span className="text-[10px] text-dnd-parchment/40 ml-2">{m.expression}</span>
            </div>
            <div className="flex gap-1">
              <button
                className="text-[10px] dnd-btn secondary px-2 py-1"
                onClick={() => handleRoll(m)}
              >
                Roll
              </button>
              <button
                className="text-[10px] dnd-btn danger px-2 py-1"
                onClick={() => handleDelete(m.id)}
              >
                ✕
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="border-t border-dnd-gold/20 pt-3 space-y-2">
        <div className="flex gap-2">
          <input
            className="dnd-input flex-1 text-sm"
            placeholder="Macro name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <input
            className="dnd-input w-40 text-sm"
            placeholder="Expression (e.g. d20+5)"
            value={newExpr}
            onChange={(e) => setNewExpr(e.target.value)}
          />
          <button className="text-xs dnd-btn secondary px-3 py-1.5" onClick={handleAdd}>
            Add
          </button>
        </div>
      </div>
    </div>
  );
}
