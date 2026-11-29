// Saves the shortlist and verified marks in Cloud Firestore. Runs only on the server, so the key never reaches
// the browser and the database can stay closed to everyone else.
import { createHash } from "node:crypto";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore } from "firebase-admin/firestore";

const setting = () => process.env.FIREBASE_SERVICE_ACCOUNT?.trim();
export const configured = () => !!setting();

// The setting is the key file's contents, either as it is or in base64 (one line, easier to paste)
export function readAccount() {
  try {
    const value = setting();
    return JSON.parse(value.startsWith("{") ? value : Buffer.from(value, "base64").toString("utf8"));
  } catch { throw new Error("bad-key"); }
}
function readKey() {
  try { return cert(readAccount()); } catch { throw new Error("bad-key"); }
}

export function database() {
  const app = getApps()[0] || initializeApp({ credential: readKey() });
  return getFirestore(app);
}

// One record per job. The link cannot be a record name because it contains slashes.
const recordName = (url) => createHash("sha256").update(url).digest("hex");

export async function listMarks() {
  const result = await database().collection("marks").get();
  return result.docs.map((doc) => { const { updatedAt, ...record } = doc.data(); return record; });
}

// Records are kept after a job is unmarked, so that other devices learn it was removed
export async function saveMarks(changes) {
  if (!changes.length) return;
  const db = database();
  const refs = changes.map((c) => db.collection("marks").doc(recordName(c.url)));
  const existing = await db.getAll(...refs);
  const batch = db.batch();
  changes.forEach(({ url, patch, job }, i) => {
    const isNew = !existing[i].exists;
    if (isNew && !patch.saved && !patch.verified) return; // nothing worth recording
    batch.set(refs[i], {
      ...(isNew && { saved: false, verified: "", openings: null }),
      ...patch, url, ...(job && { job }), updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });
  });
  await batch.commit();
}

// Turns Firebase's error codes into something the person setting it up can act on
export function problem(error) {
  if (error.message === "bad-key") return "FIREBASE_SERVICE_ACCOUNT is not a valid key";
  if (error.code === 5) return "No Firestore database found. Create one in the Firebase console";
  if (error.code === 7) return "Firebase refused access. Check that the Firestore database has been created";
  if (error.code === 8) return "Firebase free limit reached for today";
  if (error.code === 16) return "Firebase did not accept the key. Generate a new one";
  return "Could not reach Firebase";
}
