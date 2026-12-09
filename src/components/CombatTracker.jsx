import { useState } from 'react';

export default function CombatTracker({ npcs, onNPCUpdate, onNPCRemove, characters, onCharacterHPUpdate }) {
  const [initiative, setInitiative] = useState([]);
  const [currentTurn, setCurrentTurn] = useState(0);
  const [newName, setNewName] = useState('');
  const [newInit, setNewInit] = useState('');
  const [adding, setAdding] = useState(false);

  const combatants = initiative.map((c) => {
    // Merge live NPC/character data with the initiative entry so `init`
    // and `type` from the entry survive (live objects don't carry them).
    if (c.type === 'npc') {
      const live = npcs.find((n) => n.id === c.id);
      return live ? { ...live, init: c.init, type: 'npc' } : c;
    }
    if (c.type === 'character') {
      const live = characters.find((ch) => ch.id === c.id);
      return live ? { ...live, init: c.init, type: 'character' } : c;
    }
    return c;
  });

  const handleAdd = () => {
    if (!newName.trim() || !newInit.trim()) return;
    const entry = {
      id: crypto.randomUUID(),
      name: newName,
      init: parseInt(newInit) || 0,
      hp: 10,
      hp_max: 10,
      ac: 10,
      type: 'custom',
    };
    setInitiative((prev) => [...prev, entry].sort((a, b) => b.init - a.init));
    setNewName('');
    setNewInit('');
    setAdding(false);
  };

  const handleAddNPC = (npc) => {
    const entry = {
      id: npc.id,
      name: npc.name,
      init: Math.floor(Math.random() * 20) + 1,
      hp: npc.hp,
      hp_max: npc.maxHp || npc.ac_max || npc.hp || 10,
      ac: npc.ac,
      type: 'npc',
    };
    setInitiative((prev) => [...prev, entry].sort((a, b) => b.init - a.init));
  };

  const handleAddCharacter = (char) => {
    const dexMod = Math.floor((char.dex - 10) / 2);
    const entry = {
      id: char.id,
      name: char.name,
      init: Math.floor(Math.random() * 20) + 1 + dexMod,
      hp: char.hp_cur,
      ac: char.ac,
      type: 'character',
    };
    setInitiative((prev) => [...prev, entry].sort((a, b) => b.init - a.init));
  };

  const handleNextTurn = () => {
    setCurrentTurn((prev) => (prev + 1) % initiative.length);
  };

  const handleHPChange = (id, delta) => {
    setInitiative((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        const newHP = Math.max(0, (c.hp || 0) + delta);
        if (c.type === 'npc') onNPCUpdate(id, { hp: newHP });
        if (c.type === 'character') onCharacterHPUpdate(id, newHP);
        return { ...c, hp: newHP };
      })
    );
  };

  const handleRemove = (id) => {
    setInitiative((prev) => prev.filter((c) => c.id !== id));
    if (initiative.length <= 1) setCurrentTurn(0);
    else if (currentTurn >= initiative.length - 1) setCurrentTurn(0);
  };

  if (initiative.length === 0) {
    return (
      <div className="card">
        <span className="label">Combat Tracker</span>
        <p className="text-xs text-dnd-parchment/50 italic mb-3">
          No combatants. Add NPCs or characters to start.
        </p>
        <button
          className="dnd-btn secondary px-3 text-xs"
          onClick={() => setAdding(true)}
        >
          Add Custom
        </button>
        {adding && (
          <div className="mt-3 space-y-2">
            <input
              className="dnd-input"
              placeholder="Name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
            <div className="flex gap-2">
              <input
                className="dnd-input w-20"
                placeholder="Init"
                value={newInit}
                onChange={(e) => setNewInit(e.target.value)}
              />
              <button className="dnd-btn text-xs px-3" onClick={handleAdd}>
                Add
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="card space-y-3">
      <span className="label">Combat Tracker</span>
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs text-dnd-gold/60 uppercase tracking-wider">Round</span>
        <span className="text-lg font-mono font-bold text-dnd-gold">
          {Math.floor(currentTurn / initiative.length) + 1}
        </span>
        <button
          className="text-xs dnd-btn secondary px-3 py-1"
          onClick={handleNextTurn}
        >
          Next Turn
        </button>
      </div>

      <div className="space-y-1 max-h-60 overflow-y-auto">
        {combatants.map((c, i) => {
          const isCurrent = i === currentTurn;
          const hpMax = c.type === 'npc' || c.type === 'custom' ? (c.hp_max || 10) : c.hp_max;
          const hpCur = c.type === 'npc' || c.type === 'custom' ? c.hp : c.hp_cur;
          const hpPct = hpMax ? (hpCur / hpMax) * 100 : 100;
          return (
            <div
              key={c.id}
              className={`p-2 rounded border flex items-center justify-between transition ${
                isCurrent
                  ? 'bg-dnd-gold/30 border-dnd-gold ring-2 ring-dnd-gold'
                  : 'bg-black/20 border-dnd-gold/20 hover:border-dnd-gold/50'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold">{i + 1}.</span>
                <span className={`font-medium ${isCurrent ? 'text-dnd-gold' : 'text-dnd-parchment'}`}>
                  {c.name}
                </span>
                <span className="text-[10px] text-dnd-parchment/50">
                  {c.type === 'npc' ? 'NPC' : c.type === 'character' ? 'PC' : 'Custom'}
                </span>
                <span className="text-xs text-dnd-parchment/40">Init {c.init}</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-24 bg-dnd-dark/40 rounded h-2 overflow-hidden">
                  <div
                    className="h-full"
                    style={{
                      width: `${Math.max(0, Math.min(100, hpPct))}%`,
                      backgroundColor:
                        hpPct > 60 ? '#2f6b3a' : hpPct > 30 ? '#c9a227' : '#8b1f1f',
                    }}
                  />
                </div>
                <span className="text-[10px] font-mono text-dnd-parchment/70 w-16 text-right">
                  {hpCur} / {hpMax}
                </span>
                <div className="flex gap-1">
                  <button
                    title="Damage: -1 HP"
                    className="text-[10px] dnd-btn secondary px-2 py-0.5"
                    onClick={() => handleHPChange(c.id, -1)}
                  >
                    −1
                  </button>
                  <button
                    title="Heal: +1 HP"
                    className="text-[10px] dnd-btn secondary px-2 py-0.5"
                    onClick={() => handleHPChange(c.id, 1)}
                  >
                    +1
                  </button>
                  <button
                    className="text-[10px] dnd-btn danger px-2 py-0.5"
                    onClick={() => handleRemove(c.id)}
                  >
                    x
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="border-t border-dnd-gold/20 pt-2 space-y-2">
        <button
          className="dnd-btn secondary w-full text-xs py-1.5"
          onClick={() => {
            npcs.filter((n) => !initiative.find((c) => c.id === n.id && c.type === 'npc')).forEach(handleAddNPC);
          }}
        >
          Add All NPCs
        </button>
        {characters.length > 0 && (
          <button
            className="dnd-btn secondary w-full text-xs py-1.5"
            onClick={() => {
              characters.forEach(handleAddCharacter);
            }}
          >
            Add All Characters
          </button>
        )}
      </div>
    </div>
  );
}
