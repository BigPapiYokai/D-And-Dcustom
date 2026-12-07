import { useState, useRef, useEffect } from 'react';

const GRID_SIZE = 20; // cells
const CELL = 40; // px

export default function MapGrid({ tokens, onPrompt, onTokenMove, fogEnabled }) {
  const [prompt, setPrompt] = useState('');
  const [selectedToken, setSelectedToken] = useState(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    // Fog of war: overlay covers unexplored cells when enabled
  }, [fogEnabled]);

  const handlePrompt = (e) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    onPrompt(prompt);
    setPrompt('');
  };

  const handleCellClick = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const x = Math.floor((e.clientX - rect.left) / CELL);
    const y = Math.floor((e.clientY - rect.top) / CELL);
    if (x < 0 || x >= GRID_SIZE || y < 0 || y >= GRID_SIZE) return;

    if (selectedToken) {
      onTokenMove(selectedToken.id, x, y);
      setSelectedToken(null);
    } else {
      // Select token at this cell
      const t = tokens.find((t) => t.x === x && t.y === y);
      if (t) setSelectedToken(t);
    }
  };

  return (
    <div className="card flex flex-col h-full">
      <div className="flex justify-between items-center mb-3">
        <span className="label">Battle Map</span>
        <span className="text-xs text-dnd-parchment/50 uppercase tracking-widest">
          {fogEnabled ? 'Fog of War' : 'Clear View'}
        </span>
      </div>

      {/* DM prompt box to design current map/environment */}
      <form onSubmit={handlePrompt} className="mb-3">
        <div className="relative">
          <textarea
            className="dnd-input w-full h-10 text-sm"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe the environment / map (DM only)..."
          />
          <button
            className="absolute right-1 top-1 dnd-btn secondary px-2 py-1 text-[10px]"
            type="submit"
          >
            Set
          </button>
        </div>
      </form>

      <div
        ref={canvasRef}
        className="flex items-center justify-center bg-dnd-dark/30 rounded border border-dnd-gold/20 overflow-auto relative cursor-crosshair"
        onClick={handleCellClick}
        style={{
          width: GRID_SIZE * CELL,
          height: GRID_SIZE * CELL,
          backgroundImage: `linear-gradient(#d4c0a3 1px, transparent 1px), linear-gradient(90deg, #d4c0a3 1px, transparent 1px)`,
          backgroundSize: `${CELL}px ${CELL}px`,
        }}
      >
        {/* Fog overlay */}
        {fogEnabled && (
          <div className="absolute inset-0 bg-black/60 pointer-events-none" />
        )}

        {/* Grid tokens */}
        {tokens.map((t) => (
          <div
            key={t.id}
            className="absolute flex items-center justify-center cursor-pointer select-none transition-transform"
            style={{
              left: t.x * CELL,
              top: t.y * CELL,
              width: CELL,
              height: CELL,
              zIndex: selectedToken?.id === t.id ? 10 : 1,
            }}
            onClick={(e) => {
              e.stopPropagation();
              setSelectedToken(t);
            }}
          >
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold shadow-lg border-2 ${
                selectedToken?.id === t.id ? 'ring-2 ring-dnd-gold' : ''
              } ${t.type === 'player' ? 'bg-dnd-blue text-white border-dnd-blue' : 'bg-dnd-red text-white border-dnd-red'}`}
            >
              {t.label}
            </div>
          </div>
        ))}

        <div className="absolute bottom-1 left-1 text-[10px] text-dnd-parchment/50 pointer-events-none">
          Click a cell to move selected token • {GRID_SIZE}×{GRID_SIZE}
        </div>
      </div>

      <div className="mt-3 p-2 bg-black/20 border border-dnd-gold/20 rounded text-xs text-dnd-parchment/70">
        Tokens: {tokens.length} • Selected: {selectedToken ? selectedToken.label : 'none'}
      </div>
    </div>
  );
}
