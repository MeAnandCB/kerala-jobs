import { createHash } from "node:crypto";
import snapshot from "../../../data/snapshot.json";
import { cached } from "../../../lib/cache";
import { parkDescription } from "../../../lib/parks";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const url = new URL(request.url).searchParams.get("url");
  // only pages in the saved IT park list can be read, never an address a visitor makes up
  if (!snapshot.jobs.some((j) => j.url === url)) return Response.json({ error: "Not in the IT park list" }, { status: 404 });
  try {
    const r = await cached(`park-${createHash("sha1").update(url).digest("hex")}`, 24, () => parkDescription(url));
    return Response.json({ description: r.data });
  } catch (e) {
    if (e.message === "gone") return Response.json({ error: "The job page was removed" }, { status: 410 });
    return Response.json({ error: "Could not read the job page" }, { status: 502 });
  }
}
