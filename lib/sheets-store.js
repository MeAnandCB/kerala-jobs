// Saves "My Sheets" in the Firestore collection "sheets", one record per line. Runs only on the server.
import { FieldValue } from "firebase-admin/firestore";
import { database } from "./marks-store";

export async function listRows() {
  const result = await database().collection("sheets").get();
  return result.docs.map((doc) => { const { updatedAt, ...row } = doc.data(); return { ...row, id: doc.id }; });
}

export async function saveRows(changes) {
  if (!changes.length) return;
  const db = database(), batch = db.batch();
  for (const { id, remove, ...line } of changes) {
    const ref = db.collection("sheets").doc(id);
    if (remove) batch.delete(ref);
    else batch.set(ref, { ...line, updatedAt: FieldValue.serverTimestamp() }, { merge: true }); // only the edited cells are replaced
  }
  await batch.commit();
}
