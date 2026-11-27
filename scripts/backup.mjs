import fs from "node:fs";
import path from "node:path";
import { openDatabase, databasePath } from "../db/migrate.mjs";

const arg = (name) => {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : null;
};
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const output = path.resolve(arg("--out") || path.join(process.cwd(), "backups", `snapgram-${stamp}.sqlite`));
const source = path.resolve(databasePath());
if (output === source) throw new Error("Backup destination must differ from SNAPGRAM_DB.");
fs.mkdirSync(path.dirname(output), { recursive: true });
if (fs.existsSync(output)) throw new Error(`Backup already exists: ${output}`);
const db = openDatabase(source);
try {
  db.exec(`VACUUM INTO '${output.replaceAll("'", "''")}'`);
} finally {
  db.close();
}
console.log(`Backup created: ${output}`);
