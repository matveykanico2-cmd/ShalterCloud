import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { openDatabase } from "../../db/migrate.mjs";
import { consumeRateLimit } from "../../src/lib/server/rate-limit";
import { generateTotpSecret, totpCode, verifyTotp } from "../../src/lib/security/totp";

describe("authentication protection", () => {
  it("enforces a fixed-window limit and resets after the window", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "shalter-auth-"));
    const database = openDatabase(path.join(dir, "test.db"));

    expect(consumeRateLimit(database, "login", "127.0.0.1", 2, 1_000, 10_000)).toMatchObject({ allowed: true, remaining: 1 });
    expect(consumeRateLimit(database, "login", "127.0.0.1", 2, 1_000, 10_100)).toMatchObject({ allowed: true, remaining: 0 });
    expect(consumeRateLimit(database, "login", "127.0.0.1", 2, 1_000, 10_200)).toMatchObject({ allowed: false, remaining: 0 });
    expect(consumeRateLimit(database, "login", "127.0.0.1", 2, 1_000, 11_000)).toMatchObject({ allowed: true, remaining: 1 });
  });

  it("generates and verifies TOTP codes with a small clock-skew window", () => {
    const secret = generateTotpSecret();
    const at = 1_700_000_000_000;
    const code = totpCode(secret, at);
    expect(code).toMatch(/^\d{6}$/);
    expect(verifyTotp(secret, code, at)).toBe(true);
    expect(verifyTotp(secret, "000000", at)).toBe(false);
  });
});
