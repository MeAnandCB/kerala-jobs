// The Google Sheet backup. proxy.js keeps this behind the site password.
import { backUp, forget, settings } from "../../../lib/backup-store";
import { SheetProblem, sheetId } from "../../../lib/google-sheet";
import { configured, problem, readAccount } from "../../../lib/marks-store";

export const dynamic = "force-dynamic";
export const maxDuration = 180; // Google can be slow to apply a large change

const reply = (data, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
// what the page may know: never any part of the key apart from the account's address
const about = ({ sheetId: id = "", title = "", lastAt = "" }) => {
  const { client_email: account = "", project_id: project = "" } = readAccount();
  return { configured: true, account, project, sheetId: id, title, lastAt };
};

function failed(error) {
  if (error instanceof SheetProblem) return reply({ error: error.message, link: error.link }, 502);
  console.error("Backup failed:", error.code ?? "", error.message);
  return reply({ error: problem(error) }, 502);
}

export async function GET() {
  if (!configured()) return reply({ configured: false });
  try { return reply(about(await settings())); } catch (e) { return failed(e); }
}

export async function POST(request) {
  const origin = request.headers.get("origin");
  if (!origin || new URL(origin).host !== request.headers.get("host")) return reply({ error: "Forbidden" }, 403);
  if (!configured()) return reply({ error: "Firebase is not set up" }, 503);
  const { action, link, all } = (await request.json().catch(() => null)) || {};
  try {
    if (action === "stop") { await forget(); return reply(about({})); }
    if (action !== "connect" && action !== "run") return reply({ error: "Unknown request" }, 400);
    const id = action === "connect" ? sheetId(link) : (await settings()).sheetId;
    if (!id) return action === "connect" ? reply({ error: "Paste the link of a Google Sheet" }, 400) : reply(about({}));
    const done = await backUp(id, action === "connect" || all === true); // the link is remembered only once a backup has worked
    if (done.empty) return reply({ error: "There is nothing saved to back up yet" }, 409);
    return reply(about(done));
  } catch (e) { return failed(e); }
}
