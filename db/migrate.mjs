// Brings a database up to the current schema. Safe to run on every start:
// tables are CREATE IF NOT EXISTS, and columns added after the first release are added only if missing.
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { ensureWelcomeMessages } from "./welcome.mjs";

// Scripts, tests and the Next.js server all run from the project root.
const SCHEMA = path.join(process.cwd(), "db", "schema.sql");

/** The database file: $SNAPGRAM_DB if set (tests use a temp file), else data/snapgram.db. */
export function databasePath() {
  return process.env.SNAPGRAM_DB || path.join(process.cwd(), "data", "snapgram.db");
}

/** Opens (creating if needed) and migrates the database. */
export function openDatabase(file = databasePath()) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
  migrate(db);
  return db;
}

/** [table, column, definition] — columns added to tables that already existed. */
const ADDED_COLUMNS = [
  ["users", "is_business", "INTEGER NOT NULL DEFAULT 0"],
  ["users", "role", "TEXT NOT NULL DEFAULT 'user'"],
  ["users", "business_category", "TEXT NOT NULL DEFAULT ''"],
  ["users", "is_seed", "INTEGER NOT NULL DEFAULT 0"],
  // Followers/following brought over from another platform (e.g. an Instagram page); added to the real counts.
  ["users", "imported_follower_count", "INTEGER NOT NULL DEFAULT 0"],
  ["users", "imported_following_count", "INTEGER NOT NULL DEFAULT 0"],
  ["users", "phone", "TEXT"],
  ["users", "email_verified", "INTEGER NOT NULL DEFAULT 0"],
  ["users", "phone_verified", "INTEGER NOT NULL DEFAULT 0"],
  ["users", "is_private", "INTEGER NOT NULL DEFAULT 0"],
  ["users", "deactivated_at", "INTEGER"],
  ["users", "two_factor_secret", "TEXT"],
  ["users", "two_factor_enabled", "INTEGER NOT NULL DEFAULT 0"],
  ["users", "backup_codes", "TEXT NOT NULL DEFAULT '[]'"],
  ["sessions", "session_key", "TEXT"],
  ["sessions", "last_seen_at", "INTEGER NOT NULL DEFAULT 0"],
  ["sessions", "user_agent", "TEXT NOT NULL DEFAULT ''"],
  ["sessions", "ip_address", "TEXT NOT NULL DEFAULT ''"],
  ["posts", "alt_text", "TEXT NOT NULL DEFAULT ''"],
  ["posts", "archived_at", "INTEGER"],
  ["posts", "comments_disabled", "INTEGER NOT NULL DEFAULT 0"],
  ["posts", "likes_hidden", "INTEGER NOT NULL DEFAULT 0"],
  ["posts", "comments_restricted", "INTEGER NOT NULL DEFAULT 0"],
  ["posts", "sensitive_content", "INTEGER NOT NULL DEFAULT 0"],
  ["contact_invites", "token", "TEXT"],
  ["comments", "parent_id", "INTEGER REFERENCES comments(id) ON DELETE CASCADE"],
  ["comments", "pinned", "INTEGER NOT NULL DEFAULT 0"],
  ["comments", "hidden", "INTEGER NOT NULL DEFAULT 0"],
  ["post_tags", "x", "REAL NOT NULL DEFAULT 0.5"],
  ["post_tags", "y", "REAL NOT NULL DEFAULT 0.5"],
  ["post_tags", "status", "TEXT NOT NULL DEFAULT 'approved'"],
  ["stories", "text", "TEXT NOT NULL DEFAULT ''"],
  ["stories", "metadata_json", "TEXT NOT NULL DEFAULT '{}'"],
  ["stories", "audience", "TEXT NOT NULL DEFAULT 'followers'"],
  ["stories", "hidden_users_json", "TEXT NOT NULL DEFAULT '[]'"],
  ["conversations", "title", "TEXT NOT NULL DEFAULT ''"],
  ["conversations", "avatar", "TEXT"],
  ["conversations", "is_group", "INTEGER NOT NULL DEFAULT 0"],
  ["conversations", "theme", "TEXT NOT NULL DEFAULT 'default'"],
  ["conversations", "notification_muted", "INTEGER NOT NULL DEFAULT 0"],
  ["conversations", "pinned", "INTEGER NOT NULL DEFAULT 0"],
  ["conversation_members", "role", "TEXT NOT NULL DEFAULT 'member'"],
  ["messages", "reply_to_id", "INTEGER REFERENCES messages(id) ON DELETE SET NULL"],
  ["messages", "metadata_json", "TEXT NOT NULL DEFAULT '{}'"],
  ["messages", "edited_at", "INTEGER"],
  ["messages", "expires_at", "INTEGER"],
  ["messages", "scheduled_at", "INTEGER"],
  ["messages", "pinned", "INTEGER NOT NULL DEFAULT 0"],
  ["conversations", "is_seed", "INTEGER NOT NULL DEFAULT 0"],
  ["messages", "kind", "TEXT NOT NULL DEFAULT 'text'"], // text | post | voice | invoice | receipt | welcome
  ["messages", "invoice_id", "INTEGER REFERENCES invoices(id) ON DELETE SET NULL"],
  ["messages", "voice_seconds", "INTEGER"],
  ["messages", "is_seed", "INTEGER NOT NULL DEFAULT 0"],
  // Custom highlight cover; NULL means use the first story.
  ["highlights", "cover_url", "TEXT"],
  ["privacy_settings", "story_audience", "TEXT NOT NULL DEFAULT 'followers'"],
  ["privacy_settings", "story_replies", "TEXT NOT NULL DEFAULT 'everyone'"],
  ["privacy_settings", "allow_comments", "TEXT NOT NULL DEFAULT 'everyone'"],
  ["privacy_settings", "manual_tag_approval", "INTEGER NOT NULL DEFAULT 0"],
  ["privacy_settings", "hide_likes", "INTEGER NOT NULL DEFAULT 0"],
];

/** @param {DatabaseSync} db */
export function migrate(db) {
  db.exec(fs.readFileSync(SCHEMA, "utf8"));
  for (const [table, column, def] of ADDED_COLUMNS) {
    const cols = db.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name);
    if (!cols.includes(column)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${def}`);
  }
  // Messages saved before `kind` existed: shared posts were plain rows with a post_id.
  db.exec("UPDATE messages SET kind = 'post' WHERE post_id IS NOT NULL AND kind = 'text'");
  db.exec(`
    UPDATE sessions SET session_key = lower(hex(randomblob(32))) WHERE session_key IS NULL;
    UPDATE sessions SET last_seen_at = created_at WHERE last_seen_at = 0;
    CREATE UNIQUE INDEX IF NOT EXISTS sessions_key ON sessions(session_key);
  `);
  db.exec(`
    CREATE INDEX IF NOT EXISTS users_seed ON users(is_seed) WHERE is_seed = 1;
    CREATE UNIQUE INDEX IF NOT EXISTS users_phone ON users(phone) WHERE phone IS NOT NULL;
    CREATE INDEX IF NOT EXISTS messages_seed ON messages(is_seed) WHERE is_seed = 1;
  `);
  ensureWelcomeMessages(db);
}
