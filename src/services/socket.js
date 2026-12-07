import { io } from 'socket.io-client';

let socket = null;
const listeners = new Map();

export function connect(url) {
  if (socket) socket.disconnect();
  socket = io(url, {
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000,
  });
  socket.on('connect', () => console.log('[socket] connected', socket.id));
  socket.on('disconnect', () => console.log('[socket] disconnected'));
  socket.on('connect_error', (err) => console.error('[socket] connect_error', err.message));
  return socket;
}

export function getSocket() {
  return socket;
}

export function on(event, cb) {
  if (!socket) return () => {};
  socket.on(event, cb);
  return () => off(event, cb);
}

export function off(event, cb) {
  if (!socket) return;
  socket.off(event, cb);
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
}

export function getId() {
  return socket ? socket.id : null;
}
