import { useState, useEffect } from 'react';

export default function CharactersPage({
  campaign,
  myId,
  myRole,
  characters = [],
  equipment = [],
  onCreateCharacter,
  onUpdateCharacter,
  onDeleteCharacter,
  onUpdateEquipment,
  onDeleteEquipment,
  onAssignCharacter,
  onEnterGame,
  onBack,
}) {
  const [selectedId, setSelectedId] = useState(null);
  const [newChar, setNewChar] = useState({
    name: '', player_name: '', race: '', class: 'Fighter', level: 1,
    str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10,
    hp_max: 10, hp_cur: 10, ac: 10, xp: 0,
  });
  const [creating, setCreating] = useState(false);

  const charById = (id) => characters.find((c) => c.id === id);
  const selected = charById(selectedId);
  const selectedEquipment = selected ? equipment.filter((e) => e.character_id === selectedId) : [];

  useEffect(() => {
    // When selection changes, reload equipment for the new character
    if (selected) {
      // Equipment is passed down from parent; parent reloads on selection change
    }
  }, [selectedId, equipment]);

  const handleCreate = async () => {
    if (!newChar.name.trim()) return;
    setCreating(true);
    await onCreateCharacter(newChar);
    setNewChar({
      name: '', player_name: '', race: '', class: 'Fighter', level: 1,
      str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10,
      hp_max: 10, hp_cur: 10, ac: 10, xp: 0,
    });
    setCreating(false);
  };

  const handleAddEquipment = async () => {
    // handled by parent form
  };

  return (
    <div className="flex flex-col h-full gap-4">
      <header className="card p-4 flex justify-between items-start">
        <div>
          <h1 className="text-2xl font-serif font-bold text-dnd-gold">{campaign.name}</h1>
          <p className="text-xs text-dnd-parchment/60 uppercase tracking-widest">
            Characters & equipment for this campaign
          </p>
        </div>
        <div className="flex gap-2 items-center text-xs">
          <span className={`px-2 py-0.5 rounded border ${
            myRole === 'dm' ? 'bg-dnd-red/30 text-dnd-red border-dnd-red' : 'bg-dnd-blue/30 text-dnd-blue border-dnd-blue'
          }`}>
            {myRole === 'dm' ? 'Dungeon Master' : 'Player'}
          </span>
          {onBack && (
            <button className="dnd-btn secondary px-3 py-1" onClick={onBack}>
              Back to Campaign
            </button>
          )}
          {onEnterGame && (
            <button className="dnd-btn px-3 py-1" onClick={onEnterGame}>
              {myRole === 'dm' ? 'Enter DM View' : 'Enter Player View'}
            </button>
          )}
        </div>
      </header>

      <div className="flex-1 flex gap-4">
        {/* Left: character list + create */}
        <aside className="w-80 flex flex-col gap-3">
          <div className="card p-3">
            <h2 className="font-serif font-bold text-dnd-gold text-lg mb-3">Characters</h2>
            {characters.length === 0 && (
              <p className="text-xs text-dnd-parchment/50 italic">No characters yet.</p>
            )}
            {characters.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelectedId(c.id)}
                className={`w-full text-left p-2 rounded border text-left transition ${
                  selectedId === c.id
                    ? 'bg-dnd-gold/20 border-dnd-gold text-dnd-parchment'
                    : 'bg-black/20 border-dnd-gold/30 hover:border-dnd-gold/50 text-dnd-parchment/80'
                }`}
              >
                <div className="font-medium">{c.name}</div>
                <div className="text-[10px] text-dnd-parchment/50 uppercase tracking-wider">
                  {c.race} {c.class} • Lvl {c.level}
                </div>
                {c.owner_id === myId && <span className="text-[10px] text-dnd-green ml-auto">yours</span>}
              </button>
            ))}
          </div>

          <div className="card p-3 flex flex-col gap-3">
            <h2 className="font-serif font-bold text-dnd-gold text-lg mb-2">Create Character</h2>
            <div className="space-y-2">
              <input
                className="dnd-input"
                placeholder="Character name"
                value={newChar.name}
                onChange={(e) => setNewChar({ ...newChar, name: e.target.value })}
              />
              <input
                className="dnd-input"
                placeholder="Your (player) name"
                value={newChar.player_name}
                onChange={(e) => setNewChar({ ...newChar, player_name: e.target.value })}
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  className="dnd-input"
                  placeholder="Race"
                  value={newChar.race}
                  onChange={(e) => setNewChar({ ...newChar, race: e.target.value })}
                />
                <select
                  className="dnd-input"
                  value={newChar.class}
                  onChange={(e) => setNewChar({ ...newChar, class: e.target.value })}
                >
                  <option>Fighter</option>
                  <option>Wizard</option>
                  <option>Rogue</option>
                  <option>Cleric</option>
                  <option>Ranger</option>
                  <option>Barbarian</option>
                  <option>Bard</option>
                  <option>Druid</option>
                  <option>Monk</option>
                  <option>Paladin</option>
                  <option>Sorcerer</option>
                  <option>Warlock</option>
                  <option>Artificer</option>
                </select>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {['str', 'dex', 'con', 'int', 'wis', 'cha'].map((ab) => (
                  <div key={ab} className="flex flex-col items-center">
                    <label className="text-[10px] text-dnd-gold/60 uppercase mb-0.5">{ab.toUpperCase()}</label>
                    <input
                      className="dnd-input text-center text-xs"
                      value={newChar[ab]}
                      onChange={(e) => {
                        const v = Math.max(1, Math.min(30, parseInt(e.target.value) || 10));
                        setNewChar({ ...newChar, [ab]: v });
                      }}
                    />
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-4 gap-1">
                <div className="flex flex-col items-center">
                  <label className="text-[10px] text-dnd-gold/60 uppercase mb-0.5">HP Max</label>
                  <input
                    className="dnd-input text-center text-xs"
                    value={newChar.hp_max}
                    onChange={(e) => {
                      const v = Math.max(1, parseInt(e.target.value) || 10);
                      setNewChar({ ...newChar, hp_max: v, hp_cur: v });
                    }}
                  />
                </div>
                <div className="flex flex-col items-center">
                  <label className="text-[10px] text-dnd-gold/60 uppercase mb-0.5">AC</label>
                  <input
                    className="dnd-input text-center text-xs"
                    value={newChar.ac}
                    onChange={(e) => setNewChar({ ...newChar, ac: Math.max(1, parseInt(e.target.value) || 10) })}
                  />
                </div>
                <div className="flex flex-col items-center">
                  <label className="text-[10px] text-dnd-gold/60 uppercase mb-0.5">Level</label>
                  <input
                    className="dnd-input text-center text-xs"
                    value={newChar.level}
                    onChange={(e) => setNewChar({ ...newChar, level: Math.max(1, parseInt(e.target.value) || 1) })}
                  />
                </div>
                <div className="flex flex-col items-center">
                  <label className="text-[10px] text-dnd-gold/60 uppercase mb-0.5">XP</label>
                  <input
                    className="dnd-input text-center text-xs"
                    value={newChar.xp || 0}
                    onChange={(e) => setNewChar({ ...newChar, xp: Math.max(0, parseInt(e.target.value) || 0) })}
                  />
                </div>
              </div>
              <button
                className="dnd-btn w-full"
                onClick={handleCreate}
                disabled={creating || !newChar.name.trim()}
              >
                {creating ? 'Creating…' : 'Create Character'}
              </button>
            </div>
          </div>
        </aside>

        {/* Right: character sheet */}
        <section className="flex-1 overflow-y-auto">
          {!selected ? (
            <div className="card h-full flex flex-col items-center justify-center text-center py-20">
              <span className="text-dnd-parchment/40 text-lg">Select a character to view its sheet</span>
            </div>
          ) : (
            <CharacterSheet
              character={selected}
              equipment={selectedEquipment}
              onUpdate={async (id, data) => {
                await onUpdateCharacter(id, data);
              }}
              onDelete={async (id) => {
                await onDeleteCharacter(id);
                setSelectedId(null);
              }}
              onEquipmentChange={async (id, data) => {
                await onUpdateEquipment(id, data);
              }}
            />
          )}
        </section>
      </div>

      {selected && myRole === 'dm' && (
        <div className="card p-4">
          <h2 className="font-serif font-bold text-dnd-gold text-lg mb-3">Assign to Player</h2>
          <p className="text-xs text-dnd-parchment/60 mb-3">
            Link this character to a player in the current session so it appears on their sheet.
          </p>
          <div className="flex gap-2">
            <select className="dnd-input flex-1" id="assign-player">
              <option value="">Select player…</option>
            </select>
            <button className="dnd-btn secondary px-4">Assign</button>
          </div>
        </div>
      )}
    </div>
  );
}
