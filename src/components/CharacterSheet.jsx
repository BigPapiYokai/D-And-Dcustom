import { useState, useEffect } from 'react';
import { abilityModifier, SKILL_ABILITY, SKILL_LIST } from '../utils/dice';
import DeathSaves from './DeathSaves';
import ConditionsTracker from './ConditionsTracker';
import SpellTracker from './SpellTracker';

export default function CharacterSheet({ character, onUpdate, onDelete, equipment, onEquipmentChange, onDeleteEquipment }) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(character);
  const [newItem, setNewItem] = useState({ name: '', type: '', weight: 0, value: 0, quantity: 1, equipped: 0, notes: '' });
  const [addingItem, setAddingItem] = useState(false);

  useEffect(() => {
    setForm(character);
  }, [character]);

  const mod = (score) => abilityModifier(score);

  // Skill bonus = ability modifier + proficiency
  const skillBonus = (skill) => {
    const ab = SKILL_ABILITY[skill];
    return mod(form[ab]) + form.proficiency;
  };

  const handleSave = async () => {
    await onUpdate(form.id, form);
    setEditing(false);
  };

  const handleAddItem = async () => {
    if (!newItem.name.trim()) return;
    await onEquipmentChange('new', {
      ...newItem,
      quantity: parseInt(newItem.quantity) || 1,
      weight: parseFloat(newItem.weight) || 0,
      value: parseFloat(newItem.value) || 0,
    });
    setNewItem({ name: '', type: '', weight: 0, value: 0, quantity: 1, equipped: 0, notes: '' });
    setAddingItem(false);
  };

  const handleRollSkill = (skill) => {
    const bonus = skillBonus(skill);
    const d20 = Math.floor(Math.random() * 20) + 1;
    const total = d20 + bonus;
    // Dispatch event so App can broadcast over socket
    window.dispatchEvent(new CustomEvent('dnd:skill-roll', {
      detail: { skill, total, d20, bonus, characterId: form.id, characterName: form.name },
    }));
  };

  return (
    <div className="card space-y-4">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-2xl font-serif font-bold text-dnd-gold">
            {editing ? (
              <input className="bg-transparent border-none text-dnd-gold font-serif font-bold text-2xl focus:outline-none w-full" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            ) : form.name}
          </h1>
          <p className="text-xs text-dnd-parchment/60 uppercase tracking-widest mt-1">
            {form.race} {form.class} • Level {form.level} • Player: {form.player_name || '—'}
          </p>
        </div>
        <div className="flex gap-2">
          {!editing && (
            <button className="text-xs dnd-btn secondary px-3 py-1.5" onClick={() => setEditing(true)}>
              Edit
            </button>
          )}
          {editing && (
            <button className="text-xs dnd-btn secondary px-3 py-1.5" onClick={handleSave}>
              Save
            </button>
          )}
          {!editing && onDelete && (
            <button className="text-xs dnd-btn danger px-3 py-1.5" onClick={() => onDelete(form.id)}>
              Delete
            </button>
          )}
        </div>
      </div>

      {/* Core stats grid */}
      <div className="grid grid-cols-2 gap-3">
        {['str', 'dex', 'con', 'int', 'wis', 'cha'].map((ab) => (
          <div
            key={ab}
            className={`p-3 rounded border text-center ${
              form[ab] >= 15 ? 'border-dnd-green/50 bg-dnd-green/10' : 'border-dnd-gold/30 bg-black/20'
            }`}
          >
            <div className="text-[10px] text-dnd-gold/70 uppercase tracking-widest font-bold mb-1">
              {ab.toUpperCase()}
            </div>
            <div className="flex items-baseline justify-center gap-1">
              <span className="text-2xl font-mono font-bold text-dnd-parchment">
                {editing ? (
                  <input
                    className="bg-transparent border-none text-center text-2xl font-mono font-bold text-dnd-parchment w-10 focus:outline-none"
                    value={form[ab]}
                    onChange={(e) => {
                      const v = Math.max(1, Math.min(30, parseInt(e.target.value) || 10));
                      setForm({ ...form, [ab]: v });
                    }}
                  />
                ) : form[ab]}
              </span>
              <span className="text-xs text-dnd-parchment/50 ml-1">({mod(form[ab]) >= 0 ? '+' : ''}{mod(form[ab])})</span>
            </div>
          </div>
        ))}
      </div>

      {/* Combat stats */}
      <div className="grid grid-cols-5 gap-3">
        {[
          { label: 'HP', value: `${form.hp_cur} / ${form.hp_max}`, key: 'hp' },
          { label: 'AC', value: form.ac, key: 'ac' },
          { label: 'Prof.', value: form.proficiency, key: 'prof' },
          { label: 'XP', value: form.xp || 0, key: 'xp' },
          { label: 'Inspiration', value: '☆'.repeat(form.inspiration || 0) || '—', key: 'insp' },
        ].map(({ label, value, key }) => (
          <div key={key} className="p-3 rounded border border-dnd-gold/30 bg-black/20 text-center">
            <div className="text-[10px] text-dnd-gold/70 uppercase tracking-widest font-bold mb-1">{label}</div>
            <div className="text-xl font-mono font-bold text-dnd-parchment">
              {editing ? (
                <input
                  className="bg-transparent border-none text-center text-xl font-mono font-bold text-dnd-parchment w-full focus:outline-none"
                  value={value}
                  onChange={(e) => {
                    const v = parseInt(e.target.value) || 0;
                    if (key === 'hp') setForm({ ...form, hp_cur: v });
                    if (key === 'ac') setForm({ ...form, ac: v });
                    if (key === 'prof') setForm({ ...form, proficiency: v });
                    if (key === 'insp') setForm({ ...form, inspiration: v });
                  }}
                />
              ) : value}
            </div>
          </div>
        ))}
      </div>

      {/* Skill quick-roll (auto-roll from character sheet) */}
      <div className="border-t border-dnd-gold/30 pt-4">
        <h2 className="font-serif font-bold text-dnd-gold text-lg mb-3">Skill Checks</h2>
        <p className="text-xs text-dnd-parchment/50 mb-3">Click a skill to auto-roll (d20 + ability + proficiency):</p>
        <div className="grid grid-cols-4 gap-2">
          {SKILL_LIST.map((skill) => (
            <button
              key={skill}
              onClick={() => handleRollSkill(skill)}
              className="text-xs px-3 py-2 rounded border border-dnd-gold/30 bg-black/20 hover:border-dnd-gold/50 text-dnd-parchment/80 transition flex flex-col items-center"
            >
              <span className="font-bold text-dnd-gold">{skillBonus(skill) >= 0 ? '+' : ''}{skillBonus(skill)}</span>
              <span className="text-[10px] uppercase tracking-widest">{skill}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Equipment */}
      <div className="border-t border-dnd-gold/30 pt-4">
        <div className="flex justify-between items-center mb-3">
          <h2 className="font-serif font-bold text-dnd-gold text-lg">Equipment & Inventory</h2>
          {!addingItem && (
            <button className="text-xs dnd-btn secondary px-3 py-1.5" onClick={() => setAddingItem(true)}>
              Add Item
            </button>
          )}
        </div>

        {addingItem && (
          <div className="space-y-2 mb-4">
            <input
              className="dnd-input"
              placeholder="Item name"
              value={newItem.name}
              onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
            />
            <div className="grid grid-cols-4 gap-2">
              <input
                className="dnd-input text-xs"
                placeholder="Type"
                value={newItem.type}
                onChange={(e) => setNewItem({ ...newItem, type: e.target.value })}
              />
              <input
                className="dnd-input text-xs w-20"
                placeholder="lb"
                value={newItem.weight}
                onChange={(e) => setNewItem({ ...newItem, weight: e.target.value })}
              />
              <input
                className="dnd-input text-xs w-16"
                placeholder="qty"
                value={newItem.quantity}
                onChange={(e) => setNewItem({ ...newItem, quantity: e.target.value })}
              />
              <button className="dnd-btn text-xs py-1.5" onClick={handleAddItem}>Add</button>
            </div>
            <button className="text-xs dnd-btn secondary w-full py-1.5" onClick={() => setAddingItem(false)}>
              Cancel
            </button>
          </div>
        )}

        <div className="space-y-2">
          {equipment.length === 0 && (
            <p className="text-xs text-dnd-parchment/50 italic text-center py-2">No equipment tracked.</p>
          )}
          {equipment.map((item) => (
            <div key={item.id} className="flex items-center justify-between p-2 rounded bg-black/20 border border-transparent hover:border-dnd-gold/40 transition">
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    className="form-checkbox text-dnd-gold"
                    defaultChecked={item.equipped === 1}
                    onChange={() => onEquipmentChange(item.id, { equipped: item.equipped ? 0 : 1 })}
                  />
                  <span className={`text-xs font-bold ${item.equipped ? 'text-dnd-gold' : 'text-dnd-parchment/70'}`}>
                    {item.equipped ? '✦ ' : ''}{item.name}
                  </span>
                </label>
                <span className="text-xs text-dnd-parchment/50">
                  {item.type} • {item.quantity} × {item.weight}lb
                </span>
              </div>
              <div className="flex gap-1">
                <button
                  className="text-[10px] dnd-btn secondary px-2 py-1"
                  onClick={() => onEquipmentChange(item.id, { quantity: Math.max(1, item.quantity - 1) })}
                >
                  −
                </button>
                <button
                  className="text-[10px] dnd-btn secondary px-2 py-1"
                  onClick={() => onEquipmentChange(item.id, { quantity: item.quantity + 1 })}
                >
                  +
                </button>
                {onDeleteEquipment && (
                  <button
                    className="text-[10px] dnd-btn danger px-2 py-1"
                    onClick={() => onDeleteEquipment(item.id)}
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Death Saves, Conditions, Spells */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-4">
        <div className="card p-3">
          <span className="label">Rest</span>
          <div className="flex gap-2">
            <button
              className="dnd-btn secondary w-full text-xs py-1.5"
              onClick={() => onUpdate(form.id, {
                hp_cur: form.hp_max,
                death_saves: { successes: 0, failures: 0 },
                spells: form.spells?.map((s) => ({
                  ...s,
                  slots_cur: s.slots_max,
                })) || [],
              })}
            >
              Short Rest
            </button>
            <button
              className="dnd-btn w-full text-xs py-1.5"
              onClick={() => onUpdate(form.id, {
                hp_cur: form.hp_max,
                death_saves: { successes: 0, failures: 0 },
                spells: form.spells?.map((s) => ({
                  ...s,
                  slots_cur: s.slots_max,
                })) || [],
                conditions: [],
              })}
            >
              Long Rest
            </button>
          </div>
          <p className="text-[10px] text-dnd-parchment/50 mt-2 italic text-center">
            Restores HP, spell slots, death saves
          </p>
        </div>
        <DeathSaves character={form} onUpdate={(data) => onUpdate(form.id, data)} />
        <ConditionsTracker character={form} onUpdate={(data) => onUpdate(form.id, data)} />
        <SpellTracker character={form} onUpdate={(data) => onUpdate(form.id, data)} />
      </div>
    </div>
  );
}
