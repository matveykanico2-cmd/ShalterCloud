import http from "node:http";
import next from "next";
import { WebSocketServer } from "ws";
import { openDatabase } from "./db/migrate.mjs";
import { addSocket, removeSocket, sendToUser } from "./src/lib/server/realtime.mjs";

const dev = process.env.NODE_ENV !== "production";
const hostnameArg = process.argv.indexOf("--hostname");
const portArg = process.argv.indexOf("--port");
const hostname = process.env.HOSTNAME || (hostnameArg >= 0 ? process.argv[hostnameArg + 1] : "0.0.0.0");
const port = Number(process.env.PORT || (portArg >= 0 ? process.argv[portArg + 1] : 3000));
const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();
const database = openDatabase();
const wss = new WebSocketServer({ noServer: true, maxPayload: 64 * 1024 });
const parseCookies = (value = "") => Object.fromEntries(value.split(";").map((part) => part.trim().split("=")).filter(([key, val]) => key && val));
const userFromRequest = (request) => {
  const token = parseCookies(request.headers.cookie).sg_session;
  if (!token) return null;
  return database.prepare("SELECT u.id, u.username FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ? AND u.deactivated_at IS NULL AND s.created_at > ?").get(token, Date.now() - 90 * 86400000);
};
const isMember = (conversationId, userId) => database.prepare("SELECT 1 FROM conversation_members WHERE conversation_id = ? AND user_id = ?").get(conversationId, userId);

function relayCallSignal(userId, message) {
  const conversationId = Number(message.conversationId); const sessionId = String(message.sessionId ?? ""); const targetUserId = Number(message.toUserId);
  if (!conversationId || !sessionId || !targetUserId || !isMember(conversationId, userId) || !isMember(conversationId, targetUserId)) return;
  if (!database.prepare("SELECT 1 FROM call_sessions WHERE id = ? AND conversation_id = ? AND status IN ('ringing','active')").get(sessionId, conversationId)) return;
  sendToUser(targetUserId, { type: "call:signal", conversationId, sessionId, fromUserId: userId, kind: message.kind, data: message.data });
}

wss.on("connection", (socket, request, user) => {
  addSocket(user.id, socket); socket.isAlive = true;
  socket.on("pong", () => { socket.isAlive = true; });
  socket.on("message", (raw) => { try { const message = JSON.parse(raw.toString()); if (message.type === "ping") socket.send(JSON.stringify({ type: "pong" })); if (message.type === "call:signal") relayCallSignal(user.id, message); } catch { socket.close(1003, "Invalid message"); } });
  socket.on("close", () => removeSocket(user.id, socket));
  socket.send(JSON.stringify({ type: "ready", userId: user.id, username: user.username }));
});
const heartbeat = setInterval(() => { for (const socket of wss.clients) { if (socket.isAlive === false) { socket.terminate(); continue; } socket.isAlive = false; socket.ping(); } }, 30000); heartbeat.unref();
await app.prepare();
const server = http.createServer((request, response) => handle(request, response));
server.on("upgrade", (request, socket, head) => { const url = new URL(request.url ?? "/", `http://${request.headers.host ?? "localhost"}`); if (url.pathname !== "/ws") return; const user = userFromRequest(request); if (!user) { socket.write("HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n"); return socket.destroy(); } wss.handleUpgrade(request, socket, head, (client) => wss.emit("connection", client, request, user)); });
server.listen(port, hostname, () => console.log(`Shalter Cloud listening on http://${hostname}:${port}`));
const shutdown = () => { clearInterval(heartbeat); wss.close(); server.close(() => process.exit(0)); }; process.on("SIGTERM", shutdown); process.on("SIGINT", shutdown);
