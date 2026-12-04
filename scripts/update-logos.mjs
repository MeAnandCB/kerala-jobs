// Rebuilds data/logos.json: each company's own logo, as published with its listing on the IT park job board.
// Only addresses are saved; the pictures load from the park sites. Run: node scripts/update-logos.mjs
import { readFile, writeFile } from "node:fs/promises";

const { jobs } = JSON.parse(await readFile(new URL("../data/snapshot.json", import.meta.url), "utf8"));
const FILE = new URL("../data/logos.json", import.meta.url);

async function get(url) {
  await new Promise((done) => setTimeout(done, 300)); // go easy on the park sites
  return fetch(url, { signal: AbortSignal.timeout(30000) });
}
const from = (source) => jobs.filter((j) => j.source === source);
const found = {};
const keep = (company, url) => { if (company !== "NA" && url && !found[company]) found[company] = url; };

async function technopark() {
  const wanted = new Map(from("Technopark").map((j) => [j.url, j.company]));
  // a saved job that has since left the list still gets its logo from the same company's other listings
  const key = (name) => name.toLowerCase().replace(/[^a-z0-9]/g, "");
  const companies = new Set(wanted.values());
  const byName = new Map();
  for (let page = 1, last = 1; page <= last; page++) {
    const d = await (await get(`https://technopark.in/api/paginated-jobs?page=${page}&search=&type=`)).json();
    last = d.last_page;
    for (const j of d.data) {
      const company = wanted.get(`https://technopark.in/job-details/${j.id}`);
      if (!j.company?.logo) continue;
      const logo = new URL(j.company.logo, "https://technopark.in").href;
      if (company) keep(company, logo);
      byName.set(key(j.company.company || ""), logo);
    }
  }
  for (const company of companies) for (const [name, logo] of byName) if (name.startsWith(key(company))) keep(company, logo);
}

async function infopark() {
  for (const j of from("Infopark")) {
    if (found[j.company]) continue;
    const r = await get(j.url);
    if (r.ok) keep(j.company, /<img[^>]+src="([^"]*\/upload_images\/company_logos\/[^"]+\.\w+)"/i.exec(await r.text())?.[1]);
  }
}

async function cyberpark() {
  const wanted = new Map(from("Cyberpark").map((j) => [j.url, j.company]));
  for (let page = 1, last = 1; page <= last; page++) {
    const r = await get(`https://cyberparks.in/wp-json/wp/v2/job-listings?per_page=100&page=${page}&_embed=wp:featuredmedia`);
    last = Number(r.headers.get("x-wp-totalpages")) || 1;
    for (const j of await r.json()) if (wanted.has(j.link)) keep(wanted.get(j.link), j._embedded?.["wp:featuredmedia"]?.[0]?.source_url);
  }
}

for (const load of [technopark, infopark, cyberpark]) {
  try { await load(); }
  catch (e) { console.warn(`${load.name}: ${e.message}`); }
}

// keep only addresses that really answer with a picture
const logos = {};
for (const company of Object.keys(found).sort()) {
  const url = new URL(found[company]).href;
  try {
    const r = await get(url);
    if (r.ok && r.headers.get("content-type")?.startsWith("image/")) logos[company] = url;
  } catch {}
}
if (!Object.keys(logos).length) throw new Error("No logos found; nothing was saved.");
await writeFile(FILE, JSON.stringify(logos, null, 1) + "\n");

const companies = new Set(jobs.map((j) => j.company));
console.log(`Saved ${Object.keys(logos).length} logos for ${companies.size} companies. Without one: ${[...companies].filter((c) => !logos[c]).join("; ")}`);
