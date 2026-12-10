import { useState, useEffect } from 'react';
import { on, emit } from '../services/socket';
import { SKILL_ABILITY } from '../utils/dice';
import CharacterSheet from './CharacterSheet';
import PlayerChat from './PlayerChat';
import PlayerMapView from './PlayerMapView';
import MacroBar from './MacroBar';
import Compendium from './Compendium';

export default function PlayerView({ players, dmId, me, myName, character, onLeave, settings, onOpenSettings, equipment, onAddEquipment }) {
  const mePlayer = players.find((p) => p.id === me);
  const [skillCheck, setSkillCheck] = useState(null); // active check popup
  const [chatHistory, setChatHistory] = useState([]);
  const [diceResults, setDiceResults] = useState([]);
  const [mapTokens, setMapTokens] = useState([]);
  const [mapFog, setMapFog] = useState(true);
  const [mapState, setMapState] = useState({ background: '', gridSize: 20 });
  const [shop, setShop] = useState(null); // { npcName, wares: [{name, price, qty}] }
  const [shopMsg, setShopMsg] = useState('');
  const [showCodex, setShowCodex] = useState(false);

  useEffect(() => {
    const subs = [];

    // DM description / chat
    subs.push(
      on('game:chat', ({ text, sender, id, ts }) => {
        setChatHistory((prev) => [...prev.slice(-50), { text, sender, id, ts }]);
      })
    );

    // Dice results broadcast
    subs.push(
      on('dice:result', ({ expression, total, rolls, characterName, actorId, ts }) => {
        setDiceResults((prev) => [
          ...prev.slice(-20),
          { expression, total, rolls, characterName, actorId, ts },
        ]);
      })
    );

    // Skill check popup from DM
    subs.push(
      on('skill:check:popup', ({ skill, targetIds, characterId, dmId, ts }) => {
        if (targetIds.includes(me)) {
          setSkillCheck({ skill, targetIds, characterId, ts });
        }
      })
    );

    // Skill check result confirmation
    subs.push(
      on('skill:check:result', ({ skill, total, success, targetId, characterId, actorId, ts }) => {
        setDiceResults((prev) => [
          ...prev.slice(-20),
          {
            expression: skill,
            total,
            rolls: [{ type: 'dice', count: 1, sides: 20, rolls: [total], sign: 1, total }],
            characterName: '',
            actorId: targetId,
            ts,
          },
        ]);
      })
    );

    // Map state from DM
    subs.push(
      on('map:tokens', ({ tokens, fogEnabled, gridSize }) => {
        setMapTokens(tokens);
        setMapFog(fogEnabled);
        if (gridSize) setMapState((prev) => ({ ...prev, gridSize }));
      })
    );

    subs.push(
      on('map:state', ({ background, gridSize, fogEnabled }) => {
        setMapState({ background: background || '', gridSize: gridSize || 20 });
        if (fogEnabled !== undefined) setMapFog(fogEnabled);
      })
    );

    subs.push(
      on('map:fog', ({ fogEnabled }) => {
        if (fogEnabled !== undefined) setMapFog(fogEnabled);
      })
    );

    // Vendor shop shared by the DM
    subs.push(
      on('shop:wares', (payload) => {
        setShop(payload);
        setShopMsg('');
      })
    );

    return () => subs.forEach((s) => s && s());
  }, [me, players]);

  const handleCloseCheck = () => setSkillCheck(null);

  const handleSkillRoll = (skill) => {
    const d20 = Math.floor(Math.random() * 20) + 1;
    const bonus = character
      ? Math.floor((character[SKILL_ABILITY[skill]] - 10) / 2) + character.proficiency
      : 0;
    const total = d20 + bonus;
    emit('skill:check:result', {
      skill,
      total,
      success: null, // host determines vs hidden DC
      targetId: me,
      characterId: character ? character.id : null,
    });
    setSkillCheck(null);
  };

  // Fog-of-war reveal for the player's map: every cell when fog is off,
  // otherwise a vision radius around each token (player 3, NPC 2).
  const gridSize = mapState.gridSize || 20;
  const revealedCells = (() => {
    const cells = new Set();
    if (!mapFog) {
      for (let x = 0; x < gridSize; x++) for (let y = 0; y < gridSize; y++) cells.add(`${x},${y}`);
      return cells;
    }
    mapTokens.forEach((t) => {
      const vision = t.type === 'player' ? 3 : 2;
      for (let dx = -vision; dx <= vision; dx++) {
        for (let dy = -vision; dy <= vision; dy++) {
          const x = t.x + dx;
          const y = t.y + dy;
          if (x >= 0 && x < gridSize && y >= 0 && y < gridSize && dx * dx + dy * dy <= vision * vision) {
            cells.add(`${x},${y}`);
          }
        }
      }
    });
    return cells;
  })();

  const handleBuy = (ware) => {
    if (!shop) return;
    emit('shop:buy', { item: ware.name, npcName: shop.npcName, price: ware.price });
    if (character && onAddEquipment) {
      onAddEquipment({
        name: ware.name,
        type: 'Purchased',
        weight: 0,
        value: ware.price,
        quantity: 1,
        notes: `Bought from ${shop.npcName} for ${ware.price} gp`,
      });
    }
    setShopMsg(character ? `Bought ${ware.name} — added to ${character.name}'s gear.` : `Bought ${ware.name} (no character selected, so it was not added to gear).`);
    setShop((prev) => {
      if (!prev) return prev;
      const wares = prev.wares
        .map((w) => (w.name === ware.name ? { ...w, qty: Math.max(0, (w.qty || 1) - 1) } : w))
        .filter((w) => w.qty > 0);
      return { ...prev, wares };
    });
  };

  const handleRollMacro = (macro) => {
    const d20 = Math.floor(Math.random() * 20) + 1;
    const match = macro.expression.match(/[+-]\d+$/);
    const flat = match ? parseInt(match[0]) : 0;
    const total = d20 + flat;
    emit('dice:roll', {
      expression: macro.expression,
      total,
      rolls: [{ type: 'dice', count: 1, sides: 20, rolls: [d20], sign: 1, total: d20 }, { type: 'flat', value: flat, sign: 1 }],
      characterId: character ? character.id : null,
    });
  };

  return (
    <div className="flex-1 bg-dnd-dark text-dnd-parchment flex flex-col overflow-hidden">
      <header className="border-b border-dnd-gold/20 bg-dnd-dark/90 p-4 flex justify-between items-center">
        <div>
          <h1 className="text-xl font-serif font-bold text-dnd-gold">Player View</h1>
          <p className="text-xs text-dnd-parchment/60 uppercase tracking-widest">
            {mePlayer ? mePlayer.name : myName} • {mePlayer?.role || 'Joining...'}
            {character ? ` • ${character.name}` : ''}
          </p>
        </div>
        <div className="flex gap-2">
          <button className="dnd-btn secondary px-3" onClick={() => setShowCodex(true)} title="Open the Adventurer's Codex (spells, gear, conditions)">
            📚 Codex
          </button>
          {onOpenSettings && (
            <button className="dnd-btn secondary px-3" onClick={onOpenSettings} title="Open settings">
              ⚙ Settings
            </button>
          )}
          <button className="dnd-btn danger px-4" onClick={onLeave}>Leave Session</button>
        </div>
      </header>

      <main className="flex-1 relative p-6 overflow-y-auto">
        {/* The black screen the DM describes to */}
        <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center pointer-events-none">
          <div className="text-center pointer-events-auto">
            <div className="w-16 h-16 border-4 border-dnd-gold rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
              <span className="text-dnd-gold font-serif font-bold text-2xl">?</span>
            </div>
            <h2 className="text-3xl font-serif font-bold text-dnd-gold mb-2">The adventure begins...</h2>
            <p className="text-dnd-parchment/70 max-w-md mx-auto">
              Your screen is dark. The Dungeon Master will describe what you see, call for skill checks,
              and reveal the map as you explore.
            </p>
          </div>
        </div>

        {/* DM descriptions */}
        <div className="relative z-10 mt-6 card max-w-2xl mx-auto">
          <div className="border-b border-dnd-gold/20 p-2 flex justify-between items-center">
            <span className="label">DM Description</span>
            <span className="text-xs text-dnd-gold">{players.length} player(s)</span>
          </div>
          <div className="h-48 overflow-y-auto p-3 bg-black/40 space-y-2">
            {chatHistory.length === 0 && (
              <p className="text-dnd-parchment/40 italic text-sm">Waiting for the Dungeon Master to describe the scene…</p>
            )}
            {chatHistory.map((m) => (
              <div key={m.ts} className="text-sm">
                <span className="text-dnd-gold font-bold">{m.sender === 'DM' ? 'DM' : m.sender}</span>
                <span className="text-dnd-parchment/70">{m.text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Character sheet (player's own character) */}
        {character && (
          <div className="relative z-10 mt-4 card max-w-lg mx-auto">
            <div className="border-b border-dnd-gold/20 p-2 flex justify-between items-center">
              <span className="label">Your Character</span>
              <span className="text-xs text-dnd-gold">{character.name}</span>
            </div>
            <CharacterSheet
              character={character}
              equipment={equipment || []}
              onUpdate={() => {}}
              onDelete={() => {}}
            />
          </div>
        )}

        {/* Player Chat */}
        <div className="relative z-10 mt-4 card max-w-lg mx-auto">
          <PlayerChat players={players} me={me} myName={myName} />
        </div>

        {/* Player Map (revealed only) */}
        <div className="relative z-10 mt-4 card max-w-xl mx-auto">
          <PlayerMapView
            tokens={mapTokens}
            revealedCells={revealedCells}
            background={mapState.background}
            gridSize={gridSize}
            showGrid={settings?.showGrid !== false}
          />
        </div>

        {/* Macros */}
        {character && (
          <div className="relative z-10 mt-4 card max-w-lg mx-auto">
            <MacroBar character={character} onRollMacro={handleRollMacro} />
          </div>
        )}

        {/* Recent dice rolls */}
        <div className="relative z-10 mt-4 card">
          <div className="border-b border-dnd-gold/20 p-2 flex justify-between items-center">
            <span className="label">Recent Rolls</span>
          </div>
          <div className="p-3 space-y-2">
            {diceResults.length === 0 && (
              <p className="text-dnd-parchment/40 italic text-sm">No rolls yet.</p>
            )}
            {diceResults.slice().reverse().map((r, i) => (
              <div key={i} className="flex justify-between items-center text-xs">
                <span className="text-dnd-parchment/70">{r.expression}</span>
                <span className="dice-roll ok text-dnd-gold font-bold border-dnd-gold">{r.total}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Overlay HUD - minimal info players can see */}
        <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
          <div className="card">
            <span className="label">Session</span>
            <p className="text-dnd-parchment/70">Connected to DM session</p>
          </div>
          <div className="card">
            <span className="label">Your Role</span>
            <span className={`text-lg font-bold ${mePlayer?.role === 'dm' ? 'text-dnd-red' : 'text-dnd-blue'}`}>
              {mePlayer?.role || 'Pending'}
            </span>
          </div>
          <div className="card">
            <span className="label">Players in Session</span>
            <p className="text-dnd-parchment/70">{players.length}</p>
          </div>
        </div>
      </main>

      <footer className="border-t border-dnd-gold/20 bg-dnd-dark/80 p-4">
        <div className="flex justify-between items-center">
          <span className="text-xs text-dnd-parchment/50 uppercase tracking-widest">D&DCustom — Player</span>
          <div className="flex gap-2 text-xs">
            <span className="text-dnd-green">Online</span>
            <span className="text-dnd-parchment/40">|</span>
            <span className="text-dnd-parchment/50">DM: {players.find((p) => p.role === 'dm')?.name || 'None yet'}</span>
          </div>
        </div>
      </footer>

      {/* Vendor shop modal (shared by the DM) */}
      {shop && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-dnd-dark border-2 border-dnd-gold rounded-lg shadow-2xl max-w-md w-full max-h-[85vh] flex flex-col">
            <div className="flex justify-between items-center p-4 border-b border-dnd-gold/30">
              <div>
                <h2 className="text-xl font-serif font-bold text-dnd-gold">🛒 {shop.npcName}&apos;s Shop</h2>
                <p className="text-xs text-dnd-parchment/50">
                  {character ? `Purchases go to ${character.name}'s gear.` : 'Select a character to add purchases to gear.'}
                </p>
              </div>
              <button className="dnd-btn secondary px-3 py-1 text-xs" onClick={() => setShop(null)}>Close</button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {shopMsg && (
                <div className="p-2 rounded bg-dnd-green/20 border border-dnd-green/50 text-dnd-green text-sm">{shopMsg}</div>
              )}
              {(!shop.wares || shop.wares.length === 0) && (
                <p className="text-dnd-parchment/50 italic text-sm">Sold out — nothing left to buy.</p>
              )}
              {(shop.wares || []).map((w) => (
                <div key={w.name} className="flex items-center justify-between gap-2 p-2 rounded border border-dnd-gold/20 bg-black/20">
                  <div>
                    <span className="font-medium text-dnd-parchment">{w.name}</span>
                    <span className="text-xs text-dnd-gold/80 ml-2">{w.price} gp</span>
                    <span className="text-[10px] text-dnd-parchment/50 ml-2">×{w.qty} in stock</span>
                  </div>
                  <button className="text-xs dnd-btn px-3 py-1" onClick={() => handleBuy(w)}>Buy</button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {showCodex && (
        <Compendium
          onClose={() => setShowCodex(false)}
          character={character}
          onAddGear={onAddEquipment}
        />
      )}

      {/* Skill check popup modal */}
      {skillCheck && character && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
          <div className="bg-dnd-dark border-2 border-dnd-gold rounded-lg p-6 shadow-2xl max-w-md w-full">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-serif font-bold text-dnd-gold">Skill Check</h2>
              <span className="text-xs text-dnd-parchment/50 uppercase tracking-widest font-bold">Your turn</span>
            </div>
            <div className="mb-4">
              <span className="label">Skill</span>
              <p className="text-lg font-serif font-bold text-dnd-parchment">{skillCheck.skill}</p>
            </div>
            <p className="text-dnd-parchment/70 mb-4 text-sm">
              The Dungeon Master has called for a {skillCheck.skill} check. Roll your d20.
            </p>
            <button
              className="dnd-btn w-full"
              onClick={() => handleSkillRoll(skillCheck.skill)}
            >
              Roll d20
            </button>
            <button
              className="dnd-btn secondary w-full mt-2"
              onClick={handleCloseCheck}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
