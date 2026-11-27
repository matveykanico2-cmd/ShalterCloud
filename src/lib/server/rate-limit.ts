import type { DatabaseSync } from "node:sqlite";

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

/**
 * A small SQLite-backed fixed-window limiter. Keeping the counter in SQLite
 * means all Next.js workers share the same limit and the state survives a
 * hot-reload during development.
 */
export function consumeRateLimit(
  database: DatabaseSync,
  scope: string,
  key: string,
  limit: number,
  windowMs: number,
  at = Date.now(),
): RateLimitResult {
  const safeLimit = Math.max(1, Math.floor(limit));
  const safeWindow = Math.max(1_000, Math.floor(windowMs));
  database.exec("BEGIN IMMEDIATE");
  try {
    const row = database
      .prepare("SELECT window_started, count FROM rate_limits WHERE scope = ? AND key = ?")
      .get(scope, key) as { window_started: number; count: number } | undefined;

    const expired = !row || at - row.window_started >= safeWindow;
    const windowStarted = expired ? at : row.window_started;
    const count = expired ? 1 : row.count + 1;
    database
      .prepare(
        `INSERT INTO rate_limits (scope, key, window_started, count) VALUES (?, ?, ?, ?)
         ON CONFLICT(scope, key) DO UPDATE SET window_started = excluded.window_started, count = excluded.count`,
      )
      .run(scope, key, windowStarted, count);

    // Keep the table bounded without a background worker.
    database.prepare("DELETE FROM rate_limits WHERE window_started < ?").run(at - safeWindow * 2);
    database.exec("COMMIT");

    const retryAfterSeconds = Math.max(1, Math.ceil((windowStarted + safeWindow - at) / 1000));
    return { allowed: count <= safeLimit, remaining: Math.max(0, safeLimit - count), retryAfterSeconds };
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
}
