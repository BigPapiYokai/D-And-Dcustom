import { useState, useEffect } from 'react';

export default function Handouts({ campaign, myRole, onShare }) {
  const [handouts, setHandouts] = useState([]);
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');

  useEffect(() => {
    loadHandouts();
  }, [campaign]);

  const loadHandouts = async () => {
    const res = await window.electronAPI.dbNotesList(campaign.id);
    // Filter handouts (notes with title starting with "Handout:")
    const hs = (res.notes || []).filter((n) => n.title.startsWith('Handout:'));
    setHandouts(hs);
  };

  const handleCreate = async () => {
    if (!newTitle.trim()) return;
    await window.electronAPI.dbNotesCreate(campaign.id, `Handout: ${newTitle}`, newContent);
    setNewTitle('');
    setNewContent('');
    await loadHandouts();
  };

  const handleUpdate = async () => {
    await window.electronAPI.dbNotesUpdate(editingId, `Handout: ${editTitle}`, editContent);
    setEditingId(null);
    await loadHandouts();
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this handout?')) return;
    await window.electronAPI.dbNotesDelete(id);
    await loadHandouts();
  };

  const handleShare = (handout) => {
    if (onShare) onShare(handout);
    // Broadcast to all players
    emitSocket('handout:share', handout);
  };

  useEffect(() => {
    const h = handouts.find((x) => x.id === editingId);
    if (editingId && editingId !== 'new' && h) {
      setEditTitle(h.title.replace('Handout: ', ''));
      setEditContent(h.content || '');
    } else if (editingId === 'new') {
      setEditTitle('');
      setEditContent('');
    }
  }, [editingId, handouts]);

  return (
    <div className="card space-y-3">
      <div className="flex justify-between items-center mb-2">
        <span className="label">Handouts</span>
        {myRole === 'dm' && (
          <button
            className="text-[10px] dnd-btn secondary px-3 py-1"
            onClick={() => setEditingId('new')}
          >
            + New
          </button>
        )}
      </div>
      <p className="text-xs text-dnd-parchment/50 mb-3">
        Shared player handouts for this campaign
      </p>

      {editingId === 'new' ? (
        <div className="p-3 space-y-2">
          <input
            className="dnd-input"
            placeholder="Handout title"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
          />
          <textarea
            className="dnd-input w-full h-32"
            placeholder="Handout content (text, clues, letters, lore…)…"
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <button className="text-xs dnd-btn secondary px-3" onClick={() => setEditingId(null)}>
              Cancel
            </button>
            <button className="text-xs dnd-btn px-3" onClick={handleCreate}>
              Create
            </button>
          </div>
        </div>
      ) : editingId ? (
        <div className="p-3 space-y-2">
          <input
            className="dnd-input"
            placeholder="Title"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
          />
          <textarea
            className="dnd-input w-full h-32"
            placeholder="Content…"
            value={editContent}
            onChange={(e) => setEditContent(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <button className="text-xs dnd-btn secondary px-3" onClick={() => setEditingId(null)}>
              Cancel
            </button>
            <button className="text-xs dnd-btn px-3" onClick={handleUpdate}>
              Save
            </button>
            <button className="text-xs dnd-btn danger px-3" onClick={() => handleDelete(editingId)}>
              Delete
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-1 max-h-64 overflow-y-auto">
          {handouts.length === 0 && (
            <p className="text-xs text-dnd-parchment/50 italic text-center py-2">No handouts yet.</p>
          )}
          {handouts.map((h) => (
            <div
              key={h.id}
              className="p-2 rounded border border-dnd-gold/20 bg-black/20 cursor-pointer hover:border-dnd-gold/50 transition group"
              onClick={() => setEditingId(h.id)}
            >
              <div className="font-medium text-dnd-parchment">{h.title.replace('Handout: ', '')}</div>
              <div className="text-[10px] text-dnd-parchment/50 truncate max-w-xs">
                {h.content || ''}
              </div>
              {myRole === 'dm' && (
                <button
                  className="text-[10px] dnd-btn secondary px-2 py-1 mt-1"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleShare(h);
                  }}
                >
                  Share
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
