import { useState } from 'react';
import { emit } from '../services/socket';
import { SKILL_LIST } from '../utils/dice';

export default function SkillCheckManager({ players, myId, onResultAdded }) {
  const [skill, setSkill] = useState(SKILL_LIST[0]);
  const [targets, setTargets] = useState([]);
  const [open, setOpen] = useState(false);
  const [history, setHistory] = useState([]); // { skill, target, total, success, ts }

  const toggleTarget = (id) => {
    setTargets((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSend = () => {
    emit('skill:check', {
      skill,
      targetIds: targets,
      characterId: null,
    });
    setOpen(false);
    setTargets([]);
  };

  // Listen for results coming back
  // (wired in parent via onResultAdded prop called from socket listener)

  return (
    <div className="card">
      <span className="label">Skill Check (DM)</span>
      <p className="text-xs text-dnd-parchment/60 mb-3">
        Create a check that pops up on the selected player(s)' screens. The DC is known only to you.
      </p>

      <div className="space-y-3">
        <div>
          <span className="label">Skill</span>
          <select
            className="dnd-input w-full"
            value={skill}
            onChange={(e) => setSkill(e.target.value)}
          >
            {SKILL_LIST.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div>
          <span className="label">Target Player(s)</span>
          <div className="flex flex-wrap gap-2">
            {players.map((p) => (
              <button
                key={p.id}
                className={`px-3 py-1.5 rounded text-xs font-bold border transition ${
                  targets.includes(p.id)
                    ? 'bg-dnd-gold text-dnd-dark border-dnd-gold'
                    : 'bg-dnd-dark/40 border-dnd-gold/30 text-dnd-parchment border-dnd-gold/30'
                }`}
                onClick={() => toggleTarget(p.id)}
              >
                {p.name}
              </button>
            ))}
          </div>
        </div>

        <button
          className="dnd-btn w-full"
          onClick={handleSend}
          disabled={targets.length === 0 || open}
        >
          Send Check to Player(s)
        </button>
      </div>

      {history.length > 0 && (
        <div className="mt-4">
          <span className="label">Recent Results</span>
          <div className="space-y-1 max-h-32 overflow-y-auto">
            {history.slice().reverse().map((h, i) => (
              <div key={i} className="text-xs p-2 rounded bg-black/20 border border-dnd-gold/20 flex justify-between">
                <span className="font-medium">{h.skill}</span>
                <span className="text-dnd-parchment/70">{h.target}</span>
                <span className={`font-bold ${h.success ? 'text-dnd-green' : 'text-dnd-red'}`}>
                  {h.success ? 'SUCCESS' : 'FAIL'} ({h.total})
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
