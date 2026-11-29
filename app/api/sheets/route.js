// The lines of "My Sheets". proxy.js keeps this behind the site password.
import { cleanSheetChange, joinChange } from "../../../lib/sheets";
import { configured, problem } from "../../../lib/marks-store";
import { listRows, saveRows } from "../../../lib/sheets-store";

export const dynamic = "force-dynamic";
const MOST = 200; // changes in one request

function failed(action, error) {
  console.error(`Firebase ${action} failed:`, error.code ?? "", error.message);
  return Response.json({ error: problem(error) }, { status: 502 });
}

export async function GET() {
  if (!configured()) return Response.json({ configured: false });
  try { return Response.json({ configured: true, rows: await listRows() }, { headers: { "Cache-Control": "no-store" } }); }
  catch (e) { return failed("read", e); }
}

export async function POST(request) {
  // only this app's own page may change the sheets
  const origin = request.headers.get("origin");
  if (!origin || new URL(origin).host !== request.headers.get("host")) return Response.json({ error: "Forbidden" }, { status: 403 });
  if (!configured()) return Response.json({ error: "Firebase is not set up" }, { status: 503 });
  const body = await request.json().catch(() => null);
  if (!Array.isArray(body?.changes) || body.changes.length > MOST) return Response.json({ error: `Send up to ${MOST} changes` }, { status: 400 });
  const cleaned = body.changes.map(cleanSheetChange);
  if (cleaned.includes(null)) return Response.json({ error: "A line could not be saved" }, { status: 400 });
  // one entry per line: Firestore cannot write the same record twice in one go
  const changes = new Map();
  for (const c of cleaned) changes.set(c.id, joinChange(changes.get(c.id), c));
  try { await saveRows([...changes.values()]); return Response.json({ ok: true }); }
  catch (e) { return failed("save", e); }
}
