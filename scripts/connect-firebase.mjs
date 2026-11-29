// Saves a downloaded Firebase key into .env.local without showing it, then checks that the database answers.
// Use: npm run connect-firebase -- "/path/to/the-downloaded-key.json"
import { chmodSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const NAME = "FIREBASE_SERVICE_ACCOUNT";
const stop = (message) => { console.error(message); process.exit(1); };
const file = process.argv[2] || stop('Add the path of the key file: npm run connect-firebase -- "/path/to/key.json"');

let key;
try { key = JSON.parse(readFileSync(file, "utf8")); } catch { stop("Could not read that file as a key. Download it again from the Firebase console."); }
if (key.type !== "service_account" || !key.project_id || !key.client_email || !key.private_key) {
  stop("That is not a service account key. In the Firebase console use Project settings, Service accounts, Generate new private key.");
}

const value = Buffer.from(JSON.stringify(key)).toString("base64");
const envFile = fileURLToPath(new URL("../.env.local", import.meta.url));
const lines = (existsSync(envFile) ? readFileSync(envFile, "utf8") : "").split("\n").filter((l) => !l.startsWith(NAME + "="));
while (lines.at(-1) === "") lines.pop();
writeFileSync(envFile, [...lines, `${NAME}=${value}`, ""].join("\n"), { mode: 0o600 });
chmodSync(envFile, 0o600);
console.log(`Saved the key for project "${key.project_id}" in .env.local.`);

process.env[NAME] = value;
const { listMarks, problem } = await import("../lib/marks-store.js");
try {
  const records = await listMarks();
  console.log(`Connected. The database has ${records.length} saved jobs. Rebuild and restart the app to use it.`);
} catch (e) { stop(`The key is saved, but the database did not answer: ${problem(e)}.`); }
