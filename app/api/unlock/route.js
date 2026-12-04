// Checks the side menu password. It is set as KPH_MENU_PASSWORD in .env.local and is never sent to the browser.
import { createHash, timingSafeEqual } from "node:crypto";

export const dynamic = "force-dynamic";

const hash = (text) => createHash("sha256").update(text).digest();

export async function POST(request) {
  const expected = process.env.KPH_MENU_PASSWORD;
  if (!expected) return Response.json({ error: "No password is set yet. Add KPH_MENU_PASSWORD to .env.local." }, { status: 503 });
  const { password } = await request.json().catch(() => ({}));
  if (typeof password === "string" && timingSafeEqual(hash(password), hash(expected))) return Response.json({ ok: true });
  await new Promise((done) => setTimeout(done, 1000)); // slows down guessing
  return Response.json({ error: "Wrong password" }, { status: 401 });
}
