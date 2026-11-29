// Rebuilds data/snapshot.json from the three IT park job boards. Run: npm run update-jobs (Node.js 22.12 or newer)
// Keeps only openings that are still open and match a course. If any park cannot be read, nothing is saved.
import { readFile, writeFile } from "node:fs/promises";
import { classify, keralaCity } from "../lib/courses.js";
import { parkDescription } from "../lib/parks.js";
import { readable } from "../lib/providers.js";

const FILE = new URL("../data/snapshot.json", import.meta.url);
const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const UNDATED_DAYS = 180; // Cyberpark gives no last date, so older posts are left out
const oldest = new Date(Date.parse(today) - UNDATED_DAYS * 864e5).toISOString().slice(0, 10);

async function get(url) {
  await new Promise((done) => setTimeout(done, 300)); // go easy on the park sites
  const r = await fetch(url, { signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error(`${url} answered HTTP ${r.status}`);
  return r;
}

const text = (html) => readable(html).replace(/\s+/g, " ").trim();
// "Acme Software Pvt Ltd" is saved as "Acme Software"
const shortName = (name) => text(name).replace(/[\s,]*(\(P\)|\bP\b\.?|\bPvt\b\.?|\bPrivate\b)?[\s.]*\b(Ltd|Limited|LLP)\b\.?\s*$/i, "").trim();
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const ymd = (y, m, d) => (m > 0 ? `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}` : "NA");
// Read by hand: letting Date parse these would move them a day back in India's time zone
function parkDate(v) {
  let m = /^(\d{1,2})-(\d{1,2})-(\d{4})$/.exec(v.trim());
  if (m) return ymd(m[3], Number(m[2]), m[1]);
  m = /^(\d{1,2})\s+([a-z]{3})[a-z]*\s+(\d{4})$/i.exec(v.trim());
  return m ? ymd(m[3], MONTHS.indexOf(m[2].toLowerCase()) + 1, m[1]) : "NA";
}

async function infoparkPages(search) {
  const rows = new Map();
  for (let page = 1; page <= 60; page++) {
    const html = await (await get(`https://infopark.in/companies-job?${new URLSearchParams({ search, page })}`)).text();
    const found = [...html.matchAll(/<tr>\s*<td class="head">(.*?)<\/td>\s*<td class="head">(.*?)<\/td>\s*<td class="date">(.*?)<\/td>\s*<td>(.*?)<\/td>[\s\S]*?href="([^"]+)"/g)];
    const before = rows.size;
    for (const [, posted, title, company, closing, url] of found)
      rows.set(url, { title: text(title), company: shortName(company), city: "Kochi", source: "Infopark", posted: parkDate(posted), closing: parkDate(closing), url });
    if (rows.size === before) break; // past the last page
  }
  return [...rows.values()];
}

async function technoparkPages(search) {
  const rows = [];
  for (let page = 1, last = 1; page <= last; page++) {
    const d = await (await get(`https://technopark.in/api/paginated-jobs?${new URLSearchParams({ page, search, type: "" })}`)).json();
    last = d.last_page;
    for (const j of d.data) rows.push({ title: text(j.job_title), company: shortName(j.company?.company || "NA"), city: "Thiruvananthapuram",
      source: "Technopark", posted: j.posted_date || "NA", closing: j.closing_date || "NA", url: `https://technopark.in/job-details/${j.id}` });
  }
  return rows;
}

// These two lists have no descriptions. The park's own "flutter" search says which job pages are worth opening.
async function listed(pages) {
  const all = await pages("");
  const mentions = new Set((await pages("flutter")).map((j) => j.url));
  const rows = [];
  for (const j of all.filter((j) => j.closing === "NA" || j.closing >= today)) {
    let description = "";
    if (mentions.has(j.url)) {
      try { description = await parkDescription(j.url); }
      catch (e) { console.warn(`  could not read ${j.url} (${e.message}); sorted by its title only`); }
    }
    // Infopark also has a Thrissur campus, so a Flutter job's own "Location:" line wins over the park's usual city
    const stated = classify(j.title, description).includes("FLUTTER") && keralaCity(/^location\s*:(.+)$/im.exec(description)?.[1]);
    rows.push({ ...j, city: stated && stated !== "Kerala (other)" ? stated : j.city, description });
  }
  return { read: all.length, rows };
}

async function cyberpark() {
  const all = [];
  for (let page = 1, last = 1; page <= last; page++) {
    const r = await get(`https://cyberparks.in/wp-json/wp/v2/job-listings?per_page=100&page=${page}`);
    last = Number(r.headers.get("x-wp-totalpages")) || 1;
    all.push(...(await r.json()));
  }
  const rows = all.filter((j) => !Number(j.meta?._filled) && j.date.slice(0, 10) >= oldest).map((j) => ({
    title: text(j.title.rendered), company: shortName(j.meta?._company_name || "NA"), city: "Kozhikode",
    source: "Cyberpark", posted: j.date.slice(0, 10), closing: "NA", url: j.link, description: readable(j.content.rendered) }));
  return { read: all.length, rows };
}

const before = JSON.parse(await readFile(FILE, "utf8"));
const known = new Map(before.jobs.map((j) => [j.url, j]));
const jobs = [];

for (const [name, load] of [["Infopark", () => listed(infoparkPages)], ["Technopark", () => listed(technoparkPages)], ["Cyberpark", cyberpark]]) {
  const { read, rows } = await load();
  if (!read) throw new Error(`${name} returned no jobs. Its page may have changed; nothing was saved.`);
  // A job already in the list keeps its courses too: some were chosen from details the title does not show
  const matched = rows.map(({ description, url, ...j }) => ({ ...j, company: known.get(url)?.company || j.company || "NA",
    courses: [...new Set([...(known.get(url)?.courses || []), ...classify(j.title, description)])], url, openings: "NA" })).filter((j) => j.courses.length);
  console.log(`${name}: ${read} listings read, ${matched.length} open and matching a course`);
  jobs.push(...matched);
}

jobs.sort((a, b) => b.posted.localeCompare(a.posted));
await writeFile(FILE, JSON.stringify({ collected: today, jobs }, null, 1) + "\n");
const urls = new Set(jobs.map((j) => j.url));
console.log(`Saved ${jobs.length} jobs (${jobs.filter((j) => !known.has(j.url)).length} new, ${before.jobs.filter((j) => !urls.has(j.url)).length} removed). Flutter: ${jobs.filter((j) => j.courses.includes("FLUTTER")).length}`);
