// Which Google Sheet receives the backup (kept in Firestore, not in the code) and the work of writing it.
import { JWT } from "google-auth-library";
import { backupTabs } from "./backup";
import { writeSheet } from "./google-sheet";
import { database, listMarks, readAccount } from "./marks-store";
import { listRows } from "./sheets-store";

const record = () => database().collection("settings").doc("backup");

export async function settings() { return (await record().get()).data() || {}; }
export const forget = () => record().delete();

// Copies what changed (or everything, with `all`) into the sheet and remembers when
export async function backUp(id, all = false) {
  const account = readAccount();
  const start = Date.now();
  const [rows, marks, before] = await Promise.all([listRows(), listMarks(), settings()]);
  console.log(`backup: reading Firebase ${Date.now() - start}ms`);
  // an empty database never empties a backup
  if (!rows.length && !marks.some((m) => m.saved || m.verified)) return { empty: true };
  const client = new JWT({ email: account.client_email, key: account.private_key, scopes: ["https://www.googleapis.com/auth/spreadsheets"] });
  const { token } = await client.getAccessToken();
  const saved = before.sheetId === id ? before.digests : {};
  const { title, digests } = await writeSheet(id, backupTabs(rows, marks), { account, token, saved, all });
  const done = { sheetId: id, title, digests, lastAt: new Date().toISOString() };
  await record().set(done);
  return done;
}
