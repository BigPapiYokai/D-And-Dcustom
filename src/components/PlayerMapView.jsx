import { useState, useRef, useEffect } from 'react';

const CELL = 40;

export default function PlayerMapView({ tokens, revealedCells, background, gridSize = 20, showGrid = true }) {
  const GRID_SIZE = gridSize || 20;
  const [selectedToken, setSelectedToken] = useState(null);
  const canvasRef = useRef(null);

  // Players only see revealed cells
  const [myRevealed, setMyRevealed] = useState(new Set());

  useEffect(() => {
    if (revealedCells) setMyRevealed(revealedCells);
  }, [revealedCells]);

  const handleCellClick = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const x = Math.floor((e.clientX - rect.left) / CELL);
    const y = Math.floor((e.clientY - rect.top) / CELL);
    if (x < 0 || x >= GRID_SIZE || y < 0 || y >= GRID_SIZE) return;
    const t = tokens.find((t) => t.x === x && t.y === y);
    if (t) setSelectedToken(t);
    else setSelectedToken(null);
  };

  const isRevealed = (x, y) => myRevealed.has(`${x},${y}`);

  return (
    <div className="card flex flex-col h-full">
      <div className="flex justify-between items-center mb-3">
        <span className="label">Explored Map</span>
        <span className="text-xs text-dnd-parchment/50 uppercase tracking-widest">
          {myRevealed.size} / {GRID_SIZE * GRID_SIZE} cells revealed
        </span>
      </div>

      <div
        ref={canvasRef}
        className="flex items-center justify-center bg-black rounded border border-dnd-gold/20 overflow-auto relative cursor-crosshair"
        onClick={handleCellClick}
        style={{
          width: GRID_SIZE * CELL,
          height: GRID_SIZE * CELL,
          backgroundImage: background
            ? showGrid
              ? `url(${background}), linear-gradient(#d4c0a3 1px, transparent 1px), linear-gradient(90deg, #d4c0a3 1px, transparent 1px)`
              : `url(${background})`
            : showGrid
              ? `linear-gradient(#d4c0a3 1px, transparent 1px), linear-gradient(90deg, #d4c0a3 1px, transparent 1px)`
              : 'none',
          backgroundSize: background ? (showGrid ? 'cover, 40px 40px, 40px 40px' : 'cover') : `${CELL}px ${CELL}px`,
          backgroundPosition: background ? 'center' : '',
          backgroundRepeat: background ? 'no-repeat' : '',
        }}
      >
        {/* Fog overlay - unrevealed cells */}
        {Array.from({ length: GRID_SIZE }, (_, x) =>
          Array.from({ length: GRID_SIZE }, (_, y) =>
            !isRevealed(x, y) ? (
              <div
                key={`${x},${y}`}
                className="absolute bg-black/100 border border-black/50"
                style={{
                  left: x * CELL,
                  top: y * CELL,
                  width: CELL,
                  height: CELL,
                }}
              />
            ) : null
          )
        )}

        {/* Grid tokens (only visible if revealed) */}
        {tokens.map((t) => {
          const visible = isRevealed(t.x, t.y);
          return (
            <div
              key={t.id}
              className="absolute flex items-center justify-center cursor-pointer select-none transition-transform"
              style={{
                left: t.x * CELL,
                top: t.y * CELL,
                width: CELL,
                height: CELL,
                zIndex: selectedToken?.id === t.id ? 10 : 1,
                opacity: visible ? 1 : 0,
                visibility: visible ? 'visible' : 'hidden',
              }}
              onClick={(e) => {
                e.stopPropagation();
                setSelectedToken(t);
              }}
            >
              <div
                title={t.label}
                style={t.color ? { backgroundColor: `${t.color}99`, borderColor: t.color } : undefined}
                className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold shadow-lg border-2 ${
                  selectedToken?.id === t.id ? 'ring-2 ring-dnd-gold' : ''
                } ${t.type === 'player' ? 'bg-dnd-blue text-white border-dnd-blue' : 'bg-dnd-red text-white border-dnd-red'}`}
              >
                {t.emoji ? <span className="text-2xl leading-none">{t.emoji}</span> : t.label}
              </div>
            </div>
          );
        })}

        <div className="absolute bottom-1 left-1 text-[10px] text-dnd-parchment/50 pointer-events-none">
          Click a token to select
        </div>
      </div>
    </div>
  );
}
