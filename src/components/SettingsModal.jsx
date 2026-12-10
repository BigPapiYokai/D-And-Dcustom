import { useState } from 'react';

export default function SettingsModal({ settings, onChange, onClose, onStartTutorial }) {
  const [tab, setTab] = useState('settings'); // 'settings' | 'help'

  const toggle = (key, label, desc) => (
    <label className="flex items-start gap-3 p-3 rounded border border-dnd-gold/20 bg-black/20 cursor-pointer">
      <input
        type="checkbox"
        className="form-checkbox text-dnd-gold mt-0.5"
        checked={!!settings?.[key]}
        onChange={(e) => onChange?.({ ...(settings || {}), [key]: e.target.checked })}
      />
      <span>
        <span className="block text-sm font-bold text-dnd-parchment">{label}</span>
        <span className="block text-xs text-dnd-parchment/60 mt-0.5">{desc}</span>
      </span>
    </label>
  );

  const startTutorial = () => {
    onClose?.();
    if (onStartTutorial) onStartTutorial();
    else window.dispatchEvent(new CustomEvent('dnd:start-tour'));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-dnd-dark border-2 border-dnd-gold rounded-lg shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-dnd-gold/30">
          <h2 className="text-xl font-serif font-bold text-dnd-gold">⚙ Settings</h2>
          <button className="dnd-btn secondary px-3 py-1 text-xs" onClick={onClose}>Close</button>
        </div>

        <div className="flex gap-2 px-4 pt-4">
          <button
            className={`px-3 py-1.5 rounded text-xs font-bold border ${tab === 'settings' ? 'bg-dnd-gold text-dnd-dark border-dnd-gold' : 'border-dnd-gold/30 text-dnd-parchment/70'}`}
            onClick={() => setTab('settings')}
          >Settings</button>
          <button
            className={`px-3 py-1.5 rounded text-xs font-bold border ${tab === 'help' ? 'bg-dnd-gold text-dnd-dark border-dnd-gold' : 'border-dnd-gold/30 text-dnd-parchment/70'}`}
            onClick={() => setTab('help')}
          >Tutorial &amp; Help</button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {tab === 'settings' && (
            <div className="space-y-2">
              {toggle('defaultFog', 'Fog of war on new maps by default', 'New map pages start with fog of war enabled, so players only see what their tokens reveal.')}
              {toggle('showGrid', 'Show map grid lines', 'Draw the 5-foot grid lines over battle maps. Turn off for a cleaner picture-book look.')}
              {toggle('confirmLeave', 'Confirm before leaving a session', 'Ask for confirmation before disconnecting, so a stray click does not end the game.')}
              {toggle('reduceMotion', 'Reduce motion', 'Disable animations and transitions throughout the app.')}
              <p className="text-xs text-dnd-parchment/50 italic pt-1">Settings are saved on this device automatically.</p>
            </div>
          )}

          {tab === 'help' && (
            <div className="space-y-4 text-sm text-dnd-parchment/80">
              <div>
                <h3 className="font-serif font-bold text-dnd-gold mb-1">Interactive Tutorial</h3>
                <p>The guided tour highlights each part of the DM screen one step at a time — page bar, battle map, dice, skill checks, NPCs, combat and more. Use Back / Next to walk through it, or Finish to exit. (The tour runs in the DM view.)</p>
                <button className="dnd-btn px-4 py-2 text-xs mt-2" onClick={startTutorial}>🎓 Start Interactive Tutorial</button>
              </div>
              <div>
                <h3 className="font-serif font-bold text-dnd-gold mb-1">Getting started</h3>
                <ul className="list-disc pl-5 space-y-1 text-dnd-parchment/70">
                  <li>One person clicks <strong>Host</strong>; everyone else clicks <strong>Join</strong> and enters the host IP (port 4040, a Tailscale IP works for remote friends).</li>
                  <li>Pick <strong>Dungeon Master</strong> or <strong>Player</strong> in the lobby — only one DM per session.</li>
                  <li>DM: use the page bar to add maps, or describe a place and click <strong>Generate Map</strong>. Tick <strong>Large city map</strong> for a 40×40 city.</li>
                  <li>DM: drag tokens on the map, describe the scene in the chat box, and call skill checks from the panels.</li>
                  <li>Players: your screen stays dark until the DM reveals the map — explored cells and tokens appear as you advance.</li>
                </ul>
              </div>
              <div>
                <h3 className="font-serif font-bold text-dnd-gold mb-1">Monster Manual &amp; Codex</h3>
                <ul className="list-disc pl-5 space-y-1 text-dnd-parchment/70">
                  <li>DM: <strong>📖 Monster Manual</strong> (header) — add a monster token straight onto the map, and/or track it as an NPC with HP/AC.</li>
                  <li>Everyone: <strong>📚 Codex</strong> — quick reference for spells, gear and conditions. Players with a character can add gear directly to their sheet.</li>
                </ul>
              </div>
              <div>
                <h3 className="font-serif font-bold text-dnd-gold mb-1">Vendor NPCs &amp; shops</h3>
                <ul className="list-disc pl-5 space-y-1 text-dnd-parchment/70">
                  <li>DM: in the <strong>NPCs</strong> panel, click <strong>🎲 Generate</strong> and pick a job (Blacksmith, Herbalist, Innkeeper…). The job decides their wares and prices.</li>
                  <li>Click <strong>Share Shop</strong> on a vendor and a shop window pops up on every player's screen — they can Buy items onto their character's gear.</li>
                </ul>
              </div>
              <div>
                <h3 className="font-serif font-bold text-dnd-gold mb-1">Panels &amp; maps</h3>
                <ul className="list-disc pl-5 space-y-1 text-dnd-parchment/70">
                  <li>Reorder DM panels with ↑ ↓, collapse with ▸, drag ↕ to resize a panel, or drag the column edge to widen it. <strong>Reset Layout</strong> restores defaults.</li>
                  <li>Maps are generated procedurally in the app (seeded drawing, no AI service) — instant and offline, with a stylized illustrated look.</li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
