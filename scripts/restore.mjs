import fs from "node:fs";
import path from "node:path";
import { openDatabase, databasePath } from "../db/migrate.mjs";

const arg = (name) => {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : null;
};
const input = arg("--in");
if (!input || !process.argv.includes("--confirm")) throw new Error("Usage: npm run db:restore -- --in backups/file.sqlite --confirm");
const source = path.resolve(input);
const target = path.resolve(databasePath());
if (!fs.existsSync(source)) throw new Error(`Backup does not exist: ${source}`);
if (source === target) throw new Error("Restore source must differ from SNAPGRAM_DB.");
const safety = `${target}.pre-restore-${new Date().toISOString().replace(/[:.]/g, "-")}`;
const current = openDatabase(target);
try {
  current.exec("PRAGMA wal_checkpoint(TRUNCATE)");
} finally {
  current.close();
}
fs.copyFileSync(target, safety);
fs.copyFileSync(source, target);
const restored = openDatabase(target);
restored.close();
console.log(`Restored ${source} to ${target}`);
console.log(`Safety backup kept at ${safety}`);
