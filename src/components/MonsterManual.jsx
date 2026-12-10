import { useMemo, useState } from 'react';
import { MONSTERS, MONSTER_TYPES, MONSTER_CRS } from '../data/monsters';

export default function MonsterManual({ onClose, onAddToken, onAddNPC }) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [crFilter, setCrFilter] = useState('All');
  const [addedMsg, setAddedMsg] = useState('');

  const filtered = useMemo(() => {
    return MONSTERS.filter((m) => {
      if (typeFilter !== 'All' && m.type !== typeFilter) return false;
      if (crFilter !== 'All' && m.cr !== crFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = `${m.name} ${m.type} ${m.attacks} ${m.trait}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [search, typeFilter, crFilter]);

  const flash = (msg) => {
    setAddedMsg(msg);
    window.setTimeout(() => setAddedMsg(''), 2600);
  };

  const handleToken = (m) => {
    onAddToken?.(m);
    flash(`${m.name} token placed on the active map page.`);
  };
  const handleNPC = (m) => {
    onAddNPC?.(m);
    flash(`${m.name} added to the NPC tracker (HP ${m.hp}, AC ${m.ac}).`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-dnd-dark border-2 border-dnd-gold rounded-lg shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-dnd-gold/30">
          <div>
            <h2 className="text-xl font-serif font-bold text-dnd-gold">Monster Manual</h2>
            <p className="text-xs text-dnd-parchment/50">
              Pick a creature: drop a token on the map and/or track it as an NPC.
            </p>
          </div>
          <button className="dnd-btn secondary px-3 py-1 text-xs" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="flex flex-wrap gap-2 p-4 border-b border-dnd-gold/20">
          <input
            className="dnd-input flex-1 min-w-[180px] text-sm"
            placeholder="Search monsters…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select className="dnd-input text-sm w-40" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            <option>All</option>
            {MONSTER_TYPES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <select className="dnd-input text-sm w-32" value={crFilter} onChange={(e) => setCrFilter(e.target.value)}>
            <option>All</option>
            {MONSTER_CRS.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>

        {addedMsg && (
          <div className="mx-4 mt-3 p-2 rounded bg-dnd-green/20 border border-dnd-green/50 text-dnd-green text-sm">
            {addedMsg}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-4">
          {filtered.length === 0 && (
            <p className="text-dnd-parchment/50 italic text-sm text-center py-8">
              No monsters match that search.
            </p>
          )}
          <div className="grid md:grid-cols-2 gap-3">
            {filtered.map((m) => (
              <div key={m.name} className="card p-3 flex gap-3">
                <div
                  className="w-16 h-16 shrink-0 rounded-full border-2 flex items-center justify-center text-3xl"
                  style={{ backgroundColor: `${m.color}55`, borderColor: m.color }}
                  title={m.name}
                >
                  <span>{m.emoji}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline gap-2 flex-wrap">
                    <span className="font-serif font-bold text-dnd-gold">{m.name}</span>
                    <span className="text-[10px] uppercase tracking-widest text-dnd-parchment/50">
                      {m.size} {m.type} • CR {m.cr}
                    </span>
                  </div>
                  <div className="text-xs text-dnd-parchment/70 mt-0.5">
                    AC {m.ac} • HP {m.hp} • Speed {m.speed}
                  </div>
                  <div className="text-[10px] text-dnd-parchment/50 mt-0.5 font-mono">
                    STR {m.str} • DEX {m.dex} • CON {m.con} • INT {m.int} • WIS {m.wis} • CHA {m.cha}
                  </div>
                  <p className="text-xs text-dnd-parchment/70 mt-1">{m.attacks}</p>
                  <p className="text-xs text-dnd-parchment/50 italic mt-0.5">{m.trait}</p>
                  <div className="flex gap-2 mt-2">
                    <button className="text-[10px] dnd-btn px-2 py-1" onClick={() => handleToken(m)}>
                      🎯 Add Token to Map
                    </button>
                    <button className="text-[10px] dnd-btn secondary px-2 py-1" onClick={() => handleNPC(m)}>
                      + Add as NPC
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
