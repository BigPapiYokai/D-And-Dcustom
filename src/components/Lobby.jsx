import { useState } from 'react';

export default function Lobby({
  name, setName, hostIp, setHostIp,
  connected, connecting, error, players, dmId, me, myRole, canPickDM,
  characters, selectedCharId, onChooseCharacter,
  onHost, onJoinIp, onJoinLobby, onRole, onClearRole, onContinue, onLeave, isElectron, onOpenSettings,
}) {
  const [joinMode, setJoinMode] = useState(false);

  const myChars = characters.filter((c) => c.owner_id === me || characters.length === 0);
  const canContinue = myRole !== null;

  if (!connected) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-6 bg-[url('https://www.transparenttextures.com/patterns/old-paper.png')] bg-cover">
        <div className="text-center">
          <h1 className="text-5xl md:text-7xl font-serif font-bold text-dnd-gold drop-shadow-[2px_2px_0px_rgba(0,0,0,0.8)] tracking-wider mb-2">
            D&D<span className="text-dnd-red">Custom</span>
          </h1>
          <p className="text-dnd-parchment/80 text-lg uppercase tracking-widest">
            Tabletop Roleplaying Platform
          </p>
        </div>

        <div className="flex flex-col md:flex-row gap-4 items-center">
          {isElectron ? (
            <button
              className="dnd-btn text-xl px-10"
              onClick={onHost}
              disabled={connecting}
            >
              {connecting ? 'Starting session...' : 'Host'}
            </button>
          ) : (
            <span className="text-dnd-gold/60 text-sm uppercase tracking-wider">
              Running in browser — hosting requires the desktop app
            </span>
          )}
          <button
            className="dnd-btn secondary text-xl px-10"
            onClick={() => setJoinMode(true)}
            disabled={connecting}
          >
            Join
          </button>
        </div>

        {onOpenSettings && (
          <button className="dnd-btn secondary px-6" onClick={onOpenSettings}>
            ⚙ Settings
          </button>
        )}

        {joinMode && (
          <div className="card w-full max-w-md p-6">
            <h2 className="text-xl font-serif font-bold text-dnd-gold mb-4">Connect to Host</h2>
            <p className="text-sm text-dnd-parchment/70 mb-4">
              Enter the host's computer name or IP address (e.g. <span className="text-dnd-gold">192.168.1.42</span> or <span className="text-dnd-gold">localhost</span>).
            </p>
            <div className="flex gap-2">
              <input
                className="dnd-input flex-1"
                placeholder="Host IP / name"
                value={hostIp}
                onChange={(e) => setHostIp(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && onJoinIp()}
              />
              <button className="dnd-btn" onClick={onJoinIp} disabled={connecting}>
                Join
              </button>
            </div>
            <button
              className="dnd-btn secondary mt-4 w-full"
              onClick={() => setJoinMode(false)}
            >
              Back
            </button>
          </div>
        )}

        {error && (
          <div className="bg-dnd-red/20 border border-dnd-red text-dnd-red px-4 py-2 rounded">
            {error}
          </div>
        )}
      </div>
    );
  }

  // Connected to host — lobby
  return (
    <div className="flex-1 flex flex-col bg-[url('https://www.transparenttextures.com/patterns/old-paper.png')] bg-cover">
      <header className="border-b border-dnd-gold/30 bg-dnd-dark/80 backdrop-blur p-5 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-serif font-bold text-dnd-gold">Session Lobby</h1>
          <p className="text-xs text-dnd-parchment/70 uppercase tracking-widest">
            Connected to host • {players.length} of 4 players
          </p>
        </div>
        <div className="flex gap-3">
          {onOpenSettings && (
            <button className="dnd-btn secondary px-4" onClick={onOpenSettings}>
              ⚙ Settings
            </button>
          )}
          <button className="dnd-btn secondary px-4" onClick={onLeave}>
            Disconnect
          </button>
        </div>
      </header>

      <main className="flex-1 p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-6">
          {/* Your name */}
          <div className="card">
            <span className="label">Your name</span>
            <input
              className="dnd-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Aragorn"
            />
            {!me && (
              <button className="dnd-btn mt-4 w-full" onClick={onJoinLobby} disabled={!name.trim()}>
                Join Lobby
              </button>
            )}
            {me && (
              <p className="mt-2 text-xs text-green-400">You are in the lobby as <span className="text-dnd-gold font-bold">{name}</span>.</p>
            )}
          </div>

          {/* Character selection for this session */}
          <div className="card">
            <span className="label">Character for this Session</span>
            {myChars.length === 0 ? (
              <p className="text-xs text-dnd-parchment/50 italic mb-3">
                No characters yet. Create one in the Campaign view after connecting.
              </p>
            ) : (
              <div className="space-y-2">
                {myChars.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => onChooseCharacter(c.id)}
                    className={`w-full text-left p-2 rounded border text-left transition ${
                      selectedCharId === c.id
                        ? 'bg-dnd-gold/20 border-dnd-gold text-dnd-parchment'
                        : 'bg-black/20 border-dnd-gold/30 hover:border-dnd-gold/50 text-dnd-parchment/80'
                    }`}
                  >
                    <div className="font-medium">{c.name}</div>
                    <div className="text-[10px] text-dnd-parchment/50 uppercase tracking-wider">
                      {c.race} {c.class} • Lvl {c.level}
                    </div>
                    {selectedCharId === c.id && (
                      <span className="text-[10px] text-dnd-green font-bold">Selected</span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Roster */}
          <div className="card">
            <h2 className="font-serif font-bold text-dnd-gold mb-3 text-xl">Roster</h2>
            <div className="space-y-2">
              {players.length === 0 && (
                <p className="text-dnd-parchment/60 text-sm italic">No players yet.</p>
              )}
              {players.map((p) => {
                const ch = characters.find((c) => c.id === p.character);
                return (
                  <div key={p.id} className="flex items-center justify-between p-2 rounded bg-dnd-dark/30 border border-transparent hover:border-dnd-gold/40 transition">
                    <div className="flex items-center gap-3">
                      <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" aria-hidden="true" />
                      <span className="text-dnd-parchment font-medium">{p.name}</span>
                      {ch && (
                        <span className="text-xs text-dnd-gold/60 ml-2">({ch.name})</span>
                      )}
                    </div>
                    <div className="flex gap-2">
                      {p.role === 'dm' && (
                        <span className="text-xs bg-dnd-red/30 text-dnd-red border border-dnd-red/50 px-2 py-0.5 rounded">DUNGEON MASTER</span>
                      )}
                      {p.role === 'player' && (
                        <span className="text-xs bg-dnd-blue/30 text-dnd-blue border border-dnd-blue/50 px-2 py-0.5 rounded">PLAYER</span>
                      )}
                      {!p.role && (
                        <span className="text-xs text-dnd-parchment/50">Undecided</span>
                      )}
                      {p.id === me && (
                        <button className="text-xs dnd-btn secondary px-2 py-1" onClick={() => onClearRole()}>
                          Clear
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          {/* Role selection */}
          <div className="card">
            <h2 className="font-serif font-bold text-dnd-gold mb-3 text-xl">Choose Your Role</h2>
            <p className="text-sm text-dnd-parchment/70 mb-4">
              The Dungeon Master describes the world and runs the game. Players control characters.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                className="dnd-btn py-4"
                onClick={() => onRole('dm')}
                disabled={!canPickDM || myRole === 'dm' || connecting}
              >
                {myRole === 'dm' ? 'Dungeon Master (you)' : 'Dungeon Master'}
                {!canPickDM && <span className="block text-[10px] mt-1 opacity-70">already taken</span>}
              </button>
              <button
                className="dnd-btn secondary py-4"
                onClick={() => onRole('player')}
                disabled={myRole === 'player' || connecting}
              >
                {myRole === 'player' ? 'Player (you)' : 'Player'}
              </button>
            </div>
            {!canPickDM && myRole !== 'dm' && (
              <p className="mt-2 text-xs text-dnd-red/80 bg-dnd-red/10 border border-dnd-red/30 px-3 py-1 rounded">
                The Dungeon Master role is already picked. Choose Player.
              </p>
            )}
            {myRole && (
              <button className="dnd-btn mt-5 w-full" disabled={!canContinue} onClick={onContinue}>
                Continue to {myRole === 'dm' ? 'DM' : 'Player'} View
              </button>
            )}
            {!myRole && (
              <p className="mt-2 text-xs text-dnd-parchment/50 italic">Pick a role to continue.</p>
            )}
            {!selectedCharId && myRole === 'player' && characters.length > 0 && (
              <p className="mt-2 text-xs text-dnd-gold/60 italic">Select your character above for this session.</p>
            )}
          </div>

          {/* Quick info */}
          <div className="card bg-dnd-dark/40">
            <h3 className="font-serif font-bold text-dnd-gold mb-2">How it works</h3>
            <ul className="text-sm text-dnd-parchment/70 space-y-2 list-disc pl-5">
              <li>One person clicks <strong>Host</strong> to start a session.</li>
              <li>Others click <strong>Join</strong> and enter the host's IP.</li>
              <li>Pick <strong>Dungeon Master</strong> or <strong>Player</strong>.</li>
              <li>Players pick a character for the session.</li>
              <li>Only one DM per session.</li>
            </ul>
          </div>
        </div>
      </main>

      {error && (
        <div className="p-4 bg-dnd-red/20 border border-dnd-red text-dnd-red text-sm text-center">
          {error}
        </div>
      )}
    </div>
  );
}
