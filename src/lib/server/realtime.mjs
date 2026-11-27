/** In-process realtime registry shared by the custom HTTP server and route handlers. */
const socketsByUser = new Map();
export function addSocket(userId, socket) { const sockets = socketsByUser.get(userId) ?? new Set(); sockets.add(socket); socketsByUser.set(userId, sockets); }
export function removeSocket(userId, socket) { const sockets = socketsByUser.get(userId); if (!sockets) return; sockets.delete(socket); if (!sockets.size) socketsByUser.delete(userId); }
export function sendToUser(userId, message) { const payload = JSON.stringify(message); for (const socket of socketsByUser.get(userId) ?? []) if (socket.readyState === 1) socket.send(payload); }
export function broadcastToUsers(userIds, message, exceptUserId) { for (const userId of new Set(userIds)) if (userId !== exceptUserId) sendToUser(userId, message); }
