import { useState, useEffect } from 'react';

export default function NotesPage({ campaign, onBack, myRole }) {
  const [notes, setNotes] = useState([]);
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');

  useEffect(() => {
    loadNotes();
  }, [campaign]);

  const loadNotes = async () => {
    const res = await window.electronAPI.dbNotesList(campaign.id);
    setNotes(res.notes || []);
  };

  useEffect(() => {
    const n = notes.find((x) => x.id === editingId);
    if (editingId && n) {
      setEditTitle(n.title);
      setEditContent(n.content || '');
    } else if (editingId === 'new') {
      setEditTitle('');
      setEditContent('');
    }
  }, [editingId, notes]);

  const handleCreate = async () => {
    if (!newTitle.trim()) return;
    await window.electronAPI.dbNotesCreate(campaign.id, newTitle, newContent);
    setNewTitle('');
    setNewContent('');
    await loadNotes();
  };

  const handleUpdate = async () => {
    await window.electronAPI.dbNotesUpdate(editingId, editTitle, editContent);
    setEditingId(null);
    await loadNotes();
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this note?')) return;
    await window.electronAPI.dbNotesDelete(id);
    await loadNotes();
  };

  return (
    <div className="flex flex-col h-full gap-4">
      <header className="card p-4 flex justify-between items-start">
        <div>
          <button
            className="dnd-btn secondary text-xs mb-2"
            onClick={onBack}
          >
            ← Back to Campaign
          </button>
          <h1 className="text-2xl font-serif font-bold text-dnd-gold">Campaign Journal</h1>
          <p className="text-xs text-dnd-parchment/60 uppercase tracking-widest">
            {campaign.name} • {myRole === 'dm' ? 'DM Notes' : 'Player Notes'}
          </p>
        </div>
        {myRole === 'dm' && (
          <button className="dnd-btn secondary px-4" onClick={() => setEditingId('new')}>
            New Note
          </button>
        )}
      </header>

      <div className="flex-1 flex gap-4">
        {/* Left: note list */}
        <aside className="w-80 flex flex-col gap-3">
          <div className="card p-3 flex-1 overflow-y-auto">
            <h2 className="font-serif font-bold text-dnd-gold text-lg mb-3">Notes</h2>
            {notes.length === 0 && (
              <p className="text-xs text-dnd-parchment/50 italic">No notes yet.</p>
            )}
            {notes.map((n) => (
              <button
                key={n.id}
                onClick={() => setEditingId(n.id)}
                className={`w-full text-left p-2 rounded border text-left transition ${
                  editingId === n.id
                    ? 'bg-dnd-gold/20 border-dnd-gold text-dnd-parchment'
                    : 'bg-black/20 border-dnd-gold/30 hover:border-dnd-gold/50 text-dnd-parchment/80'
                }`}
              >
                <div className="font-medium">{n.title}</div>
                <div className="text-[10px] text-dnd-parchment/50 uppercase tracking-wider">
                  {new Date(n.updated_at).toLocaleDateString()}
                </div>
              </button>
            ))}
          </div>
        </aside>

        {/* Right: note editor */}
        <section className="flex-1 overflow-y-auto">
          {editingId === 'new' ? (
            <div className="card p-6">
              <h2 className="font-serif font-bold text-dnd-gold text-lg mb-3">New Note</h2>
              <div className="space-y-3">
                <input
                  className="dnd-input"
                  placeholder="Title"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                />
                <textarea
                  className="dnd-input w-full h-48"
                  placeholder="Content…"
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                />
                <div className="flex justify-end gap-2">
                  <button className="dnd-btn secondary px-4" onClick={() => setEditingId(null)}>
                    Cancel
                  </button>
                  <button className="dnd-btn px-4" onClick={handleCreate}>
                    Save
                  </button>
                </div>
              </div>
            </div>
          ) : editingId ? (
            <div className="card p-6">
              <h2 className="font-serif font-bold text-dnd-gold text-lg mb-3">Edit Note</h2>
              <div className="space-y-3">
                <input
                  className="dnd-input"
                  placeholder="Title"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                />
                <textarea
                  className="dnd-input w-full h-48"
                  placeholder="Content…"
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                />
                <div className="flex justify-end gap-2">
                  <button className="dnd-btn secondary px-4" onClick={() => setEditingId(null)}>
                    Cancel
                  </button>
                  <button className="dnd-btn px-4" onClick={handleUpdate}>
                    Save Changes
                  </button>
                  <button className="dnd-btn danger px-4" onClick={() => handleDelete(editingId)}>
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="card h-full flex flex-col items-center justify-center text-center py-20">
              <span className="text-dnd-parchment/40 text-lg">Select a note to read or edit</span>
            </div>
          )}
        </section>
      </div>

    </div>
  );
}
