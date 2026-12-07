export default function PlayerStatsPanel({ players, myId }) {
  return (
    <div className="card">
      <span className="label">Player Stats (Live)</span>
      <div className="space-y-2">
        {players.length === 0 && (
          <p className="text-xs text-dnd-parchment/50 italic">No players connected.</p>
        )}
        {players.map((p) => (
          <div
            key={p.id}
            className={`p-3 rounded border ${p.id === myId ? 'border-dnd-gold bg-dnd-gold/10' : 'border-dnd-gold/20 bg-black/20'}`}
          >
            <div className="flex justify-between items-baseline mb-1">
              <span className="font-medium text-dnd-parchment">{p.name}</span>
              <span className="text-xs text-dnd-gold">{p.role || '—'}</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="flex items-center gap-1">
                <span className="text-dnd-parchment/50">HP</span>
                <span className="text-dnd-parchment font-mono">— / —</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="text-dnd-parchment/50">AC</span>
                <span className="text-dnd-parchment font-mono">—</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="text-dnd-parchment/50">Inspiration</span>
                <span className="text-dnd-gold font-bold">☆</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="text-dnd-parchment/50">Status</span>
                <span className="text-dnd-green font-bold">●</span>
              </div>
            </div>
            <div className="w-full bg-dnd-dark/40 h-1.5 rounded mt-2 overflow-hidden">
              <div className="bg-dnd-green h-full w-1/2" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
