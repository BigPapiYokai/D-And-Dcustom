import { useState, useEffect, useCallback, useRef } from 'react';
import { emit, on } from '../services/socket';
import PlayerStatsPanel from './PlayerStatsPanel';
import MapGrid from './MapGrid';
import NPCTracker from './NPCTracker';
import SkillCheckManager from './SkillCheckManager';
import DiceRoller from './DiceRoller';
import { rollExpression } from '../utils/dice';

const DEFAULT_TOKENS = [
  { id: 't1', label: 'P1', x: 2, y: 3, type: 'player' },
  { id: 't2', label: 'P2', x: 3, y: 3, type: 'player' },
  { id: 't3', label: 'Goblin', x: 12, y: 8, type: 'npc' },
  { id: 't4', label: 'Orc', x: 13, y: 8, type: 'npc' },
];

const DEFAULT_NPCS = [
  { id: 'n1', name: 'Goblin', hp: 7, ac: 15 },
  { id: 'n2', name: 'Orc', hp: 15, ac: 13 },
];

// Simple drag hook for widgets
function useDraggable(initial) {
  const [pos, setPos] = useState(initial);
  const ref = useRef(null);

  const onMouseDown = (e) => {
    if (e.button !== 0) return;
    const startX = e.clientX;
    const startY = e.clientY;
    const startPos = { ...pos };

    const onMouseMove = (ev) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      setPos({ x: startPos.x + dx, y: startPos.y + dy });
    };
    const onMouseUp = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  return { ref, pos, onMouseDown };
}

export default function DMView({ players, dmId, me, myName, characters, onLeave }) {
  const [chat, setChat] = useState('');
  const [chatHistory, setChatHistory] = useState([]);
  const [npcs, setNpcs] = useState(DEFAULT_NPCS);
  const [tokens, setTokens] = useState(DEFAULT_TOKENS);
  const [fogEnabled, setFogEnabled] = useState(true);
  const [notes, setNotes] = useState([]);

  const statsDrag = useDraggable(widgets.stats);
  const mapDrag = useDraggable(widgets.map);
  const npcsDrag = useDraggable(widgets.npcs);
  const skillDrag = useDraggable(widgets.skill);

  useEffect(() => {
    const subs = [];
    subs.push(
      on('game:chat', ({ text, sender, id, ts }) => {
        setChatHistory((prev) => [...prev.slice(-49), { text, sender, id, ts }]);
      })
    );
    subs.push(
      on('skill:check:result', ({ skill, total, success, targetId, characterId, actorId, ts }) => {
        const p = players.find((x) => x.id === targetId || x.id === actorId);
        setChatHistory((prev) => [
          ...prev.slice(-49),
          {
            text: `${p ? p.name : 'A player'} rolled ${skill}: ${total} — ${success ? 'SUCCESS' : 'FAIL'}`,
            sender: 'system',
            id,
            ts,
          },
        ]);
      })
    );
    return () => subs.forEach((s) => s && s());
  }, [players]);

  const handleMapPrompt = useCallback((prompt) => {
    setChatHistory((prev) => [...prev.slice(-49), { text: `Map: ${prompt}`, sender: 'dm', id: 'dm', ts: Date.now() }]);
    emit('game:chat', { text: `The environment: ${prompt}`, sender: 'DM' });
  }, []);

  const handleSendChat = () => {
    if (!chat.trim()) return;
    emit('game:chat', { text: chat, sender: 'DM' });
    setChatHistory((prev) => [...prev.slice(-49), { text: chat, sender: 'DM', id: me, ts: Date.now() }]);
    setChat('');
  };

  const handleDiceRoll = ({ expression, total, rolls }) => {
    emit('dice:roll', { expression, total, rolls, characterId: null });
  };

  const handleTokenMove = (tokenId, x, y) => {
    setTokens((prev) => prev.map((t) => (t.id === tokenId ? { ...t, x, y } : t)));
  };

  const handleNPCAdd = (npc) => setNpcs((prev) => [...prev, npc]);
  const handleNPCUpdate = (id, changes) =>
    setNpcs((prev) => prev.map((n) => (n.id === id ? { ...n, ...changes } : n)));
  const handleNPCRemove = (id) => setNpcs((prev) => prev.filter((n) => n.id !== id));

  const handleNoteAdd = (title, content) => {
    // Persisted via DB in CharactersPage for now; here we keep session notes
    setNotes((prev) => [...prev, { id: crypto.randomUUID(), title, content, ts: Date.now() }]);
  };

  return (
    <div className="flex-1 bg-dnd-dark text-dnd-parchment flex flex-col overflow-hidden">
      <header className="border-b border-dnd-gold/20 bg-dnd-dark/90 p-4 flex justify-between items-center">
        <div>
          <h1 className="text-xl font-serif font-bold text-dnd-gold">Dungeon Master View</h1>
          <p className="text-xs text-dnd-parchment/60 uppercase tracking-widest">
            {myName} • Dungeon Master • {players.length} player(s)
          </p>
        </div>
        <button className="dnd-btn danger px-4" onClick={onLeave}>
          Leave Session
        </button>
      </header>

      <div className="flex-1 overflow-hidden">
        {/* Left column: draggable widgets (absolute-positioned inside relative aside) */}
        <aside
          className="w-80 border-r border-dnd-gold/20 bg-dnd-dark/90 flex flex-col overflow-y-auto relative"
          style={{ position: 'relative' }}
        >
          <div className="p-4 space-y-4 min-h-[600px]">
            <h2 className="font-serif font-bold text-dnd-gold text-lg">DM Controls</h2>

            <div
              ref={statsDrag.ref}
              onMouseDown={statsDrag.onMouseDown}
              className="absolute cursor-move"
              style={{ left: statsDrag.pos.x, top: statsDrag.pos.y }}
            >
              <DiceRoller onRoll={handleDiceRoll} disabled={false} label="Roll DM Dice" />
            </div>

            <div
              ref={skillDrag.ref}
              onMouseDown={skillDrag.onMouseDown}
              className="absolute cursor-move"
              style={{ left: skillDrag.pos.x, top: skillDrag.pos.y }}
            >
              <SkillCheckManager players={players} myId={me} />
            </div>

            <div
              ref={npcsDrag.ref}
              onMouseDown={npcsDrag.onMouseDown}
              className="absolute cursor-move"
              style={{ left: npcsDrag.pos.x, top: npcsDrag.pos.y }}
            >
              <NPCTracker
                npcs={npcs}
                onUpdate={handleNPCUpdate}
                onAdd={handleNPCAdd}
                onRemove={handleNPCRemove}
              />
            </div>

            <div className="absolute cursor-default mt-4 card p-3">
              <span className="label">Fog of War</span>
              <label className="flex items-center gap-2 text-xs mt-2 cursor-pointer">
                <input
                  type="checkbox"
                  className="form-checkbox text-dnd-gold"
                  checked={fogEnabled}
                  onChange={(e) => setFogEnabled(e.target.checked)}
                />
                {fogEnabled ? 'Fog Enabled' : 'Fog Disabled'}
              </label>
            </div>
          </div>
        </aside>

        {/* Center: Map + Players' view */}
        <section className="flex-1 bg-black relative p-6 overflow-y-auto">
          <div className="absolute top-4 left-4 text-[10px] text-dnd-gold/60 uppercase tracking-widest font-bold">
            Battle map & environment
          </div>

          <div
            ref={mapDrag.ref}
            onMouseDown={mapDrag.onMouseDown}
            className="absolute cursor-move"
            style={{ left: mapDrag.pos.x, top: mapDrag.pos.y }}
          >
            <MapGrid tokens={tokens} onPrompt={handleMapPrompt} onTokenMove={handleTokenMove} fogEnabled={fogEnabled} />
          </div>

          {/* Players' shared view */}
          <div className="mt-6 card h-64 flex flex-col">
            <div className="border-b border-dnd-gold/20 p-2 flex justify-between items-center">
              <span className="label">Players' View</span>
              <span className="text-xs text-dnd-gold">{players.length} player(s) watching</span>
            </div>
            <div className="flex-1 bg-black/90 flex flex-col items-center justify-center p-4">
              <div className="w-20 h-20 border border-dnd-gold/40 rounded-full flex items-center justify-center mx-auto mb-2">
                <span className="text-dnd-gold/40 font-serif font-bold text-lg">?</span>
              </div>
              <p className="text-dnd-parchment/40 text-sm text-center max-w-xs">
                Describe the scene using the chat box below. It will appear on your players' screens.
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Bottom: DM description/text box + Notes */}
      <footer className="border-t border-dnd-gold/20 bg-dnd-dark/80 p-4 flex flex-col gap-3">
        <div className="flex justify-between items-center">
          <span className="text-xs text-dnd-parchment/50 uppercase tracking-widest">
            D&DCustom — Dungeon Master
          </span>
          <div className="flex gap-2 text-xs">
            <span className="text-dnd-green">Hosting</span>
            <span className="text-dnd-parchment/40">|</span>
            <span className="text-dnd-parchment/50">Port 4040</span>
          </div>
        </div>

        <div className="flex gap-2">
          <textarea
            className="dnd-input flex-1 h-12 text-sm"
            placeholder="Describe what the players see…"
            value={chat}
            onChange={(e) => setChat(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSendChat()}
          />
          <button className="dnd-btn px-6" onClick={handleSendChat}>
            Say
          </button>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="h-32 overflow-y-auto border border-dnd-gold/20 bg-black/40 rounded p-2 text-xs space-y-1">
            {chatHistory.length === 0 && (
              <p className="text-dnd-parchment/40 italic">No messages yet.</p>
            )}
            {chatHistory.map((m) => (
              <div key={m.ts} className="flex justify-between">
                <span
                  className={`font-bold text-xs ${
                    m.sender === 'DM'
                      ? 'text-dnd-gold'
                      : m.sender === 'system'
                      ? 'text-dnd-green'
                      : 'text-dnd-blue'
                  }`}
                >
                  {m.sender === 'DM' ? 'DM' : m.sender === 'system' ? 'System' : m.sender}
                </span>
                <span className="text-dnd-parchment/70 text-xs">{m.text}</span>
              </div>
            ))}
          </div>

          <div className="h-32 overflow-y-auto border border-dnd-gold/20 bg-black/40 rounded p-2">
            <div className="flex justify-between items-center mb-2">
              <span className="label">Session Notes</span>
              <button
                className="text-[10px] dnd-btn secondary px-2 py-1"
                onClick={() => {
                  const t = prompt('Note title');
                  const c = prompt('Note content');
                  if (t) handleNoteAdd(t, c || '');
                }}
              >
                +
              </button>
            </div>
            {notes.length === 0 && (
              <p className="text-dnd-parchment/40 italic text-xs">No notes yet.</p>
            )}
            {notes.map((n) => (
              <div key={n.ts} className="mb-2 p-1 rounded bg-dnd-dark/40 border border-dnd-gold/20">
                <div className="text-xs font-bold text-dnd-gold mb-0.5">{n.title}</div>
                <div className="text-[10px] text-dnd-parchment/60">{n.content}</div>
              </div>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
