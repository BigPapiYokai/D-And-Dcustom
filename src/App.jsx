import { useState, useEffect, useCallback } from 'react';
import { connect, on, emit, disconnect, getId } from './services/socket';
import Lobby from './components/Lobby';
import PlayerView from './components/PlayerView';
import DMView from './components/DMView';
import CampaignList from './components/CampaignList';
import CharactersPage from './components/CharactersPage';
import NotesPage from './components/NotesPage';
import SettingsModal from './components/SettingsModal';

const DEFAULT_SETTINGS = { defaultFog: true, showGrid: true, confirmLeave: true, reduceMotion: false };

function loadSettings() {
  try {
    const raw = localStorage.getItem('dnd:settings');
    if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch { /* fall through to defaults */ }
  return { ...DEFAULT_SETTINGS };
}

const VIEWS = {
  LOBBY: 'lobby',
  CAMPAIGN: 'campaign',
  CHARACTERS: 'characters',
  NOTES: 'notes',
  DM: 'dm',
  PLAYER: 'player',
};

export default function App() {
  const [view, setView] = useState(VIEWS.LOBBY);
  const [players, setPlayers] = useState([]);
  const [dmId, setDmId] = useState(null);
  const [me, setMe] = useState(null);
  const [myRole, setMyRole] = useState(null);
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState(null);
  const [name, setName] = useState(localStorage.getItem('dnd:name') || '');
  const [hostIp, setHostIp] = useState('');

  // Campaign / character persistence
  const [campaigns, setCampaigns] = useState([]);
  const [selectedCampaign, setSelectedCampaign] = useState(null);
  const [characters, setCharacters] = useState([]);
  const [equipment, setEquipment] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedCharId, setSelectedCharId] = useState(null); // character chosen for this session

  // Settings (persisted locally) + modal visibility
  const [settings, setSettings] = useState(loadSettings);
  const [showSettings, setShowSettings] = useState(false);
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);

  useEffect(() => {
    try { localStorage.setItem('dnd:settings', JSON.stringify(settings)); } catch { /* ignore */ }
  }, [settings]);

  const handleLeaveRequest = () => {
    if (settings.confirmLeave) setShowLeaveConfirm(true);
    else handleLeave();
  };

  // ---- Socket listeners ----
  useEffect(() => {
    const subs = [];
    subs.push(on('lobby:state', (s) => {
      setPlayers(s.players);
      setDmId(s.dmId);
      setMe(s.me);
      const p = s.players.find((x) => x.id === s.me);
      setMyRole(p ? p.role : null);
      // Sync selected character into session roster
      if (p && p.character && selectedCharId !== p.character) {
        setSelectedCharId(p.character);
      }
    }));
    subs.push(on('connect', () => {
      setConnected(true);
      setConnecting(false);
    }));
    subs.push(on('disconnect', () => {
      setConnected(false);
      setConnecting(false);
    }));
    subs.push(on('connect_error', (err) => {
      setConnecting(false);
      setError(err.message || 'Connection failed.');
    }));
    subs.push(on('role:rejected', ({ reason }) => {
      setError(reason === 'dm_taken' ? 'The Dungeon Master role has already been taken.' : 'Role unavailable.');
    }));
    subs.push(on('role:assigned', ({ socketId, role }) => {
      // Guard: only apply if this assignment is for us.
      if (socketId && getId() && socketId !== getId()) return;
      setMyRole(role);
    }));

    // Dice results broadcast
    subs.push(on('dice:result', ({ expression, total, rolls, characterName, actorId, ts }) => {
      // handled in views via their own listeners
    }));

    // Skill check result broadcast (success/fail, no DC)
    subs.push(on('skill:check:result', ({ skill, total, success, targetId, characterId, actorId, ts }) => {
      // handled in PlayerView/DMView
    }));

    return () => subs.forEach((s) => s && s());
  }, []);

  // Auto-roll skill from character sheet (dispatched as window event)
  useEffect(() => {
    const handleSkillRoll = (e) => {
      const { skill, total, d20, bonus, characterId, characterName } = e.detail;
      emit('dice:roll', {
        expression: skill,
        total,
        rolls: [{ type: 'dice', count: 1, sides: 20, rolls: [d20], sign: 1, total: d20 }, { type: 'flat', value: bonus, sign: 1 }],
        characterId,
      });
    };
    window.addEventListener('dnd:skill-roll', handleSkillRoll);
    return () => window.removeEventListener('dnd:skill-roll', handleSkillRoll);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Only handle when an input isn't focused
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;

      if (e.key === ' ' || e.key === 'Spacebar') {
        e.preventDefault();
        // Next turn in combat - handled via DMView
        window.dispatchEvent(new CustomEvent('dnd:next-turn'));
      }
      if (e.key === 'Escape') {
        window.dispatchEvent(new CustomEvent('dnd:clear-selection'));
      }
      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('dnd:roll-initiative'));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (name.trim()) localStorage.setItem('dnd:name', name.trim());
  }, [name]);

  // Load campaigns when connected
  useEffect(() => {
    if (!connected || !window.electronAPI) return;
    let mounted = true;
    (async () => {
      try {
        const res = await window.electronAPI.dbCampaignsList();
        if (mounted) setCampaigns(res.campaigns || []);
      } catch (e) {
        console.warn('db campaigns list failed', e);
      }
    })();
    return () => { mounted = false; };
  }, [connected]);

  // ---- Host / Join ----
  const handleHost = async () => {
    setError(null);
    setConnecting(true);
    try {
      const res = await window.electronAPI.hostSession();
      connect(`http://localhost:${res.port}`);
    } catch (e) {
      setConnecting(false);
      setError(e.message || 'Failed to start hosting.');
    }
  };

  const handleJoinIp = () => {
    setError(null);
    setConnecting(true);
    const ip = hostIp.trim() || 'localhost';
    connect(`http://${ip}:4040`);
  };

  const handleJoinLobby = () => {
    setError(null);
    if (!name.trim()) return setError('Enter your name.');
    if (!getId()) return setError('Not connected to a host yet.');
    emit('lobby:join', { name: name.trim() });
  };

  const handleRole = (role) => {
    setError(null);
    emit('role:select', { role });
  };

  const handleClearRole = () => {
    emit('role:clear');
    setMyRole(null);
  };

  const handleContinue = () => {
    if (myRole === 'dm' || myRole === 'player') setView(VIEWS.CAMPAIGN);
  };

  const handleLeave = () => {
    disconnect();
    setView(VIEWS.LOBBY);
    setPlayers([]);
    setDmId(null);
    setMe(null);
    setMyRole(null);
    setConnected(false);
    setError(null);
    setSelectedCampaign(null);
    setCharacters([]);
    setEquipment([]);
    setSelectedCharId(null);
  };

  // ---- Campaign actions ----
  const handleSelectCampaign = async (campaign) => {
    setSelectedCampaign(campaign);
    setView(VIEWS.CHARACTERS);
    await loadCharacters(campaign.id);
  };

  const handleCreateCampaign = async (campaignName) => {
    setLoading(true);
    try {
      const res = await window.electronAPI.dbCampaignsCreate(campaignName);
      setCampaigns((prev) => [res.campaign, ...prev]);
    } finally {
      setLoading(false);
    }
  };

  const loadCharacters = async (campaignId) => {
    setLoading(true);
    try {
      const chars = await window.electronAPI.dbCharactersList(campaignId);
      setCharacters(chars.characters || []);
      const first = (chars.characters || [])[0];
      if (first) {
        await loadEquipment(first.id);
        setSelectedCharId(first.id);
      } else {
        setEquipment([]);
        setSelectedCharId(null);
      }
    } finally {
      setLoading(false);
    }
  };

  const loadEquipment = async (characterId) => {
    const eq = await window.electronAPI.dbEquipmentList(characterId);
    setEquipment(eq.equipment || []);
  };

  const handleCreateCharacter = async (data) => {
    if (!selectedCampaign) return;
    await window.electronAPI.dbCharactersCreate(
      selectedCampaign.id,
      me,
      data
    );
    await loadCharacters(selectedCampaign.id);
  };

  const handleUpdateCharacter = async (id, data) => {
    await window.electronAPI.dbCharactersUpdate(id, data);
    await loadCharacters(selectedCampaign.id);
  };

  const handleDeleteCharacter = async (id) => {
    await window.electronAPI.dbCharactersDelete(id);
    await loadCharacters(selectedCampaign.id);
  };

  const handleUpdateEquipment = async (id, data) => {
    // 'new' means create
    if (id === 'new') {
      const sel = characters.find((c) => c.id === selectedCharId) || characters[0];
      if (!sel) return;
      await window.electronAPI.dbEquipmentCreate(sel.id, data);
      await loadEquipment(sel.id);
      return;
    }
    await window.electronAPI.dbEquipmentUpdate(id, data);
    const sel = characters.find((c) => c.id === selectedCharId);
    if (sel) await loadEquipment(sel.id);
  };

  const handleDeleteEquipment = async (id) => {
    await window.electronAPI.dbEquipmentDelete(id);
    const sel = characters.find((c) => c.id === selectedCharId);
    if (sel) await loadEquipment(sel.id);
  };

  // Choose character for this session (lobby)
  const handleChooseCharacter = async (characterId) => {
    setSelectedCharId(characterId);
    emit('character:set', { character: characterId });
  };

  const isConnected = connected && !!getId();
  const canPickDM = dmId === null || dmId === me;
  const myPlayer = players.find((p) => p.id === me);
  const myCharacter = characters.find((c) => c.id === selectedCharId);

  return (
    <div className={`min-h-screen flex flex-col ${settings.reduceMotion ? 'reduce-motion' : ''}`}>
      {view === VIEWS.LOBBY && (
        <Lobby
          name={name}
          setName={setName}
          hostIp={hostIp}
          setHostIp={setHostIp}
          connected={isConnected}
          connecting={connecting}
          error={error}
          players={players}
          dmId={dmId}
          me={me}
          myRole={myRole}
          canPickDM={canPickDM}
          characters={characters}
          selectedCharId={selectedCharId}
          onChooseCharacter={handleChooseCharacter}
          onHost={handleHost}
          onJoinIp={handleJoinIp}
          onJoinLobby={handleJoinLobby}
          onRole={handleRole}
          onClearRole={handleClearRole}
          onContinue={handleContinue}
          onLeave={handleLeaveRequest}
          isElectron={!!window.electronAPI}
          onOpenSettings={() => setShowSettings(true)}
        />
      )}

      {view === VIEWS.CAMPAIGN && (
        <div className="flex-1 flex flex-col bg-[url('https://www.transparenttextures.com/patterns/old-paper.png')] bg-cover">
          <header className="border-b border-dnd-gold/30 bg-dnd-dark/80 backdrop-blur p-5 flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-serif font-bold text-dnd-gold">Choose a Campaign</h1>
              <p className="text-xs text-dnd-parchment/70 uppercase tracking-widest">
                Select or create a campaign for this session
              </p>
            </div>
            <div className="flex gap-2">
              <button className="dnd-btn secondary px-4" onClick={() => setShowSettings(true)}>
                ⚙ Settings
              </button>
              <button className="dnd-btn secondary px-4" onClick={handleLeaveRequest}>
                Back to Lobby
              </button>
              {selectedCampaign && (
                <button className="dnd-btn px-4" onClick={() => setView(VIEWS.NOTES)}>
                  Journal
                </button>
              )}
            </div>
          </header>
          <main className="flex-1 p-8">
            {selectedCampaign ? (
              <div className="text-center py-20">
                <h2 className="text-xl font-serif font-bold text-dnd-gold mb-2">{selectedCampaign.name}</h2>
                <p className="text-dnd-parchment/60">Select "Characters" to manage characters, or "Journal" for notes.</p>
                <div className="mt-8 flex gap-4 justify-center">
                  <button className="dnd-btn px-8" onClick={() => setView(VIEWS.CHARACTERS)}>
                    Characters
                  </button>
                  <button className="dnd-btn secondary px-8" onClick={() => setView(VIEWS.NOTES)}>
                    Journal
                  </button>
                  <button
                    className="dnd-btn px-8"
                    onClick={() => setView(myRole === 'dm' ? VIEWS.DM : VIEWS.PLAYER)}
                  >
                    {myRole === 'dm' ? 'Enter DM View' : 'Enter Player View'}
                  </button>
                </div>
              </div>
            ) : (
              <CampaignList
                campaigns={campaigns}
                loading={loading}
                onSelect={handleSelectCampaign}
                onCreate={handleCreateCampaign}
              />
            )}
          </main>
        </div>
      )}

      {view === VIEWS.NOTES && selectedCampaign && (
        <NotesPage
          campaign={selectedCampaign}
          myRole={myRole}
          onBack={() => setView(VIEWS.CAMPAIGN)}
        />
      )}

      {view === VIEWS.CHARACTERS && selectedCampaign && (
        <CharactersPage
          campaign={selectedCampaign}
          myId={me}
          myRole={myRole}
          characters={characters}
          equipment={equipment}
          selectedCharId={selectedCharId}
          onCreateCharacter={handleCreateCharacter}
          onUpdateCharacter={handleUpdateCharacter}
          onDeleteCharacter={handleDeleteCharacter}
          onUpdateEquipment={handleUpdateEquipment}
          onDeleteEquipment={handleDeleteEquipment}
          onSelectChar={setSelectedCharId}
          onEnterGame={() => setView(myRole === 'dm' ? VIEWS.DM : VIEWS.PLAYER)}
          onBack={() => setView(VIEWS.CAMPAIGN)}
        />
      )}

      {view === VIEWS.DM && (
        <DMView
          players={players}
          dmId={dmId}
          me={me}
          myName={name}
          characters={characters}
          onLeave={handleLeaveRequest}
          settings={settings}
          onOpenSettings={() => setShowSettings(true)}
        />
      )}

      {view === VIEWS.PLAYER && (
        <PlayerView
          players={players}
          dmId={dmId}
          me={me}
          myName={name}
          character={myCharacter}
          onLeave={handleLeaveRequest}
          settings={settings}
          onOpenSettings={() => setShowSettings(true)}
          equipment={equipment}
          onAddEquipment={(data) => handleUpdateEquipment('new', data)}
        />
      )}

      {showSettings && (
        <SettingsModal
          settings={settings}
          onChange={setSettings}
          onClose={() => setShowSettings(false)}
          onStartTutorial={() => {
            setShowSettings(false);
            window.dispatchEvent(new CustomEvent('dnd:start-tour'));
          }}
        />
      )}

      {showLeaveConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-dnd-dark border-2 border-dnd-gold rounded-lg p-6 shadow-2xl max-w-md w-full">
            <h2 className="text-xl font-serif font-bold text-dnd-gold mb-2">Leave Session?</h2>
            <p className="text-dnd-parchment/70 text-sm mb-4">
              You are about to leave the session and disconnect. Unsaved in-game state on the map will be lost. Continue?
            </p>
            <div className="flex gap-2 justify-end">
              <button className="dnd-btn secondary px-4" onClick={() => setShowLeaveConfirm(false)}>Cancel</button>
              <button
                className="dnd-btn danger px-4"
                onClick={() => { setShowLeaveConfirm(false); handleLeave(); }}
              >
                Leave Session
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
