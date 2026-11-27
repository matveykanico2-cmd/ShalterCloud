import { openDatabase } from "../db/migrate.mjs";

const db = openDatabase();
const now = Date.now();
const stories = db.prepare("DELETE FROM stories WHERE expires_at <= ?").run(now).changes;
const messages = db.prepare("DELETE FROM messages WHERE expires_at IS NOT NULL AND expires_at <= ?").run(now).changes;
const notes = db.prepare("DELETE FROM notes WHERE expires_at <= ?").run(now).changes;
console.log(JSON.stringify({ expiredAt: now, stories, messages, notes }));
db.close();
