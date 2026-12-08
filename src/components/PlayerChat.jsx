import { useState, useEffect } from 'react';
import { on, emit } from '../services/socket';

export default function PlayerChat({ players, me, myName }) {
  const [message, setMessage] = useState('');
  const [chatHistory, setChatHistory] = useState([]);

  useEffect(() => {
    const sub = on('game:chat', ({ text, sender, id, ts }) => {
      setChatHistory((prev) => [...prev.slice(-50), { text, sender, id, ts }]);
    });
    return () => sub && sub();
  }, [me, players]);

  const handleSend = () => {
    if (!message.trim()) return;
    emit('game:chat', { text: message, sender: myName || 'Player' });
    setMessage('');
  };

  return (
    <div className="card space-y-3">
      <span className="label">Player Chat</span>
      <div className="h-40 overflow-y-auto border border-dnd-gold/20 bg-black/40 rounded p-2 text-xs space-y-1">
        {chatHistory.length === 0 && (
          <p className="text-dnd-parchment/40 italic">No messages yet.</p>
        )}
        {chatHistory.map((m) => (
          <div key={m.ts} className="flex justify-between">
            <span
              className={`font-bold text-xs ${
                m.sender === 'DM' ? 'text-dnd-gold' : m.sender === 'system' ? 'text-dnd-green' : 'text-dnd-blue'
              }`}
            >
              {m.sender === 'DM' ? 'DM' : m.sender}
            </span>
            <span className="text-dnd-parchment/70 text-xs">{m.text}</span>
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          className="dnd-input flex-1 h-10 text-sm"
          placeholder="Say something…"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
        />
        <button className="dnd-btn px-4" onClick={handleSend}>
          Send
        </button>
      </div>
    </div>
  );
}
