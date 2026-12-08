# D&DCustom

A desktop D&D tabletop platform for 1–4 players to play Dungeons & Dragons online together. One player hosts, others join via IP. Split Dungeon Master / Player views with live tracking, dice rolling, skill checks, combat tracker, fog of war, and persistent SQLite storage.

## Features

### Host / Join
- **Host** button starts a local Socket.io server (port 4040, max 4 players)
- **Join** button connects to a host's IP/computer name
- Lobby with roster, role selection (DM or Player, one DM max), and per-session character selection
- Keyboard shortcuts: Space (next turn), Escape (clear selection), R (roll initiative)

### Characters & Equipment
- Full character creation: name, race, class, level, STR/DEX/CON/INT/WIS/CHA, HP, AC, proficiency, inspiration, XP
- Equipment tracking: add items, equip/unequip, quantity, weight, value
- **Auto-roll from character sheet** — click any skill to roll d20 + ability + proficiency
- **Spell tracker** — track spell slots by level, cantrips unlimited
- **Death saves** — track successes/failures, stable/dead states
- **Conditions** — blinded, charmed, frightened, grappled, invisible, paralyzed, poisoned, prone, restrained, stunned, unconscious, and more
- **Short/Long Rest** — restore HP, spell slots, death saves, clear conditions
- Advantage / Disadvantage dice rolling
- SQLite persistence — campaigns, characters, equipment, notes, and saved sessions survive restarts

### Dungeon Master View
- Bottom "Say" text box — broadcasts to all player screens
- Live player-stat panel (HP, AC, status)
- **DM Character Overview** — see all player character sheets side by side with quick HP adjust
- Top-down grid battle map with click-to-move tokens
- **Token avatars** — custom image URLs for tokens
- **Token HP bars** — visual health bars under tokens
- **Map drawing tools** — place walls and clear terrain
- **Map background images** — custom URL backgrounds per page
- **Multiple map pages** — page selector for different dungeon levels/areas
- **Fog of War** with token vision radius and light sources
- **Light sources** — tokens emit light revealing fog (bright/dim radius, color)
- **Measure tool** — click two cells to measure distance
- NPC/monster tracker with live HP/AC
- **Draggable widgets** — dice roller, skill checks, NPC tracker, combat tracker, character overview, handouts, light sources, fog toggle, measure tool — all freely repositionable
- **Combat / Initiative tracker** — turn order, round counter, HP bars, auto-initiative from DEX
- Skill check system — DM sends check (DC hidden), player rolls, everyone sees success/fail
- Session notes (create, edit, delete)
- Handouts (DM-created text handouts shareable with players)
- **Save/Load session state** — save map, tokens, NPCs, chat and resume later

### Player View
- Black screen that the DM describes to
- DM description feed
- **Player chat** — send messages to DM and other players
- **Explored map** — see revealed cells and tokens (fog of war)
- Character sheet with quick-roll skills and macros
- **Macro bar** — one-click saved rolls (attack, damage, skill, custom)
- Recent dice rolls

### Packaging
- Electron desktop app with custom icon
- `npm run dist` produces a Windows `.exe` installer (NSIS)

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
- Sharp (icon generation)

## Repository

https://github.com/BigPapiYokai/D-And-Dcustom
