// The shortlist and verified marks. proxy.js keeps this behind the site password.
import { cleanChange } from "../../../lib/marks";
import { configured, listMarks, problem, saveMarks } from "../../../lib/marks-store";

export const dynamic = "force-dynamic";

function failed(action, error) {
  console.error(`Firebase ${action} failed:`, error.code ?? "", error.message);
  return Response.json({ error: problem(error) }, { status: 502 });
}

export async function GET() {
  if (!configured()) return Response.json({ configured: false });
  try { return Response.json({ configured: true, records: await listMarks() }, { headers: { "Cache-Control": "no-store" } }); }
  catch (e) { return failed("read", e); }
}

export async function POST(request) {
  // only this app's own page may change the marks
  const origin = request.headers.get("origin");
  if (!origin || new URL(origin).host !== request.headers.get("host")) return Response.json({ error: "Forbidden" }, { status: 403 });
  if (!configured()) return Response.json({ error: "Firebase is not set up" }, { status: 503 });
  const body = await request.json().catch(() => null);
  if (!Array.isArray(body?.changes) || body.changes.length > 100) return Response.json({ error: "Send up to 100 changes" }, { status: 400 });
  // one entry per job: Firestore cannot write the same record twice in one go
  const changes = [...new Map(body.changes.map(cleanChange).filter(Boolean).map((c) => [c.url, c])).values()];
  try { await saveMarks(changes); return Response.json({ ok: true }); }
  catch (e) { return failed("save", e); }
}
