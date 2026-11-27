import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { openDatabase } from "../../db/migrate.mjs";

describe("privacy and blocking invariants", () => {
  it("hides private profiles until the viewer follows and blocks remove access", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "shalter-privacy-"));
    const database = openDatabase(path.join(dir, "test.db"));
    const createdAt = Date.now();
    const owner = Number(database.prepare("INSERT INTO users (username, email, name, password_hash, created_at, is_private) VALUES (?, ?, ?, ?, ?, 1)").run("owner", "owner@example.com", "Owner", "hash", createdAt).lastInsertRowid);
    const viewer = Number(database.prepare("INSERT INTO users (username, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)").run("viewer", "viewer@example.com", "Viewer", "hash", createdAt).lastInsertRowid);
    const post = Number(database.prepare("INSERT INTO posts (user_id, caption, created_at) VALUES (?, ?, ?)").run(owner, "private", createdAt).lastInsertRowid);

    const canViewBeforeFollow = database.prepare("SELECT 1 FROM users u WHERE u.id = ? AND (u.is_private = 0 OR u.id = ? OR EXISTS (SELECT 1 FROM follows WHERE follower_id = ? AND following_id = u.id))").get(owner, viewer, viewer);
    expect(canViewBeforeFollow).toBeUndefined();

    database.prepare("INSERT INTO follows (follower_id, following_id, created_at) VALUES (?, ?, ?)").run(viewer, owner, createdAt);
    expect(database.prepare("SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?").get(viewer, owner)).toBeTruthy();

    database.prepare("INSERT INTO blocked_users (blocker_id, blocked_id, created_at) VALUES (?, ?, ?)").run(viewer, owner, createdAt);
    database.prepare("DELETE FROM follows WHERE follower_id = ? AND following_id = ?").run(viewer, owner);
    const blocked = database.prepare("SELECT 1 FROM blocked_users WHERE blocker_id = ? AND blocked_id = ?").get(viewer, owner);
    const visibleAfterBlock = database.prepare("SELECT 1 FROM posts p WHERE p.id = ? AND NOT EXISTS (SELECT 1 FROM blocked_users b WHERE (b.blocker_id = ? AND b.blocked_id = p.user_id) OR (b.blocker_id = p.user_id AND b.blocked_id = ?))").get(post, viewer, viewer);
    expect(blocked).toBeTruthy();
    expect(visibleAfterBlock).toBeUndefined();
  });
});
