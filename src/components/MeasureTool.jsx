import { useState } from 'react';

export default function MeasureTool() {
  const [pointA, setPointA] = useState(null);
  const [pointB, setPointB] = useState(null);
  const [distance, setDistance] = useState(null);

  const handleCellClick = (x, y) => {
    if (!pointA) {
      setPointA({ x, y });
      setPointB(null);
      setDistance(null);
    } else {
      setPointB({ x, y });
      const dx = x - pointA.x;
      const dy = y - pointA.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      setDistance(dist);
    }
  };

  const handleClear = () => {
    setPointA(null);
    setPointB(null);
    setDistance(null);
  };

  return (
    <div className="card space-y-3">
      <div className="flex justify-between items-center mb-2">
        <span className="label">Measure Tool</span>
        <button
          className="text-[10px] dnd-btn secondary px-3 py-1"
          onClick={handleClear}
        >
          Clear
        </button>
      </div>
      <p className="text-[10px] text-dnd-parchment/50 mb-3">
        Click two cells to measure distance
      </p>
      <div className="flex items-center gap-2">
        <span className="text-xs text-dnd-parchment/50">A:</span>
        <span className={`text-xs font-mono ${pointA ? 'text-dnd-gold' : 'text-dnd-parchment/50'}`}>
          {pointA ? `(${pointA.x},${pointA.y})` : '—'}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-xs text-dnd-parchment/50">B:</span>
        <span className={`text-xs font-mono ${pointB ? 'text-dnd-gold' : 'text-dnd-parchment/50'}`}>
          {pointB ? `(${pointB.x},${pointB.y})` : '—'}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-xs text-dnd-parchment/50">Distance:</span>
        <span className={`text-xs font-mono font-bold ${distance ? 'text-dnd-gold' : 'text-dnd-parchment/50'}`}>
          {distance !== null ? distance.toFixed(1) : '—'} cells
        </span>
      </div>
    </div>
  );
}
