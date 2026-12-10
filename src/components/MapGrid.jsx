import { useState, useRef, useEffect, useCallback } from 'react';

const CELL = 40;

export default function MapGrid({
  tokens,
  onPrompt,
  onTokenMove,
  fogEnabled,
  background,
  onDraw,
  drawnWalls,
  setDrawnWalls,
  gridSize = 20,
  showGrid = true,
}) {
  const GRID_SIZE = gridSize || 20;
  const [prompt, setPrompt] = useState('');
  const [selectedToken, setSelectedToken] = useState(null);
  const [drawMode, setDrawMode] = useState(null); // 'wall' | 'terrain' | null
  const [drawing, setDrawing] = useState(false);
  const [drawStart, setDrawStart] = useState(null);
  const canvasRef = useRef(null);

  // Fog reveal: track which cells are revealed
  const [revealedCells, setRevealedCells] = useState(new Set());

  // Reveal fog around tokens (vision radius)
  useEffect(() => {
    if (!fogEnabled) {
      // Reveal everything
      const all = new Set();
      for (let x = 0; x < GRID_SIZE; x++) {
        for (let y = 0; y < GRID_SIZE; y++) {
          all.add(`${x},${y}`);
        }
      }
      setRevealedCells(all);
      return;
    }

    const revealed = new Set();
    tokens.forEach((t) => {
      const vision = t.type === 'player' ? 3 : 2; // cells radius
      for (let dx = -vision; dx <= vision; dx++) {
        for (let dy = -vision; dy <= vision; dy++) {
          const x = t.x + dx;
          const y = t.y + dy;
          if (x >= 0 && x < GRID_SIZE && y >= 0 && y < GRID_SIZE) {
            // Simple circle check
            if (dx * dx + dy * dy <= vision * vision) {
              revealed.add(`${x},${y}`);
            }
          }
        }
      }
    });
    setRevealedCells(revealed);
  }, [tokens, fogEnabled, GRID_SIZE]);

  const handlePrompt = (e) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    onPrompt(prompt);
    setPrompt('');
  };

  const getCellFromEvent = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const x = Math.floor((e.clientX - rect.left) / CELL);
    const y = Math.floor((e.clientY - rect.top) / CELL);
    return { x, y };
  };

  const handleCellClick = (e) => {
    const { x, y } = getCellFromEvent(e);
    if (x < 0 || x >= GRID_SIZE || y < 0 || y >= GRID_SIZE) return;

    if (drawMode && drawing) {
      // Drawing walls/terrain
      const key = `${x},${y}`;
      if (drawMode === 'wall') {
        setDrawnWalls((prev) => {
          const next = new Set(prev);
          next.add(key);
          return next;
        });
      } else if (drawMode === 'terrain') {
        setDrawnWalls((prev) => {
          const next = new Set(prev);
          next.delete(key);
          return next;
        });
      }
      return;
    }

    if (selectedToken) {
      onTokenMove(selectedToken.id, x, y);
      setSelectedToken(null);
    } else {
      const t = tokens.find((t) => t.x === x && t.y === y);
      if (t) setSelectedToken(t);
    }
  };

  const handleMouseDown = (e) => {
    if (!drawMode) return;
    const { x, y } = getCellFromEvent(e);
    if (x < 0 || x >= GRID_SIZE || y < 0 || y >= GRID_SIZE) return;
    setDrawing(true);
    setDrawStart({ x, y });
    const key = `${x},${y}`;
    if (drawMode === 'wall') {
      setDrawnWalls((prev) => {
        const next = new Set(prev);
        next.add(key);
        return next;
      });
    } else if (drawMode === 'terrain') {
      setDrawnWalls((prev) => {
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
    }
  };

  const handleMouseMove = (e) => {
    if (!drawing || !drawMode) return;
    const { x, y } = getCellFromEvent(e);
    if (x < 0 || x >= GRID_SIZE || y < 0 || y >= GRID_SIZE) return;
    const key = `${x},${y}`;
    if (drawMode === 'wall') {
      setDrawnWalls((prev) => {
        const next = new Set(prev);
        next.add(key);
        return next;
      });
    } else if (drawMode === 'terrain') {
      setDrawnWalls((prev) => {
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
    }
  };

  const handleMouseUp = () => setDrawing(false);

  const isWall = (x, y) => drawnWalls.has(`${x},${y}`);
  const isRevealed = (x, y) => revealedCells.has(`${x},${y}`);

  return (
    <div className="card flex flex-col h-full">
      <div className="flex justify-between items-center mb-3">
        <span className="label">Battle Map</span>
        <div className="flex gap-1">
          <span className="text-xs text-dnd-parchment/50 uppercase tracking-widest">
            {fogEnabled ? 'Fog: On' : 'Fog: Off'}
          </span>
          <button
            className={`text-[10px] px-2 py-1 rounded border ${
              drawMode === 'wall' ? 'bg-dnd-red text-white border-dnd-red' : 'bg-black/20 border-dnd-gold/30 text-dnd-parchment/50'
            }`}
            onClick={() => setDrawMode(drawMode === 'wall' ? null : 'wall')}
          >
            Wall
          </button>
          <button
            className={`text-[10px] px-2 py-1 rounded border ${
              drawMode === 'terrain' ? 'bg-dnd-green text-white border-dnd-green' : 'bg-black/20 border-dnd-gold/30 text-dnd-parchment/50'
            }`}
            onClick={() => setDrawMode(drawMode === 'terrain' ? null : 'terrain')}
          >
            Clear
          </button>
        </div>
      </div>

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
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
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
          backgroundSize: background ? (showGrid ? 'cover, 40px 40px, 40px 40px' : 'cover') : '40px 40px, 40px 40px',
          backgroundPosition: background ? 'center' : '',
          backgroundRepeat: background ? 'no-repeat' : '',
        }}
      >
        {/* Fog overlay */}
        {fogEnabled && (
          <div className="absolute inset-0 pointer-events-none" style={{ position: 'absolute' }}>
            {Array.from({ length: GRID_SIZE }, (_, x) =>
              Array.from({ length: GRID_SIZE }, (_, y) =>
                !isRevealed(x, y) ? (
                  <div
                    key={`${x},${y}`}
                    className="absolute bg-black/90 border border-black/50"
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
          </div>
        )}

        {/* Light sources - reveal fog */}
        {fogEnabled && tokens.filter((t) => t.light?.enabled).map((t) => {
          const light = t.light;
          const bright = light.bright || 20;
          const dim = light.dim || 40;
          const color = light.color || '#ffaa00';
          return (
            <div
              key={`light-${t.id}`}
              className="absolute rounded-full pointer-events-none"
              style={{
                left: t.x * CELL - (dim * CELL - CELL) / 2,
                top: t.y * CELL - (dim * CELL - CELL) / 2,
                width: dim * CELL,
                height: dim * CELL,
                backgroundImage: `radial-gradient(circle, ${color}33 0%, ${color}1a ${(bright/dim)*100}%, transparent 100%)`,
                zIndex: 3,
                mixBlendMode: 'screen',
              }}
            />
          );
        })}

        {/* Drawn walls */}
        {Array.from(drawnWalls).map((key) => {
          const [x, y] = key.split(',').map(Number);
          return (
            <div
              key={key}
              className="absolute bg-dnd-red/60 border border-dnd-red"
              style={{
                left: x * CELL,
                top: y * CELL,
                width: CELL,
                height: CELL,
                zIndex: 5,
              }}
            />
          );
        })}

        {/* Grid tokens */}
        {tokens.map((t) => {
          const isRevealedHere = isRevealed(t.x, t.y);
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
                opacity: fogEnabled && !isRevealedHere ? 0.3 : 1,
              }}
              onClick={(e) => {
                e.stopPropagation();
                setSelectedToken(t);
              }}
            >
              <div
                title={t.label}
                style={t.color ? { backgroundColor: `${t.color}99`, borderColor: t.color } : undefined}
                className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold shadow-lg border-2 overflow-hidden relative ${
                  selectedToken?.id === t.id ? 'ring-2 ring-dnd-gold' : ''
                } ${t.type === 'player' ? 'bg-dnd-blue text-white border-dnd-blue' : 'bg-dnd-red text-white border-dnd-red'}`}
              >
                {t.image ? (
                  <img
                    src={t.image}
                    alt={t.label}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.style.display = 'none';
                    }}
                  />
                ) : t.emoji ? (
                  <span className="text-2xl leading-none" aria-label={t.label}>{t.emoji}</span>
                ) : (
                  t.label
                )}
              </div>
              {/* HP bar under token */}
              {t.hp_cur !== undefined && (
                <div
                  className="absolute bottom-0 left-0 w-full h-1 flex overflow-hidden"
                  style={{
                    left: 0,
                    bottom: -4,
                    width: CELL,
                    height: 4,
                  }}
                >
                  <div
                    className="h-full"
                    style={{
                      width: `${Math.max(0, Math.min(100, (t.hp_cur / (t.hp_max || 10)) * 100))}%`,
                      backgroundColor:
                        (t.hp_cur / (t.hp_max || 10)) > 0.6 ? '#2f6b3a' : (t.hp_cur / (t.hp_max || 10)) > 0.3 ? '#c9a227' : '#8b1f1f',
                    }}
                  />
                </div>
              )}
              {/* Vision radius indicator */}
              {fogEnabled && selectedToken?.id === t.id && (
                <div
                  className="absolute rounded-full border-2 border-dnd-gold/40"
                  style={{
                    left: -((t.type === 'player' ? 3 : 2) * CELL - CELL) / 2,
                    top: -((t.type === 'player' ? 3 : 2) * CELL - CELL) / 2,
                    width: (t.type === 'player' ? 3 : 2) * CELL * 2,
                    height: (t.type === 'player' ? 3 : 2) * CELL * 2,
                    pointerEvents: 'none',
                  }}
                />
              )}
            </div>
          );
        })}

        <div className="absolute bottom-1 left-1 text-[10px] text-dnd-parchment/50 pointer-events-none">
          Click cell to move token • {GRID_SIZE}×{GRID_SIZE}
        </div>
      </div>

      <div className="mt-3 p-2 bg-black/20 border border-dnd-gold/20 rounded text-xs text-dnd-parchment/70">
        Tokens: {tokens.length} • Selected: {selectedToken ? selectedToken.label : 'none'} • Walls: {drawnWalls.size}
      </div>
    </div>
  );
}
