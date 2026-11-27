import { performance } from "node:perf_hooks";
import { openDatabase } from "../db/migrate.mjs";

const db = openDatabase();
const start = performance.now();
for (let i = 0; i < 100; i++) db.prepare("SELECT id FROM users ORDER BY id DESC LIMIT 20").all();
const elapsedMs = Math.round((performance.now() - start) * 100) / 100;
console.log(JSON.stringify({ queries: 100, elapsedMs, averageMs: Math.round((elapsedMs / 100) * 1000) / 1000 }));
db.close();
