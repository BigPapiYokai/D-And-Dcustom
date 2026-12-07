const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const { Server } = require('socket.io');
const { initDb, userDataDir } = require('./src/db');

// ---------------------------------------------------------------------------
// Electron window
// ---------------------------------------------------------------------------
let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 1000,
    minHeight: 700,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.once('ready-to-show', () => mainWindow.show());

  const isDev = process.env.NODE_ENV !== 'production' && !app.isPackaged;
  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, 'dist', 'index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

let db = null;

app.whenReady().then(() => {
  const dbDir = userDataDir();
  db = initDb(dbDir);
  console.log('[db] initialized at', dbDir);

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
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
    me: null, // filled per-connection
  };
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
      io.emit('lobby:state', { ...lobbyState(), me: socket.id });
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

      io.emit('lobby:state', { ...lobbyState(), me: socket.id });
      io.emit('role:assigned', { socketId: socket.id, role: me.role });
    });

    socket.on('role:clear', () => {
      const me = session.players.get(socket.id);
      if (!me) return;
      if (me.role === 'dm') session.dmId = null;
      me.role = null;
      io.emit('lobby:state', { ...lobbyState(), me: socket.id });
    });

    socket.on('character:set', ({ character }) => {
      const me = session.players.get(socket.id);
      if (me) me.character = character;
      io.emit('lobby:state', { ...lobbyState(), me: socket.id });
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

    socket.on('disconnect', () => {
      const me = session.players.get(socket.id);
      const name = me ? me.name : socket.id;
      const wasDM = session.dmId === socket.id;
      session.players.delete(socket.id);
      if (wasDM) session.dmId = null;
      io.emit('lobby:state', { ...lobbyState(), me: null });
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
