import { useState, useEffect } from 'react';

export default function SessionManager({ campaign, onLoadState, myRole }) {
  const [sessions, setSessions] = useState([]);
  const [newName, setNewName] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadSessions();
  }, [campaign]);

  const loadSessions = async () => {
    const res = await window.electronAPI.dbSessionsList(campaign.id);
    setSessions(res.sessions || []);
  };

  const handleCreate = async () => {
    if (!newName.trim()) return;
    setLoading(true);
    const res = await window.electronAPI.dbSessionsCreate(campaign.id, newName.trim());
    setNewName('');
    setLoading(false);
    await loadSessions();
    return res.session;
  };

  const handleLoad = async (sessionId) => {
    const res = await window.electronAPI.dbSessionsLoadState(sessionId);
    if (onLoadState) onLoadState(res.state || {});
    return res.state;
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this saved session?')) return;
    await window.electronAPI.dbSessionsDelete(id);
    await loadSessions();
  };

  return (
    <div className="card space-y-3">
      <span className="label">Save / Load Session</span>
      <p className="text-xs text-dnd-parchment/50 mb-3">
        Save map, tokens, NPCs, and chat to resume later.
      </p>

      <div className="flex gap-2 mb-3">
        <input
          className="dnd-input flex-1"
          placeholder="Session name"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
        />
        <button className="dnd-btn secondary px-3 text-xs" onClick={handleCreate} disabled={loading || !newName.trim()}>
          {loading ? 'Saving…' : 'Save'}
        </button>
      </div>

      <div className="space-y-1 max-h-48 overflow-y-auto">
        {sessions.length === 0 && (
          <p className="text-xs text-dnd-parchment/50 italic text-center py-2">No saved sessions.</p>
        )}
        {sessions.map((s) => (
          <div
            key={s.id}
            className="flex items-center justify-between p-2 rounded border border-dnd-gold/20 bg-black/20 hover:border-dnd-gold/50 transition cursor-pointer group"
            onClick={() => handleLoad(s.id)}
          >
            <div>
              <div className="font-medium text-dnd-parchment">{s.name}</div>
              <div className="text-[10px] text-dnd-parchment/50 uppercase tracking-wider">
                {new Date(s.updated_at).toLocaleString()}
              </div>
            </div>
            <div className="flex gap-1">
              <span className="text-[10px] text-dnd-gold font-bold">↻</span>
              {myRole === 'dm' && (
                <button
                  className="text-[10px] dnd-btn danger px-2 py-1"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(s.id);
                  }}
                >
                  ✕
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
