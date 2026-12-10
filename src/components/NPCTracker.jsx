import { useState, useEffect, useRef } from 'react';
import { generateNPC, NPC_JOB_NAMES } from '../utils/npcGenerator';

const DEFAULT_NPCS = [
  { id: 'n1', name: 'Goblin', hp: 7, ac: 15, ac_max: 15 },
  { id: 'n2', name: 'Orc', hp: 15, ac: 13, ac_max: 13 },
];

export default function NPCTracker({ npcs, onUpdate, onAdd, onRemove, onGenerate, onShareShop }) {
  const [name, setName] = useState('');
  const [hp, setHp] = useState('');
  const [ac, setAc] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editHp, setEditHp] = useState('');
  const [editAc, setEditAc] = useState('');
  const [showGenerate, setShowGenerate] = useState(false);
  const [genJob, setGenJob] = useState('Any');

  const handleGenerate = () => {
    const job = genJob === 'Any' ? null : genJob;
    if (onGenerate) onGenerate(job);
    else onAdd(generateNPC(job));
    setShowGenerate(false);
  };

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
    const hpVal = parseInt(hp) || 0;
    onAdd({
      id: crypto.randomUUID(),
      name: name.trim(),
      hp: hpVal,
      maxHp: hpVal,
      ac: parseInt(ac) || 10,
    });
    setName('');
    setHp('');
    setAc('');
    setEditingId(null); // close the form so the new row is visible
  };

  const handleSave = () => {
    const existing = npcs.find((x) => x.id === editingId);
    const hpVal = parseInt(editHp) || 0;
    onUpdate(editingId, {
      name: editName.trim() || existing?.name || 'NPC',
      hp: hpVal,
      // Max HP never drops below current HP when editing.
      maxHp: Math.max(existing?.maxHp || 0, hpVal),
      ac: parseInt(editAc) || 10,
    });
    setEditingId(null);
  };

  return (
    <div className="card space-y-3">
      <div className="flex justify-between items-center mb-2">
        <span className="label">NPCs / Monsters</span>
        <div className="flex gap-1">
          <button
            className="text-[10px] dnd-btn secondary px-3 py-1"
            title="Generate a random NPC (job decides vendor wares)"
            onClick={() => { setShowGenerate((v) => !v); setEditingId(null); }}
          >
            🎲 Generate
          </button>
          <button
            className="text-[10px] dnd-btn secondary px-3 py-1"
            onClick={() => { setEditingId(editingId ? null : 'new'); setShowGenerate(false); }}
          >
            {editingId ? 'Cancel' : '+ Add'}
          </button>
        </div>
      </div>

      {showGenerate && !editingId && (
        <div className="p-3 space-y-2 border border-dnd-gold/30 rounded bg-black/20">
          <span className="label">Generate NPC by job</span>
          <p className="text-[10px] text-dnd-parchment/50">Vendors (Blacksmith, Herbalist…) stock wares you can share as a shop.</p>
          <div className="flex gap-2">
            <select className="dnd-input text-xs flex-1" value={genJob} onChange={(e) => setGenJob(e.target.value)}>
              <option>Any</option>
              {NPC_JOB_NAMES.map((j) => (
                <option key={j}>{j}</option>
              ))}
            </select>
            <button className="text-xs dnd-btn px-3 py-1.5" onClick={handleGenerate}>Generate</button>
            <button className="text-xs dnd-btn secondary px-3 py-1.5" onClick={() => setShowGenerate(false)}>Cancel</button>
          </div>
        </div>
      )}

      {editingId === 'new' ? (
        <div className="p-3 space-y-2">
          <input
            className="dnd-input w-full"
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
            className="dnd-input w-full"
            placeholder="Name"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              className="dnd-input w-full text-center"
              placeholder="HP"
              value={editHp}
              onChange={(e) => setEditHp(e.target.value)}
            />
            <input
              className="dnd-input w-full text-center"
              placeholder="AC"
              value={editAc}
              onChange={(e) => setEditAc(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap justify-end gap-2 pt-1">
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
      ) : (
        <div className="space-y-1 max-h-56 overflow-y-auto">
          {npcs.length === 0 && (
            <p className="text-xs text-dnd-parchment/50 italic text-center py-2">No NPCs tracked.</p>
          )}
          {npcs.map((n) => {
            const maxHp = n.maxHp || n.ac_max || n.hp || 1;
            const hpPct = Math.max(0, Math.min(100, (n.hp / maxHp) * 100));
            return (
              <div
                key={n.id}
                className="p-2 rounded border border-dnd-gold/20 bg-black/20 hover:border-dnd-gold/50 transition flex flex-wrap items-center justify-between gap-2 group"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    title="Mark defeated (HP 0) / revive"
                    className="form-checkbox text-dnd-gold"
                    checked={n.hp <= 0}
                    onChange={(e) =>
                      onUpdate(n.id, { hp: e.target.checked ? 0 : maxHp })
                    }
                  />
                  <span className={`font-medium ${n.hp <= 0 ? 'text-dnd-red line-through' : 'text-dnd-parchment'}`}>
                    {n.name}
                  </span>
                  {(n.job || n.race) && (
                    <span className="text-[10px] text-dnd-gold/70 italic">
                      {[n.race, n.job].filter(Boolean).join(' • ')}
                    </span>
                  )}
                  <span className="text-[10px] text-dnd-parchment/50">
                    AC {n.ac}
                  </span>
                  <span className={`text-xs font-bold ${n.hp <= 0 ? 'text-dnd-red' : 'text-dnd-gold'}`}>
                    {n.hp}/{maxHp} HP
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-16 bg-dnd-dark/40 rounded h-1.5 overflow-hidden">
                    <div
                      className="h-full"
                      style={{
                        width: `${hpPct}%`,
                        backgroundColor: n.hp <= 0 ? '#8b1f1f' : hpPct > 60 ? '#2f6b3a' : hpPct > 30 ? '#c9a227' : '#8b1f1f',
                      }}
                    />
                  </div>
                  <div className="flex gap-1">
                    <button
                      title="Damage: -1 HP"
                      className="text-[10px] dnd-btn secondary px-2 py-0.5"
                      onClick={() => onUpdate(n.id, { hp: Math.max(0, n.hp - 1) })}
                    >
                      −1
                    </button>
                    <button
                      title="Heal: +1 HP"
                      className="text-[10px] dnd-btn secondary px-2 py-0.5"
                      onClick={() => onUpdate(n.id, { hp: Math.min(maxHp, n.hp + 1) })}
                    >
                      +1
                    </button>
                    <button
                      title="Edit NPC"
                      className="text-[10px] dnd-btn secondary px-2 py-0.5"
                      onClick={() => setEditingId(n.id)}
                    >
                      ✎
                    </button>
                    <button
                      title="Remove NPC"
                      className="text-[10px] dnd-btn danger px-2 py-0.5"
                      onClick={() => onRemove(n.id)}
                    >
                      ✕
                    </button>
                  </div>
                </div>
                {(n.personality || n.appearance || (n.wares && n.wares.length > 0)) && (
                  <div className="w-full text-[10px] text-dnd-parchment/60 space-y-0.5">
                    {n.personality && <div>🎭 {n.personality}</div>}
                    {n.appearance && <div>👁 {n.appearance}</div>}
                    {n.wares && n.wares.length > 0 && (
                      <div className="pt-1">
                        <span className="text-dnd-gold/80 font-bold">🛒 Wares: </span>
                        {n.wares.map((w) => `${w.name} (${w.price} gp ×${w.qty})`).join(' • ')}
                        {onShareShop && (
                          <button
                            className="text-[10px] dnd-btn px-2 py-0.5 ml-2"
                            title="Show this shop to the players"
                            onClick={() => onShareShop(n)}
                          >
                            Share Shop
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
