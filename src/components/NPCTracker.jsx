import { useState, useEffect, useRef } from 'react';

const DEFAULT_NPCS = [
  { id: 'n1', name: 'Goblin', hp: 7, ac: 15, ac_max: 15 },
  { id: 'n2', name: 'Orc', hp: 15, ac: 13, ac_max: 13 },
];

export default function NPCTracker({ npcs, onUpdate, onAdd, onRemove }) {
  const [name, setName] = useState('');
  const [hp, setHp] = useState('');
  const [ac, setAc] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editHp, setEditHp] = useState('');
  const [editAc, setEditAc] = useState('');

  useEffect(() => {
    const n = npcs.find((x) => x.id === editingId);
    if (editingId && n) {
      setEditName(n.name);
      setEditHp(n.hp);
      setEditAc(n.ac);
    }
  }, [editingId, npcs]);

  const handleAdd = () => {
    if (!name.trim()) return;
    onAdd({
      id: crypto.randomUUID(),
      name,
      hp: parseInt(hp) || 0,
      ac: parseInt(ac) || 10,
    });
    setName('');
    setHp('');
    setAc('');
  };

  const handleSave = () => {
    onUpdate(editingId, {
      name: editName,
      hp: parseInt(editHp) || 0,
      ac: parseInt(editAc) || 10,
    });
    setEditingId(null);
  };

  return (
    <div className="card space-y-3">
      <div className="flex justify-between items-center mb-2">
        <span className="label">NPCs / Monsters</span>
        <button
          className="text-[10px] dnd-btn secondary px-3 py-1"
          onClick={() => setEditingId(editingId ? null : 'new')}
        >
          {editingId ? 'Cancel' : '+ Add'}
        </button>
      </div>

      {editingId === 'new' ? (
        <div className="p-3 space-y-2">
          <input
            className="dnd-input"
            placeholder="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <div className="grid grid-cols-3 gap-2">
            <input
              className="dnd-input text-center"
              placeholder="HP"
              value={hp}
              onChange={(e) => setHp(e.target.value)}
            />
            <input
              className="dnd-input text-center"
              placeholder="AC"
              value={ac}
              onChange={(e) => setAc(e.target.value)}
            />
            <button className="dnd-btn text-xs py-1.5" onClick={handleAdd}>
              Add
            </button>
          </div>
        </div>
      ) : editingId ? (
        <div className="p-3 space-y-2">
          <input
            className="dnd-input"
            placeholder="Name"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
          />
          <div className="grid grid-cols-3 gap-2">
            <input
              className="dnd-input text-center"
              placeholder="HP"
              value={editHp}
              onChange={(e) => setEditHp(e.target.value)}
            />
            <input
              className="dnd-input text-center"
              placeholder="AC"
              value={editAc}
              onChange={(e) => setEditAc(e.target.value)}
            />
            <div className="flex justify-end gap-2">
              <button className="text-xs dnd-btn secondary px-3 py-1.5" onClick={() => setEditingId(null)}>
                Cancel
              </button>
              <button className="text-xs dnd-btn px-3 py-1.5" onClick={handleSave}>
                Save
              </button>
              <button className="text-xs dnd-btn danger px-3 py-1.5" onClick={() => {
                onRemove(editingId);
                setEditingId(null);
              }}>
                Delete
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-1 max-h-56 overflow-y-auto">
          {npcs.length === 0 && (
            <p className="text-xs text-dnd-parchment/50 italic text-center py-2">No NPCs tracked.</p>
          )}
          {npcs.map((n) => {
            const hpPct = (n.hp / (n.ac_max || 10)) * 100;
            return (
              <div
                key={n.id}
                className="p-2 rounded border border-dnd-gold/20 bg-black/20 hover:border-dnd-gold/50 transition flex items-center justify-between group"
              >
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      className="form-checkbox text-dnd-gold"
                      defaultChecked={false}
                    />
                    <span className={`font-medium ${n.hp <= 0 ? 'text-dnd-red line-through' : 'text-dnd-parchment'}`}>
                      {n.name}
                    </span>
                  </div>
                  <span className="text-[10px] text-dnd-parchment/50">
                    AC {n.ac} • {n.hp} HP
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-20 bg-dnd-dark/40 rounded h-1.5 overflow-hidden">
                    <div
                      className="h-full"
                      style={{
                        width: `${Math.max(0, Math.min(100, hpPct))}%`,
                        backgroundColor: n.hp <= 0 ? '#8b1f1f' : hpPct > 0.6 ? '#2f6b3a' : hpPct > 0.3 ? '#c9a227' : '#8b1f1f',
                      }}
                    />
                  </div>
                  <div className="flex gap-1">
                    <button
                      className="text-[10px] dnd-btn secondary px-2 py-0.5"
                      onClick={() => onUpdate(n.id, { hp: Math.max(0, n.hp - 1) })}
                    >
                      −
                    </button>
                    <button
                      className="text-[10px] dnd-btn secondary px-2 py-0.5"
                      onClick={() => onUpdate(n.id, { hp: n.hp + 1 })}
                    >
                      +
                    </button>
                    <button
                      className="text-[10px] dnd-btn secondary px-2 py-0.5"
                      onClick={() => setEditingId(n.id)}
                    >
                      ✎
                    </button>
                    <button
                      className="text-[10px] dnd-btn danger px-2 py-0.5"
                      onClick={() => onRemove(n.id)}
                    >
                      ✕
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
