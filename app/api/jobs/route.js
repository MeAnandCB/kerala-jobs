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
  // `logos` asks only the free sources that send company logos
  const sources = body.logos ? PROVIDERS.filter((p) => p.saved) : PROVIDERS;
  const total = sources.filter((p) => !notRun(p, course)).reduce((n, p) => n + queriesFor(p, course).length, 0);

  // One line of JSON for each finished search, so the page can show jobs while slower searches are still running
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      // if the page has gone, the searches still finish and are saved for next time
      const send = (data) => { try { controller.enqueue(encoder.encode(JSON.stringify(data) + "\n")); } catch {} };
      send({ total });
      await Promise.all(sources.map(async (p) => send({ report: await search(p, course, ctx, (jobs) => send({ jobs })) })));
      send({ end: true });
      try { controller.close(); } catch {}
    },
  });
  // no-transform stops compression, which would hold the lines back
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-store, no-transform" } });
}

function notRun(p, course) {
  if (missing(p).length) return { state: "off", note: "Not set up" };
  if (p.oneCourseOnly && !course) return { state: "skipped", note: "Choose one course (saves quota)" };
  return null;
}

// Runs one source's searches and returns its report. `found` is called after each search, with its jobs.
async function search(p, course, ctx, found) {
  const base = { id: p.id, name: p.name };
  const skip = notRun(p, course);
  if (skip) return { ...base, ...skip };
  const waiting = queriesFor(p, course), urls = new Set(), errors = [];
  let fromCache = true, refused = false;
  // taken in order, one at a time unless the source sets atOnce, to stay polite with rate limits
  const worker = async () => {
    while (waiting.length && !refused) {
      const { key, query, outside, ttl } = waiting.shift();
      const config = createHash("sha1").update(p.needs.map((k) => process.env[k]).join("|")).digest("hex").slice(0, 8);
      let rows = [];
      try {
        const r = await cached(`v${p.saved || 1}-${p.id}-${key}-${config}`, ttl, async () => (await p.run({ query, outside, ...ctx })).filter(Boolean));
        fromCache &&= r.cached;
        rows = r.data.map((j) => ({ ...j, fetched: new Date(r.at).toISOString().slice(0, 10) }));
        rows.forEach((j) => urls.add(j.url));
      } catch (e) {
        errors.push(e.message?.startsWith("HTTP") ? e.message : "Request failed");
        if (/429|401|403/.test(e.message)) refused = true;
      }
      found(rows);
    }
  };
  await Promise.all(Array.from({ length: p.atOnce || 1 }, worker));
  const every = p.outsideTtl ? `${p.ttl}–${p.outsideTtl}h` : `${p.ttl}h`;
  const note = errors.length ? errors[0] : fromCache ? `Saved result (refreshes every ${every})` : "Fetched now";
  return { ...base, state: errors.length ? "error" : "ok", count: urls.size, note };
}
