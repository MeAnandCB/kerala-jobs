// Password protection. Required when hosted; optional on your own computer.
// The password is asked once on our own page, then a signed cookie keeps that browser signed in.
import { createHmac, timingSafeEqual } from "node:crypto";

const COOKIE = "kph_signin";
const YEAR = 365 * 24 * 3600;

// Signed with the password itself, so changing APP_PASSWORD signs every browser out
const sign = (password, value) => createHmac("sha256", password).update(value).digest("base64url");
// Compares without revealing, through timing, how much of a guess was right
const same = (a, b) => timingSafeEqual(...[a, b].map((v) => createHmac("sha256", COOKIE).update(v).digest()));

export async function proxy(request) {
  const password = process.env.APP_PASSWORD;
  if (!password) {
    if (!process.env.VERCEL) return;
    return new Response("Set APP_PASSWORD in the Vercel project settings, then redeploy.", { status: 503 });
  }
  const { pathname } = request.nextUrl;
  const home = new URL("/", request.url).href;

  const [until, signature = ""] = (request.cookies.get(COOKIE)?.value || "").split(".");
  if (Number(until) > Date.now() && same(signature, sign(password, until))) {
    return pathname === "/signin" ? Response.redirect(home, 303) : undefined;
  }

  if (pathname === "/signin" && request.method === "POST") {
    const form = await request.formData().catch(() => null);
    if (!same(String(form?.get("password") ?? ""), password)) return signInPage("Wrong password. Try again.");
    const expires = String(Date.now() + YEAR * 1000);
    const cookie = `${COOKIE}=${expires}.${sign(password, expires)}; Path=/; Max-Age=${YEAR}; HttpOnly; SameSite=Lax${process.env.VERCEL ? "; Secure" : ""}`;
    return new Response(null, { status: 303, headers: { Location: home, "Set-Cookie": cookie } });
  }
  if (pathname.startsWith("/api/")) return Response.json({ error: "Sign in required" }, { status: 401 });
  return signInPage();
}

// The script keeps a shared job link (#job=…) through signing in
function signInPage(error = "") {
  return new Response(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sign in · Kerala Placement Hub</title>
<style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:16px;background:#e2e2e2;font:14px/1.45 Inter,ui-sans-serif,-apple-system,"Segoe UI",sans-serif;color:#0e0e10}
form{display:grid;gap:14px;width:min(360px,100%);background:#fff;border-radius:18px;border-bottom:4px solid #12b2e6;padding:28px;box-shadow:0 18px 50px rgba(0,0,0,.08)}h1{margin:0;font-size:19px;letter-spacing:-.01em}label{display:grid;gap:6px;font-size:12px;font-weight:600}
input,button{font:inherit;font-size:16px;padding:11px 13px;border-radius:9px;border:1px solid #d4d4da}button{background:#050505;border-color:#050505;color:#fff;font-size:14px;font-weight:700;cursor:pointer}:focus-visible{outline:2px solid #050505;outline-offset:2px}p{margin:0;color:#cf2440}</style></head>
<body><form method="post" action="/signin"><h1>Kerala Placement Hub</h1>${error ? `<p role="alert">${error}</p>` : ""}
<label>Password<input name="password" type="password" autocomplete="current-password" required autofocus></label><button>Sign in</button></form>
<script>document.forms[0].action = "/signin" + location.hash</script></body></html>`,
    { status: 401, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}
