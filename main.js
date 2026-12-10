const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const { Server } = require('socket.io');
// NOTE: './src/db' (and its native better-sqlite3 dependency) is required
// lazily AFTER logLine is defined below, so a native-module failure is
// logged instead of killing the process before any diagnostics exist.

// ---------------------------------------------------------------------------
// Logging (so silent failures are diagnosable after the fact)
// Log file lives next to the database: %APPDATA%\DnDCustom\app.log
// ---------------------------------------------------------------------------
function logLine(msg) {
  const line = `[${new Date().toISOString()}] ${msg}`;
  console.log(line);
  try {
    const dir = app.getPath('userData');
    fs.mkdirSync(dir, { recursive: true });
    fs.appendFileSync(path.join(dir, 'app.log'), line + '\n');
  } catch (_) { /* logging must never crash the app */ }
}

// Load the database module now that logging exists.
let initDb = null;
let userDataDir = null;
try {
  ({ initDb, userDataDir } = require('./src/db'));
  logLine('[startup] db module loaded');
} catch (err) {
  logLine(`[startup] FAILED to load db module: ${err && err.stack || err}`);
}

// ---------------------------------------------------------------------------
// Single instance: a second double-click focuses the existing window
// instead of spawning another (possibly invisible) copy.
// ---------------------------------------------------------------------------
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  logLine('Another instance is already running; quitting this copy.');
  app.quit();
}

// ---------------------------------------------------------------------------
// Electron window
// ---------------------------------------------------------------------------
let mainWindow = null;

function showErrorPage(title, detail) {
  if (!mainWindow) return;
  const html = `<!doctype html><html><body style="font-family:sans-serif;background:#1a1712;color:#f5f1e4;padding:40px">
    <h1>${title}</h1><pre style="white-space:pre-wrap;color:#ffb0a0">${String(detail || '').replace(/</g, '&lt;')}</pre>
    <p>Log file: ${path.join(app.getPath('userData'), 'app.log')}</p></body></html>`;
  mainWindow.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html)).catch(() => {});
  if (!mainWindow.isVisible()) mainWindow.show();
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 1000,
    minHeight: 700,
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  let shown = false;
  const showOnce = () => {
    if (shown || !mainWindow) return;
    shown = true;
    mainWindow.show();
    mainWindow.focus();
  };
  mainWindow.once('ready-to-show', showOnce);
  // FAIL-SAFE: if the page fails to load, ready-to-show never fires and the
  // window stays invisible forever (the old bug). Show it anyway after 3s
  // and surface the error instead of running silently in the background.
  setTimeout(showOnce, 3000);

  mainWindow.webContents.on('did-fail-load', (_e, code, desc, url) => {
    logLine(`did-fail-load code=${code} desc=${desc} url=${url}`);
    showErrorPage('DnDCustom failed to load its interface',
      `${desc} (${code})\n${url}\n\nThis usually means the install is incomplete/corrupted. Try reinstalling.`);
  });
  mainWindow.webContents.on('render-process-gone', (_e, details) => {
    logLine(`render-process-gone ${JSON.stringify(details)}`);
    showErrorPage('DnDCustom interface crashed', JSON.stringify(details));
  });
  // Renderer JS errors (level >= 2: warning/error) go to app.log so a
  // blank white window is diagnosable after the fact.
  mainWindow.webContents.on('console-message', (_e, level, message, line, source) => {
    if (level >= 2) logLine(`[renderer] ${message} (${source}:${line})`);
  });

  const isDev = process.env.NODE_ENV !== 'production' && !app.isPackaged;
  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    const indexPath = path.join(__dirname, 'dist', 'index.html');
    logLine(`loading packaged UI: ${indexPath} exists=${fs.existsSync(indexPath)}`);
    mainWindow.loadFile(indexPath).catch((err) => {
      logLine(`loadFile failed: ${err && err.message}`);
      showErrorPage('DnDCustom could not find its interface files', err && err.message);
    });
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  }
});

let db = null;

app.whenReady().then(() => {
  try {
    const dbDir = userDataDir();
    db = initDb(dbDir);
    logLine(`[db] initialized at ${dbDir}`);
  } catch (err) {
    // Don't let a DB failure kill the app before a window exists.
    logLine(`[db] FAILED to initialize: ${err && err.stack || err}`);
  }

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
}).catch((err) => {
  logLine(`fatal startup error: ${err && err.stack || err}`);
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// ---------------------------------------------------------------------------
// Socket.io server (host only)
// ---------------------------------------------------------------------------
let io = null;
const PORT = 4040;
const MAX_PLAYERS = 4;

// Single in-memory session hosted by this machine.
// State: { players: Map<socketId, {name, role, character}>, dmId: string|null }
const session = {
  players: new Map(),
  dmId: null,
};

function broadcast(event, payload, excludeSocketId = null) {
  if (!io) return;
  if (excludeSocketId) {
    socketToClients(excludeSocketId).forEach((s) => s.emit(event, payload));
  } else {
    io.emit(event, payload);
  }
}

function socketToClients(excludeSocketId) {
  if (!io) return [];
  return Array.from(io.sockets.sockets.values()).filter((s) => s.id !== excludeSocketId);
}

function lobbyState() {
  return {
    players: Array.from(session.players.entries()).map(([id, p]) => ({
      id,
      name: p.name,
      role: p.role,
      character: p.character,
    })),
    dmId: session.dmId,
    me: null, // filled per-connection below
  };
}

// Send lobby state to every client with ITS OWN id in `me`. (Broadcasting
// the acting player's id to everyone made other clients think they were
// that player — e.g. the DM's UI flipped to "Player" when a friend joined.)
function broadcastLobbyState() {
  if (!io) return;
  const base = lobbyState();
  for (const s of io.sockets.sockets.values()) {
    s.emit('lobby:state', { ...base, me: s.id });
  }
}

ipcMain.handle('host-session', async () => {
  if (io) return { ok: true, port: PORT };

  io = new Server(PORT, {
    cors: { origin: '*', methods: ['GET', 'POST'] },
    allowEIO3: true,
  });

  io.on('connection', (socket) => {
    console.log('[socket] connected', socket.id);

    // Enforce max players
    if (session.players.size >= MAX_PLAYERS) {
      socket.emit('error', { message: 'Session is full (4 players max).' });
      socket.disconnect(true);
      return;
    }

    socket.on('lobby:join', ({ name }) => {
      session.players.set(socket.id, { name, role: null, character: null });
      socket.data.name = name;
      broadcastLobbyState();
      io.emit('lobby:player-joined', { id: socket.id, name });
      console.log('[lobby] join', socket.id, name);
    });

    socket.on('role:select', ({ role }) => {
      const me = session.players.get(socket.id);
      if (!me) return;

      if (role === 'dm') {
        if (session.dmId && session.dmId !== socket.id) {
          socket.emit('role:rejected', { reason: 'dm_taken' });
          return;
        }
        session.dmId = socket.id;
        me.role = 'dm';
      } else if (role === 'player') {
        // Only allow player if DM already picked OR if this is the only person and no one wants DM yet?
        // Spec: players choose DM/Player only if DM hasn't been picked yet — meaning they can pick
        // player freely; DM slot remains open until someone picks it.
        me.role = 'player';
      }

      broadcastLobbyState();
      // Only the acting client needs this (its lobby:state already carries
      // the role); broadcasting it made everyone adopt the actor's role.
      socket.emit('role:assigned', { socketId: socket.id, role: me.role });
    });

    socket.on('role:clear', () => {
      const me = session.players.get(socket.id);
      if (!me) return;
      if (me.role === 'dm') session.dmId = null;
      me.role = null;
      broadcastLobbyState();
    });

    socket.on('character:set', ({ character }) => {
      const me = session.players.get(socket.id);
      if (me) me.character = character;
      broadcastLobbyState();
    });

    // --- In-game events (relayed, host is authoritative) ---
    socket.on('game:chat', ({ text, sender }) => {
      io.emit('game:chat', { text, sender, id: socket.id, ts: Date.now() });
    });

    socket.on('dice:roll', ({ expression, total, rolls, characterId }) => {
      const me = session.players.get(socket.id);
      io.emit('dice:result', {
        expression, total, rolls, characterId,
        characterName: me ? me.character?.name : me?.name,
        actorId: socket.id,
        ts: Date.now(),
      });
    });

    // DM sends a skill check that pops up on the selected player(s)' screen.
    // dc is hidden from players; they only see success/fail.
    socket.on('skill:check', ({ skill, dc, targetIds, characterId }) => {
      io.emit('skill:check:popup', {
        skill, dc, targetIds, characterId,
        dmId: socket.id,
        ts: Date.now(),
      });
    });

    socket.on('skill:check:result', ({ skill, total, success, targetId, characterId }) => {
      io.emit('skill:check:result', {
        skill, total, success, targetId, characterId,
        actorId: socket.id, ts: Date.now(),
      });
    });

    // Map sync: DM broadcasts tokens/fog/background; players receive them.
    socket.on('map:tokens', (payload) => {
      io.emit('map:tokens', payload);
    });

    socket.on('map:fog', (payload) => {
      io.emit('map:fog', payload);
    });

    socket.on('map:state', (payload) => {
      io.emit('map:state', payload);
    });

    // Vendor shops: DM shares wares with players; a player buying relays
    // back to everyone (including the DM, who logs it in chat).
    socket.on('shop:wares', (payload) => {
      io.emit('shop:wares', payload);
    });

    socket.on('shop:buy', ({ item, npcName, price }) => {
      const me = session.players.get(socket.id);
      io.emit('shop:buy', {
        item, npcName, price,
        buyer: me ? me.name : socket.id,
        buyerId: socket.id,
        ts: Date.now(),
      });
    });

    socket.on('disconnect', () => {
      const me = session.players.get(socket.id);
      const name = me ? me.name : socket.id;
      const wasDM = session.dmId === socket.id;
      session.players.delete(socket.id);
      if (wasDM) session.dmId = null;
      broadcastLobbyState();
      io.emit('lobby:player-left', { id: socket.id, name });
      console.log('[socket] disconnected', socket.id, name, wasDM ? '(was DM)' : '');
    });
  });

  return { ok: true, port: PORT };
});

ipcMain.handle('stop-session', async () => {
  if (io) {
    io.close();
    io = null;
  }
  session.players.clear();
  session.dmId = null;
  return { ok: true };
});

ipcMain.handle('get-session', async () => ({
  ok: true,
  hosted: !!io,
  port: PORT,
  players: Array.from(session.players.entries()).map(([id, p]) => ({ id, ...p })),
  dmId: session.dmId,
}));

// ---------------------------------------------------------------------------
// Database persistence (campaigns, characters, equipment, notes)
// ---------------------------------------------------------------------------
const uuid = () => require('crypto').randomUUID();
const now = () => Date.now();

// ---- Campaigns ----
ipcMain.handle('db:campaigns:list', async () => {
  const rows = db.prepare('SELECT * FROM campaigns ORDER BY updated_at DESC').all();
  return { ok: true, campaigns: rows };
});

ipcMain.handle('db:campaigns:get', async (_, id) => {
  const row = db.prepare('SELECT * FROM campaigns WHERE id = ?').get(id);
  return { ok: true, campaign: row };
});

ipcMain.handle('db:campaigns:create', async (_, { name }) => {
  const id = uuid();
  const t = now();
  db.prepare('INSERT INTO campaigns (id, name, owner_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?)')
    .run(id, name, null, t, t);
  return { ok: true, campaign: { id, name, owner_id: null, created_at: t, updated_at: t } };
});

ipcMain.handle('db:campaigns:update', async (_, { id, name }) => {
  const t = now();
  db.prepare('UPDATE campaigns SET name = ?, updated_at = ? WHERE id = ?').run(name, t, id);
  return { ok: true };
});

ipcMain.handle('db:campaigns:delete', async (_, id) => {
  db.prepare('DELETE FROM campaigns WHERE id = ?').run(id);
  return { ok: true };
});

// ---- Characters ----
ipcMain.handle('db:characters:list', async (_, campaignId) => {
  const rows = db.prepare('SELECT * FROM characters WHERE campaign_id = ? ORDER BY name ASC').all(campaignId);
  return { ok: true, characters: rows };
});

ipcMain.handle('db:characters:get', async (_, id) => {
  const row = db.prepare('SELECT * FROM characters WHERE id = ?').get(id);
  return { ok: true, character: row };
});

ipcMain.handle('db:characters:create', async (_, { campaignId, ownerId, data }) => {
  const id = uuid();
  const t = now();
  const {
    name = '', player_name = '', race = '', class: charClass = '', level = 1,
    str = 10, dex = 10, con = 10, int = 10, wis = 10, cha = 10,
    hp_max = 10, hp_cur = 10, ac = 10, proficiency = 2, inspiration = 0,
  } = data;
  db.prepare(
    `INSERT INTO characters
       (id, campaign_id, owner_id, name, player_name, race, class, level, str, dex, con, int, wis, cha,
        hp_max, hp_cur, ac, proficiency, inspiration, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id, campaignId, ownerId, name, player_name, race, charClass, level, str, dex, con, int, wis, cha,
    hp_max, hp_cur, ac, proficiency, inspiration, t, t
  );
  return { ok: true, character: { id, campaign_id: campaignId, owner_id: ownerId, ...data } };
});

ipcMain.handle('db:characters:update', async (_, { id, data }) => {
  const t = now();
  const fields = [];
  const values = [];
  const allowed = [
    'name','player_name','race','class','level','str','dex','con','int','wis','cha',
    'hp_max','hp_cur','ac','proficiency','inspiration'
  ];
  for (const k of allowed) {
    if (k in data) { fields.push(`${k} = ?`); values.push(data[k]); }
  }
  if (fields.length === 0) return { ok: true };
  fields.push('updated_at = ?');
  values.push(t, id);
  db.prepare(`UPDATE characters SET ${fields.join(', ')} WHERE id = ?`).run(...values);
  return { ok: true };
});

ipcMain.handle('db:characters:delete', async (_, id) => {
  db.prepare('DELETE FROM characters WHERE id = ?').run(id);
  db.prepare('DELETE FROM equipment WHERE character_id = ?').run(id);
  return { ok: true };
});

// ---- Equipment ----
ipcMain.handle('db:equipment:list', async (_, characterId) => {
  const rows = db.prepare('SELECT * FROM equipment WHERE character_id = ? ORDER BY name ASC').all(characterId);
  return { ok: true, equipment: rows };
});

ipcMain.handle('db:equipment:create', async (_, { characterId, data }) => {
  const id = uuid();
  const t = now();
  const { name = '', type = '', weight = 0, value = 0, quantity = 1, equipped = 0, notes = '' } = data;
  db.prepare(
    `INSERT INTO equipment (id, character_id, name, type, weight, value, quantity, equipped, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(id, characterId, name, type, weight, value, quantity, equipped, notes, t, t);
  return { ok: true, equipment: { id, character_id: characterId, ...data } };
});

ipcMain.handle('db:equipment:update', async (_, { id, data }) => {
  const t = now();
  const fields = [];
  const values = [];
  const allowed = ['name','type','weight','value','quantity','equipped','notes'];
  for (const k of allowed) {
    if (k in data) { fields.push(`${k} = ?`); values.push(data[k]); }
  }
  if (fields.length === 0) return { ok: true };
  fields.push('updated_at = ?');
  values.push(t, id);
  db.prepare(`UPDATE equipment SET ${fields.join(', ')} WHERE id = ?`).run(...values);
  return { ok: true };
});

ipcMain.handle('db:equipment:delete', async (_, id) => {
  db.prepare('DELETE FROM equipment WHERE id = ?').run(id);
  return { ok: true };
});

// ---- Notes ----
ipcMain.handle('db:notes:list', async (_, campaignId) => {
  const rows = db.prepare('SELECT * FROM notes WHERE campaign_id = ? ORDER BY updated_at DESC').all(campaignId);
  return { ok: true, notes: rows };
});

ipcMain.handle('db:notes:create', async (_, { campaignId, title, content = '' }) => {
  const id = uuid();
  const t = now();
  db.prepare('INSERT INTO notes (id, campaign_id, title, content, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(id, campaignId, title, content, t, t);
  return { ok: true, note: { id, campaign_id: campaignId, title, content, created_at: t, updated_at: t } };
});

ipcMain.handle('db:notes:update', async (_, { id, title, content }) => {
  const t = now();
  db.prepare('UPDATE notes SET title = ?, content = ?, updated_at = ? WHERE id = ?').run(title, content, t, id);
  return { ok: true };
});

ipcMain.handle('db:notes:delete', async (_, id) => {
  db.prepare('DELETE FROM notes WHERE id = ?').run(id);
  return { ok: true };
});

// Persist DM session notes to the current campaign when leaving
ipcMain.handle('db:session-notes:save', async (_, { campaignId, notes }) => {
  if (!campaignId) return { ok: false };
  // Clear existing session notes (simple approach) and re-insert
  db.prepare('DELETE FROM notes WHERE campaign_id = ? AND title LIKE "Session:%"').run(campaignId);
  const t = now();
  for (const n of notes) {
    const id = uuid();
    db.prepare('INSERT INTO notes (id, campaign_id, title, content, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run(id, campaignId, n.title, n.content, t, t);
  }
  return { ok: true };
});

// ---- Session Save/Load ----
ipcMain.handle('db:sessions:list', async (_, campaignId) => {
  const rows = db.prepare('SELECT * FROM sessions WHERE campaign_id = ? ORDER BY updated_at DESC').all(campaignId);
  return { ok: true, sessions: rows };
});

ipcMain.handle('db:sessions:create', async (_, { campaignId, name }) => {
  const id = uuid();
  const t = now();
  db.prepare('INSERT INTO sessions (id, campaign_id, name, created_at, updated_at) VALUES (?, ?, ?, ?, ?)')
    .run(id, campaignId, name, t, t);
  return { ok: true, session: { id, campaign_id: campaignId, name, created_at: t, updated_at: t } };
});

ipcMain.handle('db:sessions:save-state', async (_, { sessionId, state }) => {
  const t = now();
  // Clear existing state for this session
  db.prepare('DELETE FROM session_state WHERE session_id = ?').run(sessionId);
  const insert = db.prepare('INSERT INTO session_state (session_id, key, value, updated_at) VALUES (?, ?, ?, ?)');
  for (const [key, value] of Object.entries(state || {})) {
    insert.run(sessionId, key, JSON.stringify(value), t);
  }
  // Update session updated_at
  db.prepare('UPDATE sessions SET updated_at = ? WHERE id = ?').run(t, sessionId);
  return { ok: true };
});

ipcMain.handle('db:sessions:load-state', async (_, sessionId) => {
  const rows = db.prepare('SELECT key, value FROM session_state WHERE session_id = ?').all(sessionId);
  const state = {};
  for (const row of rows) {
    try { state[row.key] = JSON.parse(row.value); } catch { state[row.key] = row.value; }
  }
  return { ok: true, state };
});

ipcMain.handle('db:sessions:delete', async (_, id) => {
  db.prepare('DELETE FROM session_state WHERE session_id = ?').run(id);
  db.prepare('DELETE FROM sessions WHERE id = ?').run(id);
  return { ok: true };
});
