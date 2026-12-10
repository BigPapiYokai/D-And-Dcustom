import { useMemo, useState } from 'react';
import { SPELLS, GEAR, CONDITIONS } from '../data/compendium';

// Player-facing reference ("Codex"): spells, gear and conditions.
// Gear can be added straight to the viewer's character when one is assigned.
export default function Compendium({ onClose, character, onAddGear }) {
  const [tab, setTab] = useState('spells'); // 'spells' | 'gear' | 'conditions'
  const [search, setSearch] = useState('');
  const [msg, setMsg] = useState('');

  const q = search.trim().toLowerCase();
  const match = (...fields) =>
    !q || fields.join(' ').toLowerCase().includes(q);

  const spells = useMemo(() => SPELLS.filter((s) => match(s.name, s.school, s.level, s.desc)), [search]);
  const gear = useMemo(() => GEAR.filter((g) => match(g.name, g.category, g.desc)), [search]);
  const conditions = useMemo(() => CONDITIONS.filter((c) => match(c.name, c.desc)), [search]);

  const tabBtn = (id, label) => (
    <button
      className={`px-3 py-1.5 rounded text-xs font-bold border transition ${
        tab === id
          ? 'bg-dnd-gold text-dnd-dark border-dnd-gold'
          : 'bg-transparent border-dnd-gold/30 text-dnd-parchment/70 hover:border-dnd-gold/60'
      }`}
      onClick={() => setTab(id)}
    >
      {label}
    </button>
  );

  const handleAddGear = (item) => {
    if (!character || !onAddGear) return;
    onAddGear({
      name: item.name,
      type: item.category,
      weight: item.weight || 0,
      value: parseFloat(String(item.cost).replace(/[^0-9.]/g, '')) || 0,
      quantity: 1,
      notes: `${item.cost} • ${item.desc}`,
    });
    setMsg(`Added ${item.name} to ${character.name}'s gear.`);
    window.setTimeout(() => setMsg(''), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-dnd-dark border-2 border-dnd-gold rounded-lg shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-dnd-gold/30">
          <div>
            <h2 className="text-xl font-serif font-bold text-dnd-gold">📚 Adventurer's Codex</h2>
            <p className="text-xs text-dnd-parchment/50">
              Quick reference for spells, gear and conditions at the table.
              {character ? ` Adding gear goes to ${character.name}.` : ' Assign a character to add gear directly.'}
            </p>
          </div>
          <button className="dnd-btn secondary px-3 py-1 text-xs" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 p-4 border-b border-dnd-gold/20">
          {tabBtn('spells', '✨ Spells')}
          {tabBtn('gear', '🎒 Gear & Equipment')}
          {tabBtn('conditions', '🩹 Conditions')}
          <input
            className="dnd-input flex-1 min-w-[160px] text-sm ml-auto"
            placeholder={tab === 'spells' ? 'Search spells…' : tab === 'gear' ? 'Search gear…' : 'Search conditions…'}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {msg && (
          <div className="mx-4 mt-3 p-2 rounded bg-dnd-green/20 border border-dnd-green/50 text-dnd-green text-sm">
            {msg}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-4">
          {tab === 'spells' && (
            <div className="space-y-2">
              {spells.length === 0 && <p className="text-dnd-parchment/50 italic text-sm">No spells match.</p>}
              {spells.map((s) => (
                <div key={s.name} className="card p-3">
                  <div className="flex items-baseline gap-2 flex-wrap">
                    <span className="font-serif font-bold text-dnd-gold">{s.name}</span>
                    <span className="text-[10px] uppercase tracking-widest text-dnd-parchment/50">
                      {s.level} {s.school}
                    </span>
                  </div>
                  <div className="text-[11px] text-dnd-parchment/50 mt-1">
                    <span className="text-dnd-gold/70 font-bold">Casting:</span> {s.time} •{' '}
                    <span className="text-dnd-gold/70 font-bold">Range:</span> {s.range} •{' '}
                    <span className="text-dnd-gold/70 font-bold">Components:</span> {s.comp} •{' '}
                    <span className="text-dnd-gold/70 font-bold">Duration:</span> {s.duration}
                  </div>
                  <p className="text-sm text-dnd-parchment/80 mt-1">{s.desc}</p>
                </div>
              ))}
            </div>
          )}

          {tab === 'gear' && (
            <div className="space-y-2">
              {gear.length === 0 && <p className="text-dnd-parchment/50 italic text-sm">No gear matches.</p>}
              {gear.map((g) => (
                <div key={g.name} className="card p-3 flex items-start gap-3">
                  <div className="flex-1">
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span className="font-serif font-bold text-dnd-gold">{g.name}</span>
                      <span className="text-[10px] uppercase tracking-widest text-dnd-parchment/50">{g.category}</span>
                      <span className="text-xs text-dnd-gold/80">{g.cost}</span>
                      <span className="text-[11px] text-dnd-parchment/40">{g.weight} lb</span>
                    </div>
                    <p className="text-sm text-dnd-parchment/70 mt-0.5">{g.desc}</p>
                  </div>
                  <button
                    className="text-[10px] dnd-btn px-2 py-1 shrink-0"
                    disabled={!character || !onAddGear}
                    title={character ? `Add ${g.name} to ${character.name}` : 'Assign a character first (Characters page), then gear can be added here'}
                    onClick={() => handleAddGear(g)}
                  >
                    + Add
                  </button>
                </div>
              ))}
            </div>
          )}

          {tab === 'conditions' && (
            <div className="space-y-2">
              {conditions.length === 0 && <p className="text-dnd-parchment/50 italic text-sm">No conditions match.</p>}
              {conditions.map((c) => (
                <div key={c.name} className="card p-3">
                  <span className="font-serif font-bold text-dnd-gold">{c.name}</span>
                  <p className="text-sm text-dnd-parchment/70 mt-0.5">{c.desc}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
