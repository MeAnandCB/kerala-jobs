// The saved IT park list has no descriptions, so the full text is read from a job's own page when it is opened.
import { readable } from "./providers.js";

// Inside of the first div with this class, counting nested divs to find where it ends
function inner(html, name) {
  const open = new RegExp(`<div\\b[^>]*\\bclass="(?:[^"]*\\s)?${name}(?:\\s[^"]*)?"[^>]*>`, "i").exec(html);
  if (!open) return "";
  const start = open.index + open[0].length;
  const tags = /<(\/?)div\b[^>]*>/gi;
  tags.lastIndex = start;
  for (let depth = 1, m; (m = tags.exec(html)); ) {
    depth += m[1] ? -1 : 1;
    if (!depth) return html.slice(start, m.index);
  }
  return "";
}

// Where each park keeps the description. If a site changes its design, update its line here.
const SITES = {
  "infopark.in": (html) => inner(html, "deatil-box").replace(/<h4\b[\s\S]*?<\/h4>/i, ""), // class name is spelled this way on the site; h4 repeats the title
  // Employers' pasted text can contain its own <section> tags, so find each heading and count divs from there
  "technopark.in": (html) => ["Brief Description", "Preferred Skills"].map((name) => {
    const at = html.search(new RegExp(`<h2\\b[^>]*>${name}</h2>`, "i"));
    const body = at < 0 ? "" : inner(html.slice(at), "tp-body");
    return body && `<h3>${name}</h3>${body}`;
  }).join(""),
  "cyberparks.in": (html) => inner(html, "job_description"),
};

const site = (url) => SITES[new URL(url).hostname.replace(/^www\./, "")];

export async function parkDescription(url) {
  const r = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(20000) });
  if (r.status === 404 || r.status === 410) throw new Error("gone");
  const read = r.ok && site(r.url || url); // checked again after any redirect
  const text = read ? readable(read(await r.text())) : "";
  if (!text) throw new Error("No description found"); // failures are not saved, so the next visit tries again
  return text;
}
