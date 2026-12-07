import { useState, useEffect } from 'react';

export default function CampaignList({ onSelect, onCreate, campaigns = [], loading = false }) {
  const [newName, setNewName] = useState('');

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    await onCreate(newName.trim());
    setNewName('');
  };

  return (
    <div className="space-y-4">
      <div className="card">
        <h2 className="font-serif font-bold text-dnd-gold text-xl mb-3">Campaigns</h2>
        <form onSubmit={handleCreate} className="flex gap-2">
          <input
            className="dnd-input flex-1"
            placeholder="New campaign name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            disabled={loading}
          />
          <button className="dnd-btn" type="submit" disabled={loading || !newName.trim()}>
            Create
          </button>
        </form>
      </div>

      <div className="space-y-2">
        {campaigns.length === 0 && (
          <p className="text-dnd-parchment/50 text-sm italic text-center py-4">
            No campaigns yet. Create one to get started.
          </p>
        )}
        {campaigns.map((c) => (
          <button
            key={c.id}
            onClick={() => onSelect(c)}
            className="w-full text-left p-3 rounded border border-dnd-gold/30 bg-dnd-dark/40 hover:border-dnd-gold/50 hover:bg-dnd-dark/60 transition flex justify-between items-center group"
          >
            <div>
              <div className="font-serif font-bold text-dnd-parchment">{c.name}</div>
              <div className="text-xs text-dnd-parchment/50 uppercase tracking-widest">
                {new Date(c.updated_at).toLocaleDateString()}
              </div>
            </div>
            <span className="text-dnd-gold">▶</span>
          </button>
        ))}
      </div>
    </div>
  );
}
