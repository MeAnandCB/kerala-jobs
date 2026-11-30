// Which Google Sheet receives the backup (kept in Firestore, not in the code) and the work of writing it.
import { JWT } from "google-auth-library";
import { backupTabs } from "./backup";
import { writeSheet } from "./google-sheet";
import { database, listMarks, readAccount } from "./marks-store";
import { listRows } from "./sheets-store";

const record = () => database().collection("settings").doc("backup");

export async function settings() { return (await record().get()).data() || {}; }
export const forget = () => record().delete();

// Copies everything into the sheet and remembers when
export async function backUp(id) {
  const account = readAccount();
  const start = Date.now();
  const [rows, marks] = await Promise.all([listRows(), listMarks()]);
  console.log(`backup: reading Firebase ${Date.now() - start}ms`);
  // an empty database never empties a backup
  if (!rows.length && !marks.some((m) => m.saved || m.verified)) return { empty: true };
  const client = new JWT({ email: account.client_email, key: account.private_key, scopes: ["https://www.googleapis.com/auth/spreadsheets"] });
  const signing = Date.now();
  const { token } = await client.getAccessToken();
  console.log(`backup: signing in ${Date.now() - signing}ms`);
  const title = await writeSheet(id, backupTabs(rows, marks), { account, token });
  const done = { sheetId: id, title, lastAt: new Date().toISOString() };
  await record().set(done);
  return done;
}
