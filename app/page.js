"use client";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import snapshot from "../data/snapshot.json";
import { COURSES, level, regionOf } from "../lib/courses";
import { postFields } from "../lib/post";
import { VERSION, VERSIONS } from "../lib/versions";
import PostPicker from "./PostPicker";
import Icon from "./Icon";
import HomeFeed from "./HomeFeed";
import MenuLock from "./MenuLock";
import JobsView, { JOBS_START } from "./JobsView";
import { useCloudMarks } from "./useCloudMarks";
import MySheets from "./sheets/MySheets";
import { useSheets } from "./sheets/useSheets";
import { useBackup } from "./useBackup";
import { saveCsv } from "../lib/csv";
import { connectionChanges, monthTitle } from "../lib/sheets";
import { Avatar, Chip, Drawer, RailButton, STATUS, Status, Timeline, day, isNew, nice, soon, statusOf, useEscape, useStored, companyKey } from "./parts";

const norm = (j) => [j.title, j.company, j.city].join("|").toLowerCase().replace(/[^a-z0-9|]/g, "");
const fullDate = (v) => v === "NA" ? "NA" : new Date(v + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const jobHash = (url) => "#job=" + encodeURIComponent(url);
const host = (url) => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return "the job site"; } };
const parkUrls = new Set(snapshot.jobs.map((j) => j.url));
// Browsers allow a site about 5 MB. The newest jobs keep their full text, leaving room for the shortlist.
const fit = (jobs, room = 3_000_000) => jobs.map((j) => (!j.description || (room -= j.description.length) >= 0 ? j : { ...j, description: "" }));

// Every open job shows at the start (days: 0 is "Any date"), so the list agrees with the "All open" count
const EMPTY = { q: "", course: "", city: "", source: "", level: "", days: 0, only: "", sort: "posted" };

const byPosted = (a, b) => (b.posted === "NA" ? "" : b.posted).localeCompare(a.posted === "NA" ? "" : a.posted);
const lastDate = (j) => j.closing === "NA" ? "9999" : j.closing; // no last date sorts to the end
const SORTS = {
  posted: ["Newest posted", byPosted],
  closing: ["Last date, soonest", (a, b) => lastDate(a).localeCompare(lastDate(b)) || byPosted(a, b)],
  company: ["Company A–Z", (a, b) => a.company.localeCompare(b.company) || byPosted(a, b)],
};
const ALL_COURSES = { name: "All courses", color: "var(--ink)" };
// Calls `use` with each line of a JSON-lines reply as soon as it arrives
async function eachLine(response, use) {
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  for (let rest = "";;) {
    const { value, done } = await reader.read();
    if (done) return;
    const lines = (rest + value).split("\n");
    rest = lines.pop();
    lines.forEach((line) => use(JSON.parse(line)));
  }
}
// City filter choices that stand for a group of cities; the @ keeps them apart from a city's name
const REGIONS = [["@kerala", "All Kerala"], ["@outside", "Outside Kerala"]];
const inCity = (j, city) => !city || (city.startsWith("@") ? regionOf(j.city, j.source === "Added manually") === city.slice(1) : j.city === city);

export default function Home() {
  const [f, setF] = useState(EMPTY);
  const [live, setLive] = useStored("kph-live", []);
  const [manual, setManual] = useStored("kph-manual", []);
  const { marks, mark, extraJobs, cloud, unsent } = useCloudMarks((url) => [...manual, ...snapshot.jobs, ...live].find((j) => j.url === url));
  const [view, setView] = useStored("kph-view", "cards");
  const [theme, setTheme] = useStored("kph-theme", "light");
  const [wide, setWide] = useStored("kph-menu-wide", false); // the side menu with names showing
  const [providers, setProviders] = useState([]);
  const [reports, setReports] = useState([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(""); // searches finished, while fetching
  const [toast, setToast] = useState("");
  const [adding, setAdding] = useState(false);
  const [picking, setPicking] = useState(false);
  const [shown, setShown] = useState(60);
  const [panel, setPanel] = useState(""); // the side drawer: "", "insights", "apis" or "versions"
  const [helping, setHelping] = useState(false);
  const [mounted, setMounted] = useState(false);
  const set = (k, v) => { setF((s) => ({ ...s, [k]: v })); setShown(60); };
  const isSet = (k) => f[k] !== EMPTY[k]; // changed from its starting value, so it is shown in the selected colour
  const toastTimer = useRef(0);
  const say = (m) => { clearTimeout(toastTimer.current); setToast(m); toastTimer.current = setTimeout(() => setToast(""), 3500); };
  useEscape(() => setHelping(false));

  useEffect(() => { setMounted(true); fetch("/api/jobs").then((r) => r.json()).then((d) => setProviders(d.providers)).catch(() => say("Could not read API status")); }, []);
  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  useEffect(() => { if (cloud.state === "error") say("Firebase is not saving. Your marks stay in this browser for now. See Job APIs."); }, [cloud.state]);

  // The open job is kept in the address (#job=…), so Back returns to the list with its filters
  const [openUrl, setOpenUrl] = useState("");
  const [inSheets, setInSheets] = useState(false); // My Sheets is at #sheets
  const [inHome, setInHome] = useState(false); // the Home page is at #home
  const [homeMenu, setHomeMenu] = useState(false); // on Home the side menu stays hidden until asked for
  const [inJobs, setInJobs] = useState(false); // the Jobs page is at #jobs
  const [jobsState, setJobsState] = useState(JOBS_START);
  // The side menu, the job list and My Sheets open only after the password. This is kept in memory, so a refresh locks again.
  const [unlocked, setUnlocked] = useState(false);
  const [waiting, setWaiting] = useState(null); // what to do once the password is accepted
  const guard = (run) => (unlocked ? run() : setWaiting({ run }));
  // hiding the menu locks again and needs no password; showing it asks every time
  const toggleMenu = () => { if (!homeMenu) return setWaiting({ run: () => setHomeMenu(true) }); setHomeMenu(false); setUnlocked(false); };
  const listScroll = useRef(0);
  useEffect(() => {
    const read = () => { setInSheets(location.hash === "#sheets"); setInHome(location.hash === "#home"); setInJobs(location.hash === "#jobs"); let url = ""; try { if (location.hash.startsWith("#job=")) url = decodeURIComponent(location.hash.slice(5)); } catch {} setOpenUrl(url); };
    read(); addEventListener("popstate", read); addEventListener("hashchange", read);
    return () => { removeEventListener("popstate", read); removeEventListener("hashchange", read); };
  }, []);
  useEffect(() => {
    if (!mounted || unlocked || openUrl || inHome || inJobs) return; // what is left is the job list or My Sheets
    history.replaceState(null, "", "#home"); setInSheets(false); setInHome(true);
  }, [mounted, unlocked, openUrl, inSheets, inHome, inJobs]);
  useLayoutEffect(() => { setPicking(false); setHelping(false); window.scrollTo(0, openUrl || inSheets || inHome || inJobs ? 0 : listScroll.current); }, [openUrl, inSheets, inHome, inJobs]);
  // the sheets are loaded when first needed, and keep saving after the page is left
  const [wantSheets, setWantSheets] = useState(false);
  const [toConnect, setToConnect] = useStored("kph-verify-waiting", []); // verify marks not yet written to the sheets
  useEffect(() => { if (inSheets || toConnect.length) setWantSheets(true); }, [inSheets, toConnect]);
  const sheets = useSheets(wantSheets);
  const backup = useBackup();
  useEffect(() => { if (backup.problem) say("Google Sheet backup failed. Open My Sheets to see why."); }, [backup.problem?.message]);
  useEffect(() => {
    if (!sheets.loaded || !toConnect.length) return;
    const result = connectionChanges(sheets.rows, toConnect), last = toConnect[toConnect.length - 1];
    if (result.changes.length) sheets.change(result.changes);
    setToConnect([]);
    const about = (list) => list.find((x) => x.job.url === last.job.url);
    const added = about(result.added), already = about(result.already);
    if (added) say(`${added.job.company} added to Company connections, ${monthTitle(added.month)}`);
    else if (already) say(`${already.job.company} is already in Company connections for ${monthTitle(already.month)}`);
    else if (about(result.kept)) say("Kept in Company connections because you edited that line");
    else if (about(result.removed)) say("Removed from Company connections");
  }, [sheets.loaded, toConnect]);
  // IT park descriptions are loaded when the job is opened
  const [parks, setParks] = useState({});
  useEffect(() => {
    if (!parkUrls.has(openUrl) || parks[openUrl]?.text) return;
    const keep = (result) => setParks((p) => ({ ...p, [openUrl]: result }));
    keep({ loading: true });
    fetch("/api/description?url=" + encodeURIComponent(openUrl)).then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d) => keep({ text: d.description })).catch((status) => keep({ failed: true, gone: status === 410 }));
  }, [openUrl]);
  function openJob(url) { listScroll.current = window.scrollY; history.pushState({ kphJob: true }, "", jobHash(url)); setOpenUrl(url); setInHome(false); setInJobs(false); }
  function backToList() {
    if (history.state?.kphJob) return history.back();
    history.replaceState(null, "", location.pathname + location.search); setOpenUrl("");
  }
  // A tap anywhere on a card or row opens its details; the controls inside keep their own job
  const tap = (url) => (e) => { if (!e.target.closest("a, button, input, select, label") && !String(window.getSelection())) openJob(url); };
  const jobLink = (j, props = {}, children = j.title) => <a {...props} href={jobHash(j.url)} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); openJob(j.url); }}>{children}</a>;

  // earlier entries win; the same title, company and city from two sources shows once
  const all = useMemo(() => {
    const urls = new Set(), keys = new Map();
    // a company's logo from one live job also serves its jobs that came without one
    const logos = new Map(live.filter((j) => j.logo).map((j) => [companyKey(j.company), j.logo]));
    return [...manual, ...snapshot.jobs, ...live, ...extraJobs].map((j) => (!j.logo && logos.has(companyKey(j.company)) ? { ...j, logo: logos.get(companyKey(j.company)) } : j)).filter((j) => {
      const k = norm(j);
      if (urls.has(j.url) || (keys.has(k) && keys.get(k) !== j.source)) return false;
      urls.add(j.url); keys.set(k, j.source); return true;
    });
  }, [manual, live, extraJobs]);

  const match = (j, skip) => {
    const m = marks[j.url] || {}, today = day();
    return (j.closing === "NA" || j.closing >= today)
      && (!f.days || j.posted === "NA" || j.posted >= day(-f.days))
      && (skip === "course" || !f.course || j.courses.includes(f.course))
      && inCity(j, f.city) && (!f.source || j.source === f.source)
      && (!f.level || level(j.title) === f.level)
      && (f.only !== "verified" || m.verified) && (f.only !== "saved" || m.saved)
      && (f.only !== "closing" || soon(j))
      && (f.only !== "new" || isNew(j))
      && (j.title + " " + j.company).toLowerCase().includes(f.q.toLowerCase());
  };
  const jobs = all.filter((j) => match(j)).sort((SORTS[f.sort] || SORTS.posted)[1]);
  const pool = all.filter((j) => match(j, "course"));
  const open = all.filter((j) => j.closing === "NA" || j.closing >= day());
  const saved = all.filter((j) => marks[j.url]?.saved && (j.closing === "NA" || j.closing >= day()));
  const tally = (fn) => Object.entries(jobs.reduce((o, j) => ((o[fn(j)] = (o[fn(j)] || 0) + 1), o), {})).sort((a, b) => b[1] - a[1]);
  const uniq = (k) => [...new Set(all.map((j) => j[k]))].sort();

  // Live jobs saved by an earlier version have no logo. Once in each browser, the logos are fetched for them.
  const filling = useRef(false);
  useEffect(() => {
    if (filling.current || !live.some((j) => !j.logo && ["Himalayas", "Jobicy", "Remotive"].includes(j.source))) return;
    try { if (localStorage.getItem("kph-logos-filled")) return; } catch { return; }
    filling.current = true;
    (async () => {
      const byUrl = new Map(), byCompany = new Map();
      let complete = false;
      const r = await fetch("/api/jobs", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ logos: true }) });
      if (!r.ok) return;
      await eachLine(r, (d) => {
        d.jobs?.filter((j) => j.logo).forEach((j) => { byUrl.set(j.url, j.logo); byCompany.set(companyKey(j.company), j.logo); });
        if (d.end) complete = true;
      });
      setLive((old) => old.map((j) => { const logo = j.logo || byUrl.get(j.url) || byCompany.get(companyKey(j.company)); return logo ? { ...j, logo } : j; }));
      if (complete && byUrl.size) localStorage.setItem("kph-logos-filled", "1");
    })().catch(() => {}); // tried again the next time the app is opened
  }, [live]);

  // Jobs are added as each search finishes, so the slow searches don't hold back the others
  async function refresh() {
    setBusy(true); setReports([]); setProgress("");
    const urls = new Set();
    let total = 0, finished = 0, failed = 0, complete = false;
    try {
      const r = await fetch("/api/jobs", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ course: f.course }) });
      if (!r.ok) throw new Error();
      await eachLine(r, (d) => {
        if (d.total) total = d.total;
        if (d.jobs) {
          setProgress(`${++finished} of ${total}`);
          if (d.jobs.length) {
            const fresh = new Map(d.jobs.map((j) => [j.url, j]));
            fresh.forEach((_, url) => urls.add(url));
            setLive((old) => fit([...fresh.values(), ...old.filter((j) => !fresh.has(j.url) && j.fetched >= day(-30))]));
          }
        }
        if (d.report) { if (d.report.state === "error") failed++; setReports((list) => [...list, d.report]); } // details are in the Job APIs drawer
        if (d.end) complete = true;
      });
      if (!complete) throw new Error();
      say(`${urls.size} live openings received${failed ? `. Problems with ${failed}, see Job APIs.` : ""}`);
    } catch { say(urls.size ? `Refresh stopped early. ${urls.size} live openings were received.` : "Refresh failed. Check that the app is still running."); }
    setBusy(false);
  }

  function csv() {
    saveCsv(`openings-${day()}.csv`, [["Posted", "Title", "Company", "City", "Level", "Courses", "Last date", "Openings", "Verified on", "Source", "Link"],
      ...jobs.map((j) => [j.posted, j.title, j.company, j.city, level(j.title), j.courses.map((c) => COURSES[c].name).join("; "), j.closing, marks[j.url]?.openings || j.openings, marks[j.url]?.verified || "NA", j.source, j.url])]);
  }

  async function copyList() {
    const text = "*Job openings for students*\n\n" + saved.map((j, i) =>
      `${i + 1}. ${j.title}\n${j.company}, ${j.city}\nLast date: ${nice(j.closing)} | Source: ${j.source}\n${j.url}`).join("\n\n");
    try { await navigator.clipboard.writeText(text); const n = saved.filter((j) => !marks[j.url]?.verified).length; say(n ? `Copied. ${n} not yet verified.` : "Copied. Paste into WhatsApp or email."); }
    catch { say("Could not copy. Use Download CSV instead."); }
  }

  async function copyPost(text) {
    try { await navigator.clipboard.writeText(text); setPicking(false); say("Copied. Paste into WhatsApp."); }
    catch { say("Could not copy. Allow clipboard access and try again."); }
  }

  function add(e) {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(e.target));
    if (!/^https?:\/\//i.test(v.url)) return say("The link must start with http or https");
    if (all.some((j) => j.url === v.url)) return say("This link is already listed");
    setManual((m) => [{ ...v, source: "Added manually", closing: v.closing || "NA", openings: v.openings || "NA", courses: [v.course] }, ...m]);
    setAdding(false); say("Opening added");
  }

  if (!mounted) return <div className="loading">Loading openings…</div>;

  // The quick views, shown both on the side rail and in the Status filter
  const views = [
    ["", "All open", "briefcase", open.length],
    ["new", "New in 3 days", "sparkle", open.filter(isNew).length],
    ["closing", "Closing in 3 days", "hourglass", open.filter(soon).length],
    ["verified", "Verified", "checkCircle", open.filter((j) => marks[j.url]?.verified).length],
    ["saved", "Shortlisted", "star", saved.length],
  ];
  const errors = reports.filter((r) => r.state === "error").length;
  const leaveSheets = () => { history.pushState(null, "", location.pathname + location.search); setInSheets(false); setInHome(false); setInJobs(false); };
  const showList = () => { if (inSheets || inHome || inJobs) { listScroll.current = 0; leaveSheets(); } else if (openUrl) { listScroll.current = 0; backToList(); } };
  const openSheets = () => { setPanel(""); if (inSheets) return window.scrollTo(0, 0); if (inList) listScroll.current = window.scrollY; history.pushState(null, "", "#sheets"); setOpenUrl(""); setInHome(false); setInJobs(false); setInSheets(true); };
  const goView = (only) => { set("only", only); setPanel(""); showList(); };
  const goHome = () => { setPanel(""); if (inHome) return window.scrollTo(0, 0); if (inList) listScroll.current = window.scrollY; history.pushState(null, "", "#home"); setOpenUrl(""); setInSheets(false); setInJobs(false); setInHome(true); };
  const goJobs = () => { setPanel(""); if (inList) listScroll.current = window.scrollY; history.pushState(null, "", "#jobs"); setOpenUrl(""); setInSheets(false); setInHome(false); setInJobs(true); };
  const inList = !openUrl && !inSheets && !inHome && !inJobs;
  const barred = !unlocked && (inList || inSheets); // reached without the password, as after a refresh

  const courseTags = (j) => j.courses.map((c) => <span key={c} className="tag"><i style={{ background: COURSES[c]?.color }} />{COURSES[c]?.name}</span>);
  const openings = (j) => (
    <label className="tag openings">Openings
      <input aria-label="Number of openings" inputMode="numeric" placeholder="NA" value={marks[j.url]?.openings ?? (j.openings === "NA" ? "" : j.openings)} onChange={(e) => mark(j.url, { openings: e.target.value.replace(/\D/g, "") })} />
    </label>);
  // verifying a job also records its company as a connection of this month
  function verify(j) {
    const was = marks[j.url]?.verified || "";
    mark(j.url, { verified: was ? "" : day() });
    setToConnect((list) => [...list, { add: !was, date: was || day(), job: { url: j.url, title: j.title, company: j.company } }]);
  }

  const toggles = (j, wide) => { const m = marks[j.url] || {}; return (<>
    <button type="button" className={`tool star${m.saved ? " on" : ""}${wide ? " wide" : ""}`} aria-pressed={!!m.saved} aria-label={wide ? undefined : "Shortlist"} title={m.saved ? "Remove from shortlist" : "Add to shortlist"} onClick={() => mark(j.url, { saved: !m.saved })}>
      <Icon name={m.saved ? "starFill" : "star"} size={14} />{wide && (m.saved ? "Saved" : "Save")}</button>
    <button type="button" className={`tool tick${m.verified ? " on" : ""}${wide ? " wide" : ""}`} aria-pressed={!!m.verified} aria-label={wide ? undefined : "Verified"} title={m.verified ? `Verified ${m.verified}` : "Verify after checking the link. Adds the company to Company connections."} onClick={() => verify(j)}>
      <Icon name="check" size={14} />{wide && (m.verified ? "Verified" : "Verify")}</button>
  </>); };
  const arrow = (j) => jobLink(j, { className: "go", "aria-label": `View details: ${j.title}` }, <Icon name="chevron" />);

  const card = (j) => { const state = statusOf(j, marks[j.url] || {}); return (
    <article key={j.url} className={`card ${state}`} onClick={tap(j.url)}>
      <div className="card-head">
        <span className="origin">{j.source}</span><span className="rule" /><Status id={state} />
        <span className="tools">{toggles(j)}</span>
      </div>
      <h2>{jobLink(j, { title: j.title })}</h2>
      <div className="tags">{courseTags(j)}<span className="tag">{level(j.title)}</span>{openings(j)}</div>
      <Timeline job={j} />
      <div className="card-foot">
        <Avatar name={j.company} sent={j.logo} />
        <div className="who"><b title={j.company}>{j.company}</b><small>{j.city}</small></div>
        {arrow(j)}
      </div>
    </article>); };

  const table = () => (
    <div className="tablewrap"><table>
      <thead><tr>{["Status", "Job", "City", "Level", "Posted", "Last date", "Source", "Actions"].map((h) => <th key={h}>{h}</th>)}</tr></thead>
      <tbody>{jobs.slice(0, shown).map((j) => { const state = statusOf(j, marks[j.url] || {}); return (
        <tr key={j.url} className={`row ${state}`} onClick={tap(j.url)}>
          <td><Status id={state} /></td>
          <td className="job"><div className="job-cell"><Avatar name={j.company} sent={j.logo} /><div>{jobLink(j)}<small>{j.company}</small></div></div></td>
          <td>{j.city}</td><td>{level(j.title)}</td><td className="date">{nice(j.posted)}</td>
          <td className={soon(j) ? "date urgent" : "date"}>{nice(j.closing)}</td><td>{j.source}</td>
          <td><div className="row-actions">{toggles(j)}{openings(j)}{arrow(j)}</div></td>
        </tr>); })}</tbody>
    </table></div>);

  const listPage = () => (<>
    <header className="topbar">
      <div className="heading"><h1>Job Openings</h1><small>Kerala Placement Hub</small></div>
      <span className="rule" />
      <button className="btn dark" onClick={() => setAdding(true)}><Icon name="plus" />Add opening</button>
      <button className="btn" onClick={csv}><Icon name="download" />Export CSV</button>
      <button className="btn" disabled={!saved.length} onClick={copyList}><Icon name="copy" />Copy shortlist ({saved.length})</button>
      <div className="seg" role="group" aria-label="View">
        {[["cards", "Card view"], ["table", "Table view"]].map(([v, name]) => <button key={v} aria-pressed={view === v} onClick={() => setView(v)}>{name}</button>)}
      </div>
      <div className="topbar-end">
        <p className="total"><b>{jobs.length}</b><span>postings · {new Set(jobs.map((j) => j.company)).size} companies</span></p>
        <button className="btn accent" onClick={refresh} disabled={busy}>{busy ? <span className="spin" /> : <Icon name="refresh" />}{busy ? `Fetching… ${progress}` : `Fetch live jobs${f.course ? ": " + COURSES[f.course].name : ""}`}</button>
      </div>
    </header>

    <div className="filters">
      <label className={`searchbox${isSet("q") ? " on" : ""}`}><Icon name="search" size={14} /><input aria-label="Search job title or company" placeholder="Search job title or company" value={f.q} onChange={(e) => set("q", e.target.value)} /></label>
      <Chip icon="calendar" label="Date range" value={f.days} on={isSet("days")} onChange={(v) => set("days", +v)} options={[[3, "Last 3 days"], [7, "Last 7 days"], [30, "Last 30 days"], [0, "Any date"]]} />
      <Chip icon="target" label="Status" value={f.only} on={isSet("only")} onChange={(v) => set("only", v)} options={views.map(([k, name, , n]) => [k, `${name} (${n})`])} />
      <Chip icon="globe" label="Source" value={f.source} on={isSet("source")} onChange={(v) => set("source", v)} options={[["", "All"], ...uniq("source").map((v) => [v, v])]} />
      <Chip icon="pin" label="City" value={f.city} on={isSet("city")} onChange={(v) => set("city", v)} options={[["", "All"], ...REGIONS, ...uniq("city").map((v) => [v, v])]} />
      <Chip icon="layers" label="Level" value={f.level} on={isSet("level")} onChange={(v) => set("level", v)} options={[["", "All"], ...["Intern / Trainee", "Junior", "Experienced", "Not stated"].map((v) => [v, v])]} />
      {Object.keys(EMPTY).some(isSet) && <button className="reset" onClick={() => setF(EMPTY)}>Reset</button>}
      <Chip className="sort" icon="sort" label="Sort by" value={f.sort} on={isSet("sort")} onChange={(v) => set("sort", v)} options={Object.entries(SORTS).map(([k, [name]]) => [k, name])} />
    </div>

    <div className="tabs" role="group" aria-label="Course">
      {[["", ALL_COURSES], ...Object.entries(COURSES)].map(([k, c]) => (
        <button key={k} className={`tab${k && f.course === k ? " on" : ""}`} style={{ "--c": c.color }} aria-pressed={f.course === k} onClick={() => set("course", k)}>
          <i />{c.name}<b>{pool.filter((j) => !k || j.courses.includes(k)).length}</b></button>))}
    </div>

    {!jobs.length && <div className="empty"><Icon name="search" size={28} /><p>No openings match these filters.</p><button className="btn dark" onClick={() => setF(EMPTY)}>Clear filters</button></div>}
    {view === "cards" ? <div className="grid">{jobs.slice(0, shown).map(card)}</div> : jobs.length > 0 && table()}
    {jobs.length > shown && <div className="more-row">
      <button className="btn" onClick={() => setShown(shown + 60)}>Show more ({shown} of {jobs.length} shown)</button>
      <button className="btn dark" onClick={() => setShown(jobs.length)}>Show all {jobs.length}</button>
    </div>}
    <p className="note">Verify a job before sharing it, and never send students to openings that ask for a fee. NA means not stated or not collected. IT park list collected {nice(snapshot.collected)}.</p>
  </>);

  const job = openUrl ? all.find((x) => x.url === openUrl) || [...manual, ...snapshot.jobs, ...live, ...extraJobs].find((x) => x.url === openUrl) : null;
  const park = parks[openUrl] || {};
  const text = job?.description || park.text;

  const detailPage = () => {
    const m = (job && marks[job.url]) || {}, state = job && statusOf(job, m);
    return (<>
      <header className="topbar">
        <button className="btn" onClick={backToList}><Icon name="back" />Back to jobs</button>
        <span className="rule" />
        <div className="heading"><h1>Job details</h1><small>Kerala Placement Hub</small></div>
      </header>
      {!job ? <div className="empty"><p>This job is no longer in your list.</p><button className="btn dark" onClick={backToList}>Back to jobs</button></div> : (
        <div className="detail">
          <article className={`card ${state}`}>
            <div className="card-head"><span className="origin">{job.source}</span><span className="rule" /><Status id={state} /></div>
            <h2>{job.title}</h2>
            <div className="card-foot"><Avatar name={job.company} sent={job.logo} /><div className="who"><b>{job.company}</b><small>{job.city}</small></div></div>
            <div className="tags">{courseTags(job)}<span className="tag">{level(job.title)}</span></div>
            <Timeline job={job} format={fullDate} />
          </article>
          <aside className="side">
            <a className="btn accent big" href={job.url} target="_blank" rel="noopener noreferrer">Visit job site<Icon name="external" /></a>
            <small className="center">Opens {host(job.url)} in a new tab</small>
            <button className="btn dark big" disabled={park.loading} onClick={() => setPicking(true)}><Icon name="copy" />{park.loading ? "Loading job details…" : "Copy job post"}</button>
            <div className="pair">{toggles(job, true)}</div>
            {openings(job)}
            <dl className="facts">
              {[["Location", job.city], ["Posted", fullDate(job.posted)], ["Last date", fullDate(job.closing)], ["Openings", m.openings || job.openings], ["Source", job.source], ["Verified on", m.verified ? fullDate(m.verified) : "Not verified"]]
                .map(([name, v]) => <div key={name}><dt>{name}</dt><dd className={name === "Last date" && soon(job) ? "urgent" : ""}>{v}</dd></div>)}
            </dl>
          </aside>
          <section className="about"><h3>Job description</h3>
            {text ? <p className="desc">{text}</p>
              : park.loading ? <p className="muted" role="status">Loading the full description from {job.source}…</p>
              : park.gone ? <p className="urgent" role="alert">{job.source} no longer has this job page, so it may be closed. Check before sharing it with students.</p>
              : park.failed ? <p className="muted">Could not load the description from {job.source}. Tap “Visit job site” to read it.</p>
              : <p className="muted">No description has been collected for this job. Tap “Visit job site” to read it.</p>}
          </section>
        </div>)}
    </>);
  };

  const homePage = () => <HomeFeed menuOpen={homeMenu} onMenu={toggleMenu} jobs={open} marks={marks} mark={mark} verify={verify} jobLink={jobLink} tap={tap} goView={(only) => guard(() => goView(only))} openSheets={() => guard(openSheets)} onJobs={goJobs}
    onAdd={() => setAdding(true)} onExport={csv} onFetch={refresh} busy={busy} progress={progress} />;

  const jobsPage = () => <JobsView state={jobsState} setState={setJobsState} jobs={open} network={new Set(all.filter((j) => marks[j.url]?.verified).map((j) => j.company))} marks={marks} mark={mark} verify={verify} jobLink={jobLink} openJob={openJob}
    nav={{ menuOpen: homeMenu, onMenu: toggleMenu, closing: open.filter(soon).length, onHome: goHome, onNetwork: goHome, onNotifications: () => guard(() => goView("closing")), onMe: goHome, onSheets: () => guard(openSheets) }} />;

  const bars = (title, rows, field) => (
    <section><h3>{title}</h3>
      {rows.slice(0, 7).map(([name, n]) => (
        <button key={name} className="bar" aria-pressed={f[field] === name} onClick={() => { set(field, f[field] === name ? "" : name); showList(); }}>
          <span>{name}</span><i><em style={{ width: `${(n / rows[0][1]) * 100}%` }} /></i><b>{n}</b>
        </button>))}
      {!rows.length && <p className="muted">No data</p>}
    </section>);

  const waitingNote = unsent ? ` ${unsent} waiting to be saved.` : "";
  const storage = {
    checking: ["off", "Connecting to Firebase…"],
    off: ["off", "Saved in this browser only. Firebase is not set up."],
    ok: ["ok", unsent ? `Saving to Firebase.${waitingNote}` : "Saved to Firebase"],
    error: ["error", `${cloud.note}. Kept in this browser and retried.${waitingNote}`],
  }[cloud.state];

  const apis = () => (<>
    <div className="api"><i className={storage[0]} /><div><b>Shortlist and verified marks</b><small role="status">{storage[1]}</small></div></div>
    {providers.map((p) => { const r = reports.find((x) => x.id === p.id); const state = r?.state || (p.ready ? "ready" : "off"); return (
      <div key={p.id} className="api"><i className={state} />
        <div><a href={p.site} target="_blank" rel="noopener">{p.id === "adzuna" ? "Jobs by Adzuna" : p.name}</a>
          <small>{p.area} · {r ? `${r.state === "ok" ? r.count + " found · " : ""}${r.note}` : p.ready ? "Ready" : "Add " + p.missing.join(", ")}</small></div></div>); })}
    <p className="muted">Add keys in .env.local and restart.</p>
  </>);

  const whatsNew = () => VERSIONS.map((v) => (
    <section key={v.number} className="release">
      <h3>Version {v.number}{v.number === VERSION && <em>Current</em>}</h3>
      <small>{fullDate(v.date)}</small>
      <ul>{v.changes.map((c) => <li key={c}>{c}</li>)}</ul>
    </section>));

  return (<>
    <div className={`shell${wide ? " wide" : ""}${!unlocked || ((inHome || inJobs) && !homeMenu) ? " no-rail" : ""}`}>
      <nav className="rail" aria-label="Main">
        <div className="rail-head">
          <span className="rail-title" aria-hidden="true">placement hub</span>
          <RailButton icon="sidebar" label={wide ? "Collapse menu" : "Expand menu"} expanded={wide} onClick={() => setWide(!wide)} />
        </div>
        <RailButton icon="home" label="Home" name="Home" active={inHome} on={inHome} onClick={goHome} />
        <hr />
        {views.map(([k, name, icon, n]) => <RailButton key={name} icon={icon} label={`${name} (${n})`} name={name} count={n} active={inList && f.only === k} on={inList && f.only === k && k !== ""} badge={k === "closing" || k === "saved" ? n : 0} onClick={() => goView(k)} />)}
        <RailButton icon="chart" label="Insights: cities and sources" name="Insights" active={panel === "insights"} onClick={() => setPanel("insights")} />
        <RailButton icon="sheet" label="My Sheets: placements and monthly report" name="My Sheets" active={inSheets} on={inSheets} onClick={openSheets} />
        <div className="space"><span className="brand" aria-hidden="true">placement hub</span></div>
        <RailButton icon="gear" label={errors ? `Job APIs, ${errors} with problems` : "Job APIs"} name="Job APIs" count={errors || undefined} active={panel === "apis"} badge={errors} onClick={() => setPanel("apis")} />
        <RailButton icon={theme === "dark" ? "sun" : "moon"} label={theme === "dark" ? "Light mode" : "Dark mode"} name={theme === "dark" ? "Light mode" : "Dark mode"} onClick={() => setTheme(theme === "dark" ? "light" : "dark")} />
        <button type="button" className="version" data-tip={`Version ${VERSION}: what's new`} aria-label={`Version ${VERSION}: what's new`} aria-current={panel === "versions" ? "true" : undefined} onClick={() => setPanel("versions")}>
          <span className="version-short">v{VERSION}</span><span className="rail-name">Version {VERSION} · What’s new</span>
        </button>
        <div className="rail-user"><span className="me" title="Luminar Technolab">LT</span><span className="rail-name">Luminar Technolab</span></div>
      </nav>
      <main className="page">{barred ? homePage() : inSheets ? <MySheets sheets={sheets} backup={backup} say={say} verified={all.filter((j) => marks[j.url]?.verified).map((j) => ({ add: true, date: marks[j.url].verified, job: { url: j.url, title: j.title, company: j.company } }))} /> : inHome ? homePage() : inJobs ? jobsPage() : openUrl ? detailPage() : listPage()}</main>
    </div>

    {!inSheets && !barred && <div className="help">
      {helping && (
        <div className="help-card" role="dialog" aria-label="Help">
          <h3>Card colours</h3>
          <ul>{Object.entries(STATUS).map(([k, [, meaning]]) => <li key={k}><Status id={k} /><small>{meaning}</small></li>)}</ul>
          <h3>Buttons</h3>
          <ul>{[["star", "Add to the shortlist"], ["check", "Verify after checking the link. The company is added to My Sheets, Company connections"], ["chevron", "Open the job details"]].map(([icon, meaning]) => <li key={icon}><Icon name={icon} size={14} /><small>{meaning}</small></li>)}</ul>
          <h3>Good to know</h3>
          <p>Level and course are guessed from the job title; Flutter is also picked up from some developer job descriptions. NA means not stated or not collected. Counts are job postings, not vacancies. Verify a job before sharing it, and never send students to openings that ask for a fee. Jooble dates show when the listing was last updated.</p>
          <p>Luminar Technolab courses · IT park list collected {nice(snapshot.collected)} · live APIs on demand</p>
          <button type="button" className="btn" onClick={() => { setHelping(false); setPanel("versions"); }}>Version {VERSION} · What’s new</button>
        </div>)}
      <button className="help-btn" aria-expanded={helping} onClick={() => setHelping(!helping)}><Icon name={helping ? "close" : "help"} />Help</button>
    </div>}

    {panel && (
      <Drawer title={{ apis: "Job APIs", insights: "Insights", versions: "What’s new" }[panel]} onClose={() => setPanel("")}>
        {panel === "versions" ? whatsNew() : panel === "apis" ? apis() : <>{bars("By city", tally((j) => j.city), "city")}{bars("Top sources", tally((j) => j.source), "source")}<p className="muted">Counts follow your current filters. Tap a bar to filter, and tap it again to clear.</p></>}
      </Drawer>)}

    {adding && (<div className="overlay" onClick={(e) => e.target === e.currentTarget && setAdding(false)}>
      <form className="modal fields" onSubmit={add} role="dialog" aria-modal="true" aria-labelledby="add-title">
        <h3 id="add-title" className="full">Add an opening</h3>
        <label className="full">Job title<input name="title" required autoFocus /></label>
        <label>Company<input name="company" required /></label>
        <label>City<input name="city" required /></label>
        <label className="full">Course<select name="course">{Object.entries(COURSES).map(([k, c]) => <option key={k} value={k}>{c.name}</option>)}</select></label>
        <label className="full">Apply link<input name="url" type="url" placeholder="https://…" required /></label>
        <label>Posted date<input name="posted" type="date" required defaultValue={day()} /></label>
        <label>Last date<input name="closing" type="date" /></label>
        <label className="full">Number of openings (optional)<input name="openings" type="number" min="1" /></label>
        <div className="choose full"><button type="button" className="btn" onClick={() => setAdding(false)}>Cancel</button><button className="btn dark">Add opening</button></div>
      </form></div>)}
    {job && picking && <PostPicker fields={postFields(job, text)} onCopy={copyPost} onClose={() => setPicking(false)} />}
    {waiting && <MenuLock onClose={() => setWaiting(null)} onOpen={() => { setWaiting(null); setUnlocked(true); waiting.run(); }} />}
    {toast && <div className="toast" role="status">{toast}</div>}
  </>);
}
