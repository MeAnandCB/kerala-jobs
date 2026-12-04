import { COURSES, classify, cityOf } from "./courses.js";

const env = (k) => (process.env[k] || "").trim();
const list = (k) => env(k).split(",").map((s) => s.trim()).filter(Boolean);
const strip = (s) => String(s || "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
export function isoDate(v) {
  if (v === undefined || v === null || v === "") return "NA";
  const d = new Date(typeof v === "number" && v < 1e12 ? v * 1000 : v);
  return Number.isNaN(d.getTime()) ? "NA" : d.toISOString().slice(0, 10);
}

async function getJson(url, init = {}, seconds = 20) {
  const r = await fetch(url, { ...init, cache: "no-store", signal: AbortSignal.timeout(seconds * 1000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`); // never include the URL: it can contain a key
  return r.json();
}

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", bull: "•", hellip: "…" };
const decode = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
  if (e[0] !== "#") return ENTITIES[e.toLowerCase()] ?? m;
  const n = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : Number(e.slice(1));
  return n <= 0x10ffff ? String.fromCodePoint(n) : m;
});

// Descriptions arrive as plain text, HTML or escaped HTML. Returns the whole text, never shortened.
export function readable(value) {
  let s = String(value || "").replace(/\r\n?/g, "\n");
  if (/&lt;\/?[a-z]/i.test(s) && !/<[a-z]/i.test(s)) s = decode(s); // Greenhouse sends escaped HTML
  if (!/<\/?(p|br|div|ul|ol|li|h[1-6]|span|strong|b|em|i|a|table)\b[^>]*>/i.test(s)) return decode(s).trim(); // plain text stays as sent
  s = s.replace(/<!--[\s\S]*?-->/g, "").replace(/<(script|style|button)\b[\s\S]*?<\/\1>/gi, "")
    .replace(/\s+/g, " ") // in HTML a line break in the source is only a space
    .replace(/(<li\b[^>]*>)\s*<p\b[^>]*>/gi, "$1").replace(/<\/p>\s*(?=<\/li>)/gi, "")
    .replace(/<ol\b[^>]*>(.*?)<\/ol>/gi, (_, items) => { let n = 0; return items.replace(/<li\b[^>]*>/gi, () => `\n${++n}. `) + "\n\n"; })
    .replace(/<li\b[^>]*>/gi, "\n• ").replace(/<br\b[^>]*>/gi, "\n").replace(/<h[1-6]\b[^>]*>/gi, "\n\n")
    .replace(/<\/(p|ul|table)>/gi, "\n\n").replace(/<\/?(div|section|article|tr|h[1-6])\b[^>]*>/gi, "\n").replace(/<\/t[dh]>/gi, " ")
    .replace(/<\/?[a-z][^>]*>/gi, "");
  return decode(s).replace(/[^\S\n]+/g, " ").replace(/ ?\n ?/g, "\n")
    .replace(/^(•|\d{1,2}\.)\n+/gm, "$1 ") // some sites wrap list text in extra blocks: keep it beside its bullet
    .replace(/^(• .*)\n{2,}(?=• )/gm, "$1\n")
    .replace(/\n{3,}/g, "\n\n").trim();
}

// Returns a job only if it has a web link and matches a course. `city` null means outside India.
function job(source, { title, company, city, posted, closing, url, description, logo }) {
  title = strip(title);
  const text = readable(description);
  const courses = classify(title, text);
  if (!city || !courses.length || !/^https?:\/\//i.test(url || "")) return null;
  return { title, company: strip(company) || "NA", city, source, posted: isoDate(posted),
    closing: isoDate(closing), courses, url, openings: "NA", description: text,
    ...(/^https:\/\//i.test(logo || "") && { logo }) }; // the company's logo, when the source sends one
}

const INDIA = "All India";
// Sources that can search by place are asked about Kerala, and separately about all of India for everywhere else
const placeOf = (outside) => (outside ? "India" : "Kerala");

export const PROVIDERS = [
  {
    id: "adzuna", name: "Adzuna", area: INDIA, site: "https://www.adzuna.in", needs: ["ADZUNA_APP_ID", "ADZUNA_APP_KEY"], ttl: 6, perCourse: true,
    async run({ query, outside }) {
      const p = new URLSearchParams({ app_id: env("ADZUNA_APP_ID"), app_key: env("ADZUNA_APP_KEY"), what: query, ...(!outside && { where: "Kerala" }), results_per_page: "50", max_days_old: "30", sort_by: "date" });
      const d = await getJson(`https://api.adzuna.com/v1/api/jobs/in/search/1?${p}`);
      return (d.results || []).map((j) => job("Adzuna", { title: j.title, company: j.company?.display_name,
        city: cityOf([j.location?.display_name, ...(j.location?.area || [])].join(" "), j.location?.area?.length > 1 ? j.location.area.at(-1) : j.location?.display_name, true), posted: j.created, url: j.redirect_url, description: j.description }));
    },
  },
  {
    id: "jooble", name: "Jooble", area: INDIA, site: "https://in.jooble.org", needs: ["JOOBLE_API_KEY"], ttl: 6, perCourse: true,
    async run({ query, outside }) {
      const d = await getJson(`https://jooble.org/api/${encodeURIComponent(env("JOOBLE_API_KEY"))}`, { method: "POST",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ keywords: query, location: placeOf(outside) }) });
      // Jooble gives a last-updated time, not the original posting date
      return (d.jobs || []).map((j) => job("Jooble", { title: j.title, company: j.company, city: cityOf(j.location, j.location, true), posted: j.updated, url: j.link, description: j.snippet }));
    },
  },
  {
    // These times keep all 10 courses within 200 requests a month: at most 11 Kerala and 8 outside refreshes x 10 = 190
    id: "jsearch", name: "JSearch (Google for Jobs)", area: INDIA, site: "https://www.openwebninja.com/api/jsearch", needs: ["JSEARCH_API_KEY"], ttl: 72, outsideTtl: 96, perCourse: true,
    atOnce: 3, // its searches are slow, India-wide ones most of all
    async run({ query, outside }) {
      const p = new URLSearchParams({ query: `${query} jobs in ${placeOf(outside)}`, country: "in", date_posted: "month" });
      // given longer than the others, because a search that is given up on has still used one of the month's requests
      const d = await getJson(`https://api.openwebninja.com/jsearch/search-v2?${p}`, { headers: { "x-api-key": env("JSEARCH_API_KEY") } }, 40);
      const rows = Array.isArray(d.data) ? d.data : d.data?.jobs || [];
      return rows.map((j) => job("JSearch", { title: j.job_title, company: j.employer_name,
        logo: j.employer_logo, city: cityOf([j.job_city, j.job_state, j.job_location].join(" "), j.job_city || j.job_state || j.job_location, !j.job_country || j.job_country === "IN"), posted: j.job_posted_at_datetime_utc,
        closing: j.job_offer_expiration_datetime_utc, url: j.job_apply_link, description: j.job_description }));
    },
  },
  {
    id: "careerjet", name: "Careerjet", area: INDIA, site: "https://www.careerjet.co.in", needs: ["CAREERJET_API_KEY", "CAREERJET_USER_IP"], ttl: 6, perCourse: true, oneCourseOnly: true,
    async run({ query, outside, userAgent, referer }) {
      const p = new URLSearchParams({ locale_code: "en_IN", keywords: query, location: placeOf(outside), sort: "date", page_size: "50", user_ip: env("CAREERJET_USER_IP"), user_agent: userAgent });
      const d = await getJson(`https://search.api.careerjet.net/v4/query?${p}`, { headers: {
        Authorization: "Basic " + Buffer.from(env("CAREERJET_API_KEY") + ":").toString("base64"), Referer: referer } });
      return (d.jobs || []).map((j) => job("Careerjet", { title: j.title, company: j.company, city: cityOf(j.locations, j.locations, true), posted: j.date, url: j.url }));
    },
  },
  {
    id: "greenhouse", name: "Greenhouse boards", area: INDIA, site: "https://www.greenhouse.com", needs: ["GREENHOUSE_BOARDS"], ttl: 6,
    async run() {
      const all = await Promise.all(list("GREENHOUSE_BOARDS").map(async (b) => {
        const d = await getJson(`https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(b)}/jobs?content=true`);
        return (d.jobs || []).map((j) => job("Greenhouse", { title: j.title, company: b, city: cityOf(j.location?.name, j.location?.name), posted: j.first_published, url: j.absolute_url, description: j.content }));
      }));
      return all.flat();
    },
  },
  {
    id: "lever", name: "Lever boards", area: INDIA, site: "https://www.lever.co", needs: ["LEVER_SITES"], ttl: 6,
    async run() {
      const all = await Promise.all(list("LEVER_SITES").map(async (s) => {
        const d = await getJson(`https://api.lever.co/v0/postings/${encodeURIComponent(s)}?mode=json`);
        return (d || []).map((j) => job("Lever", { title: j.text, company: s, city: cityOf(j.categories?.location, j.categories?.location, j.country === "IN"), posted: j.createdAt, url: j.hostedUrl,
          description: [j.description, ...(j.lists || []).map((l) => `<h3>${l.text}</h3><ul>${l.content}</ul>`), j.additional].filter(Boolean).join("<br><br>") }));
      }));
      return all.flat();
    },
  },
  {
    id: "himalayas", name: "Himalayas", area: "Remote", site: "https://himalayas.app", needs: [], ttl: 6, perCourse: true, saved: 2,
    async run({ query }) {
      const d = await getJson(`https://himalayas.app/jobs/api/search?${new URLSearchParams({ q: query, country: "IN", sort: "recent" })}`);
      return (d.jobs || []).map((j) => job("Himalayas", { title: j.title, company: j.companyName, city: "Remote", posted: j.pubDate, closing: j.expiryDate, url: j.applicationLink, description: j.description || j.excerpt, logo: j.companyLogo }));
    },
  },
  {
    id: "jobicy", name: "Jobicy", area: "Remote", site: "https://jobicy.com", needs: [], ttl: 6, saved: 2,
    async run() {
      const d = await getJson("https://jobicy.com/api/v2/remote-jobs?count=200");
      return (d.jobs || []).map((j) => job("Jobicy", { title: j.jobTitle, company: j.companyName,
        city: /india|apac|\basia\b|anywhere|worldwide/i.test(j.jobGeo || "") ? "Remote" : null, posted: j.pubDate, url: j.url, description: j.jobDescription || j.jobExcerpt, logo: j.companyLogo }));
    },
  },
  {
    id: "remotive", name: "Remotive", area: "Remote", site: "https://remotive.com", needs: [], ttl: 12, saved: 2,
    async run() {
      const d = await getJson("https://remotive.com/api/remote-jobs");
      return (d.jobs || []).map((j) => job("Remotive", { title: j.title, company: j.company_name,
        city: /india|apac|\basia\b|anywhere|worldwide/i.test(j.candidate_required_location || "") ? "Remote" : null, posted: j.publication_date, url: j.url, description: j.description, logo: j.company_logo || j.company_logo_url }));
    },
  },
];

export const missing = (p) => p.needs.filter((k) => !env(k));
export const status = () => PROVIDERS.map((p) => ({ id: p.id, name: p.name, area: p.area, site: p.site, ready: !missing(p).length, missing: missing(p), keyless: !p.needs.length }));
// Every Kerala search comes first, so a request limit reached midway costs only the outside ones
export function queriesFor(p, course) {
  // saved results hold only the jobs kept at that time: when the courses or places kept change, the key must change too
  if (!p.perCourse) return [{ key: `all${Object.keys(COURSES).length}-india`, query: "", ttl: p.ttl }];
  const courses = course ? [course] : Object.keys(COURSES);
  const first = courses.map((c) => ({ key: c, query: COURSES[c].query, ttl: p.ttl }));
  if (p.area !== INDIA) return first;
  return [...first, ...courses.map((c) => ({ key: `${c}-allindia`, query: COURSES[c].query, outside: true, ttl: p.outsideTtl || p.ttl }))];
}
