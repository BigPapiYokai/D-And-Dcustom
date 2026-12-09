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
import { generateMapBackground } from '../utils/mapGenerator';

const DEFAULT_TOKENS = [
  { id: 't1', label: 'P1', x: 2, y: 3, type: 'player' },
  { id: 't2', label: 'P2', x: 3, y: 3, type: 'player' },
  { id: 't3', label: 'Goblin', x: 12, y: 8, type: 'npc' },
  { id: 't4', label: 'Orc', x: 13, y: 8, type: 'npc' },
];

const DEFAULT_NPCS = [
  { id: 'n1', name: 'Goblin', hp: 7, maxHp: 7, ac: 15 },
  { id: 'n2', name: 'Orc', hp: 15, maxHp: 15, ac: 13 },
];

const PANEL_TITLES = {
  dice: 'Dice Roller',
  skill: 'Skill Checks',
  npcs: 'NPCs / Monsters',
  combat: 'Combat Tracker',
  characters: 'Character Overview',
  handouts: 'Handouts',
  lights: 'Light Sources',
  measure: 'Measure Tool',
  fog: 'Fog of War',
};

// A modular sidebar panel: reorder with ↑/↓, collapse with ▸/▾, and drag
// the grip at its bottom edge to resize its height.
function Panel({ id, title, collapsed, onToggle, onMove, onResizeStart, height, children }) {
  const bodyRef = useRef(null);
  const btnCls =
    'text-[10px] px-1.5 py-0.5 rounded border border-dnd-gold/30 text-dnd-parchment/70 hover:border-dnd-gold hover:text-dnd-gold leading-none';
  return (
    <div className="border border-dnd-gold/20 rounded-lg bg-dnd-dark/60 overflow-hidden" data-panel={id}>
      <div className="flex items-center gap-1 px-2 py-1.5 bg-black/30 border-b border-dnd-gold/20">
        <span className="text-[10px] font-bold uppercase tracking-widest text-dnd-gold/80 flex-1 truncate">{title}</span>
        <button type="button" title="Move panel up" className={btnCls} onClick={() => onMove(id, -1)}>↑</button>
        <button type="button" title="Move panel down" className={btnCls} onClick={() => onMove(id, 1)}>↓</button>
        <button type="button" title={collapsed ? 'Expand panel' : 'Collapse panel'} className={btnCls} onClick={() => onToggle(id)}>
          {collapsed ? '▸' : '▾'}
        </button>
      </div>
      {!collapsed && (
        <>
          <div ref={bodyRef} data-panel-body={id} className="overflow-y-auto" style={height ? { height } : undefined}>
            {children}
          </div>
          <div
            data-resize-handle={id}
            title="Drag to resize this panel"
            className="h-3 cursor-ns-resize flex items-center justify-center hover:bg-dnd-gold/20 select-none"
            onMouseDown={(e) => onResizeStart(e, id, bodyRef.current ? bodyRef.current.offsetHeight : 200)}
          >
            <span className="text-dnd-gold/60 text-[10px] leading-none">↕</span>
          </div>
        </>
      )}
    </div>
  );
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

  // Sidebar panel layout: order, collapsed state, per-panel height, column width.
  const DEFAULT_PANEL_ORDER = ['dice', 'skill', 'npcs', 'combat', 'characters', 'handouts', 'lights', 'measure', 'fog'];
  const [panelOrder, setPanelOrder] = useState(DEFAULT_PANEL_ORDER);
  const [collapsedPanels, setCollapsedPanels] = useState({});
  const [panelHeights, setPanelHeights] = useState({});
  const [sidebarWidth, setSidebarWidth] = useState(340);

  // Inline forms (window.prompt() does not work in the packaged app)
  const [showPageForm, setShowPageForm] = useState(false);
  const [newPageName, setNewPageName] = useState('');
  const [showNoteForm, setShowNoteForm] = useState(false);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [mapPrompt, setMapPrompt] = useState('');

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

  // ---- Sidebar panel layout handlers ----
  const togglePanel = (id) => setCollapsedPanels((prev) => ({ ...prev, [id]: !prev[id] }));
  const movePanel = (id, dir) => {
    setPanelOrder((prev) => {
      const i = prev.indexOf(id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  };
  const startPanelResize = (e, id, startH) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const startY = e.clientY;
    const onMoveEv = (ev) => {
      const h = Math.max(90, Math.min(900, startH + (ev.clientY - startY)));
      setPanelHeights((prev) => ({ ...prev, [id]: h }));
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMoveEv);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMoveEv);
    window.addEventListener('mouseup', onUp);
  };
  const startSidebarResize = (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const startX = e.clientX;
    const startW = sidebarWidth;
    const onMoveEv = (ev) => {
      setSidebarWidth(Math.max(250, Math.min(620, startW + (ev.clientX - startX))));
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMoveEv);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMoveEv);
    window.addEventListener('mouseup', onUp);
  };
  const resetLayout = () => {
    setPanelOrder(DEFAULT_PANEL_ORDER);
    setCollapsedPanels({});
    setPanelHeights({});
    setSidebarWidth(340);
  };

  const handleAddPage = () => {
    const name = newPageName.trim();
    if (!name) return;
    const page = {
      id: crypto.randomUUID(),
      name,
      tokens: [...DEFAULT_TOKENS],
      walls: new Set(),
      fog: true,
      background: '',
    };
    setMapPages((prev) => [...prev, page]);
    setActivePageId(page.id);
    setNewPageName('');
    setShowPageForm(false);
  };

  const handleGenerateMap = () => {
    const text = mapPrompt.trim();
    if (!text) return;
    const background = generateMapBackground(text, Date.now());
    const name = text.length > 30 ? `${text.slice(0, 30)}…` : text;
    const page = {
      id: crypto.randomUUID(),
      name,
      tokens: [...DEFAULT_TOKENS],
      walls: new Set(),
      fog: true,
      background,
    };
    setMapPages((prev) => [...prev, page]);
    setActivePageId(page.id);
    setMapPrompt('');
    const msg = `New battle map: ${name}`;
    setChatHistory((prev) => [...prev.slice(-49), { text: msg, sender: 'DM', id: me, ts: Date.now() }]);
    emit('game:chat', { text: msg, sender: 'DM' });
  };

  const renderPanel = (id) => {
    switch (id) {
      case 'dice':
        return <DiceRoller onRoll={handleDiceRoll} disabled={false} label="Roll DM Dice" />;
      case 'skill':
        return <SkillCheckManager players={players} myId={me} />;
      case 'npcs':
        return (
          <NPCTracker
            npcs={npcs}
            onUpdate={handleNPCUpdate}
            onAdd={handleNPCAdd}
            onRemove={handleNPCRemove}
          />
        );
      case 'combat':
        return (
          <CombatTracker
            npcs={npcs}
            onNPCUpdate={handleNPCUpdate}
            onNPCRemove={handleNPCRemove}
            characters={characters || []}
            onCharacterHPUpdate={(charId, hp) => {
              // Character HP is owned by the DB via CharactersPage; combat
              // tracker keeps its own display copy in initiative.
            }}
          />
        );
      case 'characters':
        return <DMCharacterOverview characters={characters || []} onHPUpdate={() => {}} />;
      case 'handouts':
        return <Handouts campaign={{ id: 'current', name: 'Current Session' }} myRole="dm" />;
      case 'lights':
        return (
          <LightSources
            tokens={activePage.tokens}
            onUpdate={(tokenId, data) => {
              setMapPages((pages) =>
                pages.map((p) =>
                  p.id === activePageId
                    ? { ...p, tokens: p.tokens.map((t) => (t.id === tokenId ? { ...t, ...data } : t)) }
                    : p
                )
              );
            }}
          />
        );
      case 'measure':
        return <MeasureTool />;
      case 'fog':
        return (
          <div className="p-4">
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
            <p className="text-[10px] text-dnd-parchment/50 mt-2">
              Players only see cells near their tokens. Turn this off to reveal the whole map.
            </p>
          </div>
        );
      default:
        return null;
    }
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
        {!showPageForm ? (
          <button
            onClick={() => setShowPageForm(true)}
            className="text-xs dnd-btn secondary px-2 py-1"
            title="Add a new map page"
          >
            + Page
          </button>
        ) : (
          <span className="flex items-center gap-1">
            <input
              className="dnd-input text-xs w-40"
              placeholder="New page name"
              value={newPageName}
              onChange={(e) => setNewPageName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleAddPage();
                if (e.key === 'Escape') setShowPageForm(false);
              }}
              autoFocus
            />
            <button className="text-xs dnd-btn px-2 py-1" onClick={handleAddPage}>
              Create
            </button>
            <button
              className="text-xs dnd-btn secondary px-2 py-1"
              onClick={() => {
                setShowPageForm(false);
                setNewPageName('');
              }}
            >
              Cancel
            </button>
          </span>
        )}
        <div className="flex-1"></div>
        <span className="flex items-center gap-1" title="Describe a place and a gridded battle map is generated for it">
          <input
            className="dnd-input text-xs w-72"
            placeholder="Describe your battle map… e.g. goblin cave with a pool"
            value={mapPrompt}
            onChange={(e) => setMapPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleGenerateMap();
            }}
          />
          <button className="text-xs dnd-btn px-3 py-1" onClick={handleGenerateMap}>
            Generate Map
          </button>
        </span>
        <input
          className="dnd-input text-xs w-48"
          placeholder="…or paste a map image URL"
          value={activePage.background && activePage.background.startsWith('data:') ? '' : activePage.background || ''}
          onChange={(e) => {
            const val = e.target.value;
            setMapPages((pages) =>
              pages.map((p) => (p.id === activePageId ? { ...p, background: val } : p))
            );
          }}
        />
      </div>

      <div className="flex flex-1 overflow-hidden min-h-0">
        {/* Left column: modular, reorderable/resizable panels */}
        <aside
          className="relative border-r border-dnd-gold/20 bg-dnd-dark/90 flex flex-col overflow-hidden shrink-0"
          style={{ width: sidebarWidth }}
        >
          <div className="flex items-center justify-between px-4 pt-4 pb-2">
            <h2 className="font-serif font-bold text-dnd-gold text-lg">DM Controls</h2>
            <button
              type="button"
              className="text-[10px] dnd-btn secondary px-2 py-1"
              onClick={resetLayout}
              title="Reset panel order, sizes and column width"
            >
              Reset Layout
            </button>
          </div>
          <p className="px-4 pb-2 text-[10px] text-dnd-parchment/40">
            Reorder panels with ↑ ↓, collapse with ▸, drag ↕ to resize a panel, or drag the right edge to widen this column.
          </p>
          <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-3">

            {panelOrder.map((id) => (
              <Panel
                key={id}
                id={id}
                title={PANEL_TITLES[id] || id}
                collapsed={!!collapsedPanels[id]}
                onToggle={togglePanel}
                onMove={movePanel}
                onResizeStart={startPanelResize}
                height={panelHeights[id]}
              >
                {renderPanel(id)}
              </Panel>
            ))}
          </div>
          <div
            title="Drag to resize the DM Controls column"
            className="absolute top-0 right-0 h-full w-2 cursor-col-resize hover:bg-dnd-gold/30 z-20"
            onMouseDown={startSidebarResize}
          />
        </aside>

        {/* Center: Map + Players' view */}
        <section className="flex-1 min-w-0 bg-black relative p-6 overflow-y-auto">
          <h3 className="text-[10px] text-dnd-gold/60 uppercase tracking-widest font-bold mb-3">
            Battle map & environment
          </h3>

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
                title="Add a note"
                onClick={() => setShowNoteForm((v) => !v)}
              >
                +
              </button>
            </div>
            {showNoteForm && (
              <div className="mb-2 space-y-1">
                <input
                  className="dnd-input w-full text-xs"
                  placeholder="Note title"
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  autoFocus
                />
                <input
                  className="dnd-input w-full text-xs"
                  placeholder="Note content"
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && noteTitle.trim()) {
                      handleNoteAdd(noteTitle.trim(), noteContent.trim());
                      setNoteTitle('');
                      setNoteContent('');
                      setShowNoteForm(false);
                    }
                    if (e.key === 'Escape') setShowNoteForm(false);
                  }}
                />
                <div className="flex gap-1 justify-end">
                  <button
                    className="text-[10px] dnd-btn secondary px-2 py-1"
                    onClick={() => {
                      setShowNoteForm(false);
                      setNoteTitle('');
                      setNoteContent('');
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    className="text-[10px] dnd-btn px-2 py-1"
                    onClick={() => {
                      if (!noteTitle.trim()) return;
                      handleNoteAdd(noteTitle.trim(), noteContent.trim());
                      setNoteTitle('');
                      setNoteContent('');
                      setShowNoteForm(false);
                    }}
                  >
                    Add Note
                  </button>
                </div>
              </div>
            )}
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
