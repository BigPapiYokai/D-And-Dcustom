// Database schema for D&DCustom persistence.
// Runs in the Electron main process (Node), not the renderer.

const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

// Store data next to the executable so it survives reinstalls/updates of the app folder.
function userDataDir() {
  // Prefer Electron's app.getPath('userData') when called from main.js;
  // fall back to a local folder if required.
  const env = process.env.DND_DATA_DIR;
  if (env) return env;
  return path.join(__dirname, 'data');
}

function initDb(dbDir) {
  fs.mkdirSync(dbDir, { recursive: true });
  const db = new Database(path.join(dbDir, 'dndcustom.sqlite'));
  db.pragma('journal_mode = WAL');

  // Campaigns
  db.exec(`
    CREATE TABLE IF NOT EXISTS campaigns (
      id          TEXT PRIMARY KEY,
      name        TEXT NOT NULL,
      owner_id    TEXT,
      created_at  INTEGER NOT NULL,
      updated_at  INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS characters (
      id            TEXT PRIMARY KEY,
      campaign_id   TEXT NOT NULL,
      owner_id      TEXT NOT NULL,
      name          TEXT NOT NULL,
      player_name   TEXT,
      race          TEXT,
      class         TEXT,
      level         INTEGER DEFAULT 1,
      str           INTEGER DEFAULT 10,
      dex           INTEGER DEFAULT 10,
      con           INTEGER DEFAULT 10,
      int           INTEGER DEFAULT 10,
      wis           INTEGER DEFAULT 10,
      cha           INTEGER DEFAULT 10,
      hp_max        INTEGER DEFAULT 10,
      hp_cur        INTEGER DEFAULT 10,
      ac            INTEGER DEFAULT 10,
      proficiency   INTEGER DEFAULT 2,
      inspiration   INTEGER DEFAULT 0,
      created_at    INTEGER NOT NULL,
      updated_at    INTEGER NOT NULL,
      FOREIGN KEY(campaign_id) REFERENCES campaigns(id)
    );

    CREATE TABLE IF NOT EXISTS equipment (
      id            TEXT PRIMARY KEY,
      character_id  TEXT NOT NULL,
      name          TEXT NOT NULL,
      type          TEXT,
      weight        REAL DEFAULT 0,
      value         REAL DEFAULT 0,
      quantity      INTEGER DEFAULT 1,
      equipped      INTEGER DEFAULT 0,
      notes         TEXT,
      created_at    INTEGER NOT NULL,
      updated_at    INTEGER NOT NULL,
      FOREIGN KEY(character_id) REFERENCES characters(id)
    );

    CREATE TABLE IF NOT EXISTS notes (
      id            TEXT PRIMARY KEY,
      campaign_id   TEXT NOT NULL,
      title         TEXT NOT NULL,
      content       TEXT,
      created_at    INTEGER NOT NULL,
      updated_at    INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id            TEXT PRIMARY KEY,
      campaign_id   TEXT NOT NULL,
      name          TEXT NOT NULL,
      created_at    INTEGER NOT NULL,
      updated_at    INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS session_state (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id    TEXT NOT NULL,
      key           TEXT NOT NULL,
      value         TEXT NOT NULL,
      updated_at    INTEGER NOT NULL,
      FOREIGN KEY(session_id) REFERENCES sessions(id)
    );
  `);

  return db;
}

module.exports = { initDb, userDataDir };
