import { useState } from 'react';

const SPELL_LEVELS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

const DEFAULT_SPELLS = [
  { id: 's1', name: 'Fire Bolt', level: 0, slots_max: 0, slots_cur: 0, cantrip: true },
  { id: 's2', name: 'Mage Armor', level: 1, slots_max: 2, slots_cur: 2, cantrip: false },
  { id: 's3', name: 'Magic Missile', level: 1, slots_max: 2, slots_cur: 2, cantrip: false },
];

export default function SpellTracker({ character, onUpdate }) {
  const [spells, setSpells] = useState(character?.spells || DEFAULT_SPELLS);
  const [newName, setNewName] = useState('');
  const [newLevel, setNewLevel] = useState('1');

  const getSlotMax = (level) => {
    // D&D 5e spell slot table approximation for level 1 character
    if (level === 0) return 0; // cantrips
    const slotsByLevel = {
      1: { 1: 2 },
      2: { 1: 3 },
      3: { 1: 4, 2: 2 },
      4: { 1: 4, 2: 3 },
      5: { 1: 4, 2: 3, 3: 2 },
    };
    const cl = character?.level || 1;
    return slotsByLevel[cl]?.[level] || 0;
  };

  const handleAdd = () => {
    if (!newName.trim()) return;
    const level = parseInt(newLevel) || 1;
    setSpells([
      ...spells,
      {
        id: crypto.randomUUID(),
        name: newName,
        level,
        slots_max: getSlotMax(level),
        slots_cur: getSlotMax(level),
        cantrip: level === 0,
      },
    ]);
    setNewName('');
    setNewLevel('1');
  };

  const handleUseSlot = (id, delta) => {
    setSpells((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        if (s.cantrip) return s;
        return { ...s, slots_cur: Math.max(0, Math.min(s.slots_max, s.slots_cur + delta)) };
      })
    );
    // Persist
    const s = spells.find((x) => x.id === id);
    if (s && onUpdate) {
      onUpdate({ spells: spells.map((x) => (x.id === id ? { ...s, slots_cur: Math.max(0, Math.min(s.slots_max, s.slots_cur + delta)) } : x)) });
    }
  };

  const handleDelete = (id) => {
    setSpells(spells.filter((s) => s.id !== id));
  };

  return (
    <div className="card space-y-3">
      <div className="flex justify-between items-center mb-2">
        <span className="label">Spell Slots</span>
        <button
          className="text-[10px] dnd-btn secondary px-3 py-1"
          onClick={() => {}}
        >
          + Spell
        </button>
      </div>

      <div className="space-y-1 max-h-56 overflow-y-auto">
        {spells.length === 0 && (
          <p className="text-xs text-dnd-parchment/50 italic text-center py-2">No spells known.</p>
        )}
        {spells.map((s) => (
          <div
            key={s.id}
            className="p-2 rounded border border-dnd-gold/20 bg-black/20 flex items-center justify-between"
          >
            <div className="flex items-center gap-2">
              <span className={`text-xs font-bold ${s.level === 0 ? 'text-dnd-green' : 'text-dnd-blue'}`}>
                {s.level === 0 ? '△' : `L${s.level}`}
              </span>
              <span className="text-xs text-dnd-parchment">{s.name}</span>
              {s.cantrip && <span className="text-[10px] text-dnd-green/60 ml-1">Cantrip</span>}
            </div>
            <div className="flex items-center gap-1">
              <span className="text-[10px] text-dnd-parchment/50">
                {s.cantrip ? '∞' : `${s.slots_cur} / ${s.slots_max}`}
              </span>
              {!s.cantrip && (
                <div className="flex gap-0.5">
                  <button
                    className="text-[10px] dnd-btn secondary px-1.5 py-0.5"
                    onClick={() => handleUseSlot(s.id, -1)}
                    disabled={s.slots_cur <= 0}
                  >
                    −
                  </button>
                  <button
                    className="text-[10px] dnd-btn secondary px-1.5 py-0.5"
                    onClick={() => handleUseSlot(s.id, 1)}
                    disabled={s.slots_cur >= s.slots_max}
                  >
                    +
                  </button>
                </div>
              )}
            </div>
            <div className="w-16 bg-dnd-dark/40 rounded h-1.5 overflow-hidden mt-0.5">
              <div
                className="h-full"
                style={{
                  width: s.slots_max ? `${(s.slots_cur / s.slots_max) * 100}%` : '100%',
                  backgroundColor: s.cantrip ? '#2f6b3a' : s.slots_cur === 0 ? '#8b1f1f' : '#c9a227',
                }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="border-t border-dnd-gold/20 pt-2 space-y-2">
        <div className="flex gap-2">
          <input
            className="dnd-input flex-1 text-sm"
            placeholder="Spell name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <select
            className="dnd-input w-20 text-sm"
            value={newLevel}
            onChange={(e) => setNewLevel(e.target.value)}
          >
            {SPELL_LEVELS.map((l) => (
              <option key={l} value={l}>
                {l === 0 ? 'Cantrip' : `Level ${l}`}
              </option>
            ))}
          </select>
          <button className="text-xs dnd-btn secondary px-3 py-1.5" onClick={handleAdd}>
            Add
          </button>
        </div>
      </div>
    </div>
  );
}
