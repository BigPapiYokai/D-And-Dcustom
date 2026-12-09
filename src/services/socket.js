import { io } from 'socket.io-client';

let socket = null;
// Listener registry: callbacks registered BEFORE connect() (e.g. App's
// mount-time 'connect'/'lobby:state' handlers, when no socket exists yet)
// are stored here and attached to the socket as soon as connect() creates
// one. Previously on() was a no-op without a socket, so App's listeners
// were silently dropped and the UI hung on "connecting" forever.
const registry = new Map(); // event -> Set<callback>

export function connect(url) {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }
  socket = io(url, {
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000,
  });
  // Attach everything registered so far.
  for (const [event, callbacks] of registry) {
    for (const cb of callbacks) socket.on(event, cb);
  }
  socket.on('connect', () => console.log('[socket] connected', socket.id));
  socket.on('disconnect', () => console.log('[socket] disconnected'));
  socket.on('connect_error', (err) => console.error('[socket] connect_error', err.message));
  return socket;
}

export function getSocket() {
  return socket;
}

export function on(event, cb) {
  if (!registry.has(event)) registry.set(event, new Set());
  registry.get(event).add(cb);
  if (socket) socket.on(event, cb);
  return () => off(event, cb);
}

export function off(event, cb) {
  const set = registry.get(event);
  if (set) {
    set.delete(cb);
    if (set.size === 0) registry.delete(event);
  }
  if (socket) socket.off(event, cb);
}

export function emit(event, data) {
  if (!socket) {
    console.warn('[socket] emit without connection:', event);
    return;
  }
  socket.emit(event, data);
}

export function disconnect() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
  // Registry is kept on purpose: App-level listeners (registered at mount)
  // must re-attach on the next connect(). View-level listeners remove
  // themselves via their effect cleanups when unmounting.
}

export function getId() {
  return socket ? socket.id : null;
}
