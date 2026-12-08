# D&DCustom

A desktop D&D tabletop platform for 1–4 players to play Dungeons & Dragons online together. One player hosts, others join via IP. Split Dungeon Master / Player views with live tracking, dice rolling, skill checks, combat tracker, fog of war, and persistent SQLite storage.

## Features

### Host / Join
- **Host** button starts a local Socket.io server (port 4040, max 4 players)
- **Join** button connects to a host's IP/computer name
- Lobby with roster, role selection (DM or Player, one DM max), and per-session character selection

### Characters & Equipment
- Full character creation: name, race, class, level, STR/DEX/CON/INT/WIS/CHA, HP, AC, proficiency, inspiration, XP
- Equipment tracking: add items, equip/unequip, quantity, weight, value
- **Auto-roll from character sheet** — click any skill to roll d20 + ability + proficiency
- Advantage / Disadvantage dice rolling
- SQLite persistence — campaigns, characters, equipment, notes, and saved sessions survive restarts

### Dungeon Master View
- Bottom "Say" text box — broadcasts to all player screens
- Live player-stat panel (HP, AC, status)
- Top-down grid battle map with click-to-move tokens
- **Map drawing tools** — place walls and clear terrain
- **Fog of War** with token vision radius (players only see revealed cells)
- NPC/monster tracker with live HP/AC
- **Draggable widgets** — dice roller, skill checks, NPC tracker, combat tracker, character overview, fog toggle
- **Combat / Initiative tracker** — turn order, round counter, HP bars, auto-initiative from DEX
- **DM Character Overview** — see all player character sheets side by side with quick HP adjust
- Skill check system — DM sends check (DC hidden), player rolls, everyone sees success/fail
- Session notes (create, edit, delete)
- **Save/Load session state** — save map, tokens, NPCs, chat and resume later

### Player View
- Black screen that the DM describes to
- DM description feed
- **Player chat** — send messages to DM and other players
- **Explored map** — see revealed cells and tokens (fog of war)
- Character sheet with quick-roll skills
- Recent dice rolls

## Quick Start

```bash
# Install dependencies
npm install

# Terminal 1: Start the Vite dev server
node node_modules\vite\bin\vite.js

# Terminal 2: Start the Electron desktop app
start.bat
```

### Multiplayer
1. One person clicks **Host** and shares their IP address
2. Others click **Join** and enter the host's IP
3. Pick roles (Dungeon Master or Player) and choose characters

## Build Installer

```bash
npm run dist
```

Produces `release/D&DCustom Setup 1.0.0.exe` (Windows NSIS installer).

## Tech Stack

- Electron (desktop shell)
- React + Vite (UI)
- Tailwind CSS (styling)
- Socket.io (real-time networking)
- better-sqlite3 (local persistence)

## Repository

https://github.com/BigPapiYokai/D-And-Dcustom
