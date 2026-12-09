import { useState, useEffect, useCallback, useRef } from 'react';
import { emit, on } from '../services/socket';
import PlayerStatsPanel from './PlayerStatsPanel';
import MapGrid from './MapGrid';
import NPCTracker from './NPCTracker';
import SkillCheckManager from './SkillCheckManager';
import DiceRoller from './DiceRoller';
import CombatTracker from './CombatTracker';
import SessionManager from './SessionManager';
import DMCharacterOverview from './DMCharacterOverview';
import Handouts from './Handouts';
import LightSources from './LightSources';
import MeasureTool from './MeasureTool';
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
  const [mapPages, setMapPages] = useState([
    { id: 'p1', name: 'Dungeon Entrance', tokens: [...DEFAULT_TOKENS], walls: new Set(), fog: true, background: '' },
  ]);
  const [activePageId, setActivePageId] = useState('p1');
  const [fogEnabled, setFogEnabled] = useState(true);
  const [drawnWalls, setDrawnWalls] = useState(new Set());
  const [sessionNotes, setSessionNotes] = useState([]);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [sessionTab, setSessionTab] = useState(null); // 'save' | 'load' | null

  const statsDrag = useDraggable({ x: 10, y: 10 });
  const mapDrag = useDraggable({ x: 340, y: 10 });
  const npcsDrag = useDraggable({ x: 10, y: 320 });
  const skillDrag = useDraggable({ x: 340, y: 320 });
  const combatDrag = useDraggable({ x: 10, y: 560 });
  const charDrag = useDraggable({ x: 10, y: 720 });
  const handoutsDrag = useDraggable({ x: 10, y: 880 });
  const lightDrag = useDraggable({ x: 10, y: 1040 });
  const measureDrag = useDraggable({ x: 10, y: 1200 });

  const activePage = mapPages.find((p) => p.id === activePageId) || mapPages[0];

  // Saveable state
  const saveableState = {
    tokens: activePage.tokens,
    npcs,
    chatHistory,
    sessionNotes,
    fogEnabled: activePage.fog,
    walls: activePage.walls,
  };

  useEffect(() => {
    setFogEnabled(activePage.fog);
    setDrawnWalls(activePage.walls);
    // Tokens live on the active map page (activePage.tokens) — no separate state.
  }, [activePageId]);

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
    setMapPages((prev) =>
      prev.map((p) =>
        p.id === activePageId
          ? { ...p, tokens: p.tokens.map((t) => (t.id === tokenId ? { ...t, x, y } : t)) }
          : p
      )
    );
  };

  const handleFogToggle = () => {
    setFogEnabled((prev) => {
      const next = !prev;
      setMapPages((pages) =>
        pages.map((p) => (p.id === activePageId ? { ...p, fog: next } : p))
      );
      emit('map:fog', { fogEnabled: next });
      return next;
    });
  };

  // Broadcast token positions and fog state to players
  useEffect(() => {
    emit('map:tokens', { tokens: activePage.tokens, fogEnabled: activePage.fog });
  }, [activePage.tokens, activePage.fog]);

  const handleNPCAdd = (npc) => setNpcs((prev) => [...prev, npc]);
  const handleNPCUpdate = (id, changes) =>
    setNpcs((prev) => prev.map((n) => (n.id === id ? { ...n, ...changes } : n)));
  const handleNPCRemove = (id) => setNpcs((prev) => prev.filter((n) => n.id !== id));

  const handleNoteAdd = (title, content) => {
    setSessionNotes((prev) => [...prev, { id: crypto.randomUUID(), title, content, ts: Date.now() }]);
  };

  const handleNoteDelete = (id) => {
    setSessionNotes((prev) => prev.filter((n) => n.id !== id));
  };

  const handleSaveSession = async () => {
    if (!window.electronAPI) return;
    const res = await window.electronAPI.dbSessionsCreate(null, `Session ${Date.now()}`);
    if (res.ok && res.session) {
      await window.electronAPI.dbSessionsSaveState(res.session.id, saveableState);
      setActiveSessionId(res.session.id);
      setSessionTab(null);
    }
  };

  const handleLoadSession = async (state) => {
    if (state.tokens) {
      setMapPages((prev) => prev.map((p) => (p.id === activePageId ? { ...p, tokens: state.tokens } : p)));
    }
    if (state.npcs) setNpcs(state.npcs);
    if (state.chatHistory) setChatHistory(state.chatHistory);
    if (state.sessionNotes) setSessionNotes(state.sessionNotes);
    if (state.fogEnabled !== undefined) setFogEnabled(state.fogEnabled);
    setSessionTab(null);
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
        <div className="flex gap-2">
          <button className="dnd-btn secondary px-4" onClick={() => setSessionTab(sessionTab === 'save' ? null : 'save')}>
            {sessionTab === 'save' ? 'Close Save' : 'Save Session'}
          </button>
          <button className="dnd-btn secondary px-4" onClick={() => setSessionTab(sessionTab === 'load' ? null : 'load')}>
            {sessionTab === 'load' ? 'Close Load' : 'Load Session'}
          </button>
          <button className="dnd-btn danger px-4" onClick={onLeave}>
            Leave Session
          </button>
        </div>
      </header>

      {/* Map page selector */}
      <div className="bg-dnd-dark/60 border-b border-dnd-gold/20 px-4 py-2 flex items-center gap-2 overflow-x-auto">
        <span className="text-xs text-dnd-parchment/50 uppercase tracking-widest">Pages:</span>
        {mapPages.map((p) => (
          <button
            key={p.id}
            onClick={() => setActivePageId(p.id)}
            className={`px-3 py-1 rounded text-xs font-bold border transition ${
              activePageId === p.id
                ? 'bg-dnd-gold text-dnd-dark border-dnd-gold'
                : 'bg-transparent border-dnd-gold/30 text-dnd-parchment/60 hover:border-dnd-gold/50'
            }`}
          >
            {p.name}
          </button>
        ))}
        <button
          onClick={() => {
            const name = prompt('New page name');
            if (name) {
              const newPage = {
                id: crypto.randomUUID(),
                name,
                tokens: [],
                walls: new Set(),
                fog: true,
                background: '',
              };
              setMapPages((prev) => [...prev, newPage]);
              setActivePageId(newPage.id);
            }
          }}
          className="text-xs dnd-btn secondary px-2 py-1"
        >
          +
        </button>
        <div className="flex-1"></div>
        <input
          className="dnd-input text-xs w-48"
          placeholder="Map background image URL"
          value={activePage.background || ''}
          onChange={(e) => {
            const val = e.target.value;
            setMapPages((pages) =>
              pages.map((p) => (p.id === activePageId ? { ...p, background: val } : p))
            );
          }}
        />
      </div>

      <div className="flex-1 overflow-hidden">
        {/* Left column: draggable widgets */}
        <aside className="w-80 border-r border-dnd-gold/20 bg-dnd-dark/90 flex flex-col overflow-y-auto relative">
          <div className="p-4 space-y-4 min-h-[700px]">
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

            <div
              ref={combatDrag.ref}
              onMouseDown={combatDrag.onMouseDown}
              className="absolute cursor-move"
              style={{ left: combatDrag.pos.x, top: combatDrag.pos.y }}
            >
              <CombatTracker
                npcs={npcs}
                onNPCUpdate={handleNPCUpdate}
                onNPCRemove={handleNPCRemove}
                characters={characters || []}
                onCharacterHPUpdate={(id, hp) => {
                  // Character HP updated via DB in CharactersPage
                }}
              />
            </div>

            <div
              ref={charDrag.ref}
              onMouseDown={charDrag.onMouseDown}
              className="absolute cursor-move"
              style={{ left: charDrag.pos.x, top: charDrag.pos.y }}
            >
              <DMCharacterOverview
                characters={characters || []}
                onHPUpdate={(id, delta) => {
                  const c = (characters || []).find((ch) => ch.id === id);
                  if (c) {
                    // update local state too
                  }
                }}
              />
            </div>

            <div
              ref={handoutsDrag.ref}
              onMouseDown={handoutsDrag.onMouseDown}
              className="absolute cursor-move"
              style={{ left: handoutsDrag.pos.x, top: handoutsDrag.pos.y }}
            >
              <Handouts campaign={{ id: 'current', name: 'Current Session' }} myRole="dm" />
            </div>

            <div className="absolute cursor-default mt-4 card p-3">
              <span className="label">Fog of War</span>
              <label className="flex items-center gap-2 text-xs mt-2 cursor-pointer">
                <input
                  type="checkbox"
                  className="form-checkbox text-dnd-gold"
                  checked={fogEnabled}
                  onChange={handleFogToggle}
                />
                {fogEnabled ? 'Fog Enabled' : 'Fog Disabled'}
              </label>
            </div>

            <div
              ref={lightDrag.ref}
              onMouseDown={lightDrag.onMouseDown}
              className="absolute cursor-move mt-4"
              style={{ left: lightDrag.pos.x, top: lightDrag.pos.y }}
            >
              <LightSources tokens={activePage.tokens} onUpdate={(id, data) => {
                setMapPages((pages) =>
                  pages.map((p) =>
                    p.id === activePageId
                      ? { ...p, tokens: p.tokens.map((t) => (t.id === id ? { ...t, ...data } : t)) }
                      : p
                  )
                );
              }} />
            </div>

            <div
              ref={measureDrag.ref}
              onMouseDown={measureDrag.onMouseDown}
              className="absolute cursor-move mt-4"
              style={{ left: measureDrag.pos.x, top: measureDrag.pos.y }}
            >
              <MeasureTool />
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
            <MapGrid
              tokens={activePage.tokens}
              onPrompt={handleMapPrompt}
              onTokenMove={handleTokenMove}
              fogEnabled={activePage.fog}
              background={activePage.background}
              drawnWalls={activePage.walls}
              setDrawnWalls={(walls) =>
                setMapPages((pages) =>
                  pages.map((p) => (p.id === activePageId ? { ...p, walls } : p))
                )
              }
            />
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

      {/* Bottom: DM description + Session Manager */}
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
            {sessionNotes.length === 0 && (
              <p className="text-dnd-parchment/40 italic text-xs">No notes yet.</p>
            )}
            {sessionNotes.map((n) => (
              <div key={n.ts} className="mb-2 p-1 rounded bg-dnd-dark/40 border border-dnd-gold/20 flex justify-between items-center">
                <div>
                  <div className="text-xs font-bold text-dnd-gold mb-0.5">{n.title}</div>
                  <div className="text-[10px] text-dnd-parchment/60">{n.content}</div>
                </div>
                <button
                  className="text-[10px] dnd-btn danger px-2 py-1"
                  onClick={() => handleNoteDelete(n.id)}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Save/Load panels */}
        {sessionTab === 'save' && (
          <div className="mt-3 card p-3 border-dnd-gold/50 bg-dnd-gold/10">
            <SessionManager campaign={{ id: 'current', name: 'Current Session' }} myRole="dm" />
            <div className="mt-2 flex justify-end">
              <button className="dnd-btn px-4" onClick={handleSaveSession}>Save Current State</button>
            </div>
          </div>
        )}
        {sessionTab === 'load' && (
          <div className="mt-3 card p-3 border-dnd-gold/50 bg-dnd-gold/10">
            <SessionManager campaign={{ id: 'current', name: 'Current Session' }} myRole="dm" onLoadState={handleLoadSession} />
          </div>
        )}
      </footer>
    </div>
  );
}
