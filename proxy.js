// Password protection. Required when hosted; optional on your own computer.
export function proxy(request) {
  const password = process.env.APP_PASSWORD;
  if (!password) {
    if (!process.env.VERCEL) return;
    return new Response("Set APP_PASSWORD in the Vercel project settings, then redeploy.", { status: 503 });
  }
  const [scheme, value] = (request.headers.get("authorization") || "").split(" ");
  if (scheme === "Basic" && value) {
    try {
      const text = new TextDecoder().decode(Uint8Array.from(atob(value), (c) => c.charCodeAt(0)));
      if (text.slice(text.indexOf(":") + 1) === password) return; // any user name
    } catch {}
  }
  return new Response("Password required", { status: 401, headers: { "WWW-Authenticate": 'Basic realm="Placement Hub", charset="UTF-8"' } });
}
