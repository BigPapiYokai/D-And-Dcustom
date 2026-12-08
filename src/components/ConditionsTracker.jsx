import { useState } from 'react';

const CONDITIONS = [
  { id: 'blinded', name: 'Blinded', color: 'text-dnd-blue' },
  { id: 'charmed', name: 'Charmed', color: 'text-dnd-pink' },
  { id: 'deafened', name: 'Deafened', color: 'text-dnd-purple' },
  { id: 'frightened', name: 'Frightened', color: 'text-dnd-red' },
  { id: 'grappled', name: 'Grappled', color: 'text-dnd-gold' },
  { id: 'incapacitated', name: 'Incapacitated', color: 'text-dnd-gray' },
  { id: 'invisible', name: 'Invisible', color: 'text-dnd-green' },
  { id: 'paralyzed', name: 'Paralyzed', color: 'text-dnd-gray' },
  { id: 'petrified', name: 'Petrified', color: 'text-dnd-stone' },
  { id: 'poisoned', name: 'Poisoned', color: 'text-dnd-green-dark' },
  { id: 'prone', name: 'Prone', color: 'text-dnd-red' },
  { id: 'restrained', name: 'Restrained', color: 'text-dnd-brown' },
  { id: 'stunned', name: 'Stunned', color: 'text-dnd-red' },
  { id: 'unconscious', name: 'Unconscious', color: 'text-dnd-gray' },
];

export default function ConditionsTracker({ character, onUpdate }) {
  const [conditions, setConditions] = useState(character?.conditions || []);

  const toggleCondition = (id) => {
    setConditions((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      onUpdate({ conditions: next });
      return next;
    });
  };

  return (
    <div className="card space-y-3">
      <span className="label">Conditions</span>
      <div className="flex flex-wrap gap-1">
        {CONDITIONS.map((c) => {
          const active = conditions.includes(c.id);
          return (
            <button
              key={c.id}
              onClick={() => toggleCondition(c.id)}
              className={`text-[10px] px-2 py-1 rounded border capitalize transition ${
                active
                  ? 'bg-dnd-red text-white border-dnd-red animate-pulse'
                  : 'bg-black/20 border-dnd-gold/30 text-dnd-parchment/50 hover:border-dnd-gold/50 hover:text-dnd-gold'
              }`}
            >
              {c.name}
            </button>
          );
        })}
      </div>
      {conditions.length === 0 && (
        <p className="text-[10px] text-dnd-parchment/50 italic text-center py-2">None</p>
      )}
    </div>
  );
}
