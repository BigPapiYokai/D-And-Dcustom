import { useState } from 'react';

export default function DeathSaves({ character, onUpdate }) {
  const [deathSaves, setDeathSaves] = useState(character?.death_saves || { successes: 0, failures: 0 });

  const handleSuccess = () => {
    if (deathSaves.successes >= 3 || deathSaves.failures >= 3) return;
    const next = { successes: deathSaves.successes + 1, failures: deathSaves.failures };
    setDeathSaves(next);
    onUpdate({ death_saves: next });
  };

  const handleFailure = () => {
    if (deathSaves.successes >= 3 || deathSaves.failures >= 3) return;
    const next = { successes: deathSaves.successes, failures: deathSaves.failures + 1 };
    setDeathSaves(next);
    onUpdate({ death_saves: next });
  };

  const handleReset = () => {
    const next = { successes: 0, failures: 0 };
    setDeathSaves(next);
    onUpdate({ death_saves: next });
  };

  const stable = deathSaves.successes >= 3;
  const dying = deathSaves.failures >= 3;

  return (
    <div className="card p-3">
      <div className="flex justify-between items-center mb-2">
        <span className="label">Death Saves</span>
        <span className={`text-xs font-bold ${stable ? 'text-dnd-green' : dying ? 'text-dnd-red' : 'text-dnd-parchment/60'}`}>
          {stable ? 'STABLE' : dying ? 'DEAD' : 'Dying'}
        </span>
      </div>

      <div className="flex gap-2">
        <div className="flex-1">
          <div className="flex justify-center mb-1">
            <span className="text-[10px] text-dnd-green/70 uppercase tracking-wider">Successes</span>
          </div>
          <div className="flex justify-center gap-1">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className={`w-5 h-5 rounded-full border-2 ${deathSaves.successes >= i ? 'bg-dnd-green border-dnd-green' : 'bg-transparent border-dnd-green/30'}`}
              />
            ))}
          </div>
        </div>
        <div className="flex-1">
          <div className="flex justify-center mb-1">
            <span className="text-[10px] text-dnd-red/70 uppercase tracking-wider">Failures</span>
          </div>
          <div className="flex justify-center gap-1">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className={`w-5 h-5 rounded-full border-2 ${deathSaves.failures >= i ? 'bg-dnd-red border-dnd-red' : 'bg-transparent border-dnd-red/30'}`}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="flex gap-2 mt-2">
        <button
          className="flex-1 text-xs dnd-btn secondary py-1.5"
          onClick={handleSuccess}
          disabled={stable || dying}
        >
          Success
        </button>
        <button
          className="flex-1 text-xs dnd-btn secondary py-1.5"
          onClick={handleFailure}
          disabled={stable || dying}
        >
          Failure
        </button>
        <button
          className="text-xs dnd-btn danger px-3 py-1.5"
          onClick={handleReset}
        >
          Reset
        </button>
      </div>
    </div>
  );
}
