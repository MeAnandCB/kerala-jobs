// A company's original logo with the empty margin around it cut off, so it can be read at a small size.
// The picture is not redrawn. If it cannot be prepared, the browser is sent to the original instead.
import sharp from "sharp";
import LOGOS from "../../../data/logos.json";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const name = new URL(request.url).searchParams.get("name") || "";
  // only the saved logo addresses can be read, never an address a visitor makes up
  if (!Object.hasOwn(LOGOS, name)) return new Response("No logo for this company", { status: 404 });
  const url = LOGOS[name];
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error();
    const flat = await sharp(Buffer.from(await r.arrayBuffer())).flatten({ background: "#fff" }).toBuffer();
    const cut = await sharp(flat).trim({ threshold: 15 }).toBuffer().catch(() => flat); // a plain picture has nothing to cut
    const png = await sharp(cut).resize({ width: 480, height: 320, fit: "inside", withoutEnlargement: true }).png().toBuffer();
    return new Response(png, { headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=604800" } });
  } catch {
    return Response.redirect(url, 302);
  }
}
