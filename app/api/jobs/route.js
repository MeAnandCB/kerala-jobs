import { createHash } from "node:crypto";
import { COURSES } from "../../../lib/courses";
import { PROVIDERS, missing, queriesFor, status } from "../../../lib/providers";
import { cached } from "../../../lib/cache";

export const dynamic = "force-dynamic";
export const GET = () => Response.json({ providers: status() });

export async function POST(request) {
  // only this app's own page may spend API quota
  const origin = request.headers.get("origin");
  if (!origin || new URL(origin).host !== request.headers.get("host")) return Response.json({ error: "Forbidden" }, { status: 403 });
  const body = await request.json().catch(() => ({}));
  const course = Object.hasOwn(COURSES, body.course) ? body.course : "";
  const ctx = { userAgent: request.headers.get("user-agent") || "", referer: origin + "/" };
  const jobs = [];

  const reports = await Promise.all(PROVIDERS.map(async (p) => {
    const base = { id: p.id, name: p.name };
    if (missing(p).length) return { ...base, state: "off", note: "Not set up" };
    if (p.oneCourseOnly && !course) return { ...base, state: "skipped", note: "Choose one course (saves quota)" };
    let fromCache = true; const found = new Set(), errors = [];
    // one at a time, to stay polite with rate limits
    for (const { key, query } of queriesFor(p, course)) {
      const config = createHash("sha1").update(p.needs.map((k) => process.env[k]).join("|")).digest("hex").slice(0, 8);
      // a single saved list holds only jobs that matched the courses of that time, so a new course must fetch it again
      const saved = p.perCourse ? key : `${key}${Object.keys(COURSES).length}`;
      try {
        const r = await cached(`v1-${p.id}-${saved}-${config}`, p.ttl, async () => (await p.run({ query, ...ctx })).filter(Boolean));
        fromCache &&= r.cached;
        const rows = r.data.map((j) => ({ ...j, fetched: new Date(r.at).toISOString().slice(0, 10) }));
        rows.forEach((j) => found.add(j.url)); jobs.push(...rows);
      } catch (e) {
        errors.push(e.message?.startsWith("HTTP") ? e.message : "Request failed");
        if (/429|401|403/.test(e.message)) break;
      }
    }
    const note = errors.length ? errors[0] : fromCache ? `Saved result (refreshes every ${p.ttl}h)` : "Fetched now";
    return { ...base, state: errors.length ? "error" : "ok", count: found.size, note };
  }));

  const unique = [...new Map(jobs.map((j) => [j.url, j])).values()];
  return Response.json({ jobs: unique, reports });
}
