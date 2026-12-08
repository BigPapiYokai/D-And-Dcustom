import { useState } from 'react';

export default function LightSources({ tokens, onUpdate }) {
  const [lights, setLights] = useState(
    tokens
      .filter((t) => t.light)
      .map((t) => ({
        tokenId: t.id,
        name: t.label,
        bright: t.light.bright || 20,
        dim: t.light.dim || 40,
        color: t.light.color || '#ffaa00',
        enabled: t.light.enabled !== false,
      }))
  );

  const handleToggle = (tokenId) => {
    setLights((prev) =>
      prev.map((l) => (l.tokenId === tokenId ? { ...l, enabled: !l.enabled } : l))
    );
    const light = lights.find((l) => l.tokenId === tokenId);
    onUpdate(tokenId, {
      light: { enabled: !light?.enabled },
    });
  };

  const handleBright = (tokenId, val) => {
    setLights((prev) =>
      prev.map((l) => (l.tokenId === tokenId ? { ...l, bright: val } : l))
    );
    onUpdate(tokenId, { light: { bright: val } });
  };

  const handleDim = (tokenId, val) => {
    setLights((prev) =>
      prev.map((l) => (l.tokenId === tokenId ? { ...l, dim: val } : l))
    );
    onUpdate(tokenId, { light: { dim: val } });
  };

  if (lights.length === 0) {
    return (
      <div className="card p-3">
        <span className="label">Light Sources</span>
        <p className="text-[10px] text-dnd-parchment/50 italic text-center py-2">
          No light sources. Add light to tokens on the map.
        </p>
      </div>
    );
  }

  return (
    <div className="card space-y-3">
      <span className="label">Light Sources</span>
      <div className="space-y-2 max-h-48 overflow-y-auto">
        {lights.map((l) => {
          const token = tokens.find((t) => t.id === l.tokenId);
          if (!token) return null;
          return (
            <div
              key={l.tokenId}
              className="p-2 rounded border border-dnd-gold/20 bg-black/20 flex items-center justify-between"
            >
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  className="form-checkbox text-dnd-gold"
                  checked={l.enabled}
                  onChange={() => handleToggle(l.tokenId)}
                />
                <span className={`text-xs font-bold ${l.enabled ? 'text-dnd-gold' : 'text-dnd-parchment/50'}`}>
                  {l.name}
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="text-dnd-parchment/50">Bright</span>
                <input
                  className="dnd-input text-center w-12 text-[10px]"
                  type="number"
                  value={l.bright}
                  onChange={(e) => handleBright(l.tokenId, parseInt(e.target.value) || 0)}
                />
                <span className="text-dnd-parchment/50">Dim</span>
                <input
                  className="dnd-input text-center w-12 text-[10px]"
                  type="number"
                  value={l.dim}
                  onChange={(e) => handleDim(l.tokenId, parseInt(e.target.value) || 0)}
                />
                <span className="text-dnd-parchment/50">cells</span>
              </div>
            </div>
          );
        })}
      </div>
      <div className="border-t border-dnd-gold/20 pt-2">
        <p className="text-[10px] text-dnd-parchment/50 italic text-center py-1">
          Tokens with light reveal fog of war in their radius
        </p>
      </div>
    </div>
  );
}
