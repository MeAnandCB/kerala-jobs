"use client";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import snapshot from "../data/snapshot.json";
import { COURSES, level } from "../lib/courses";
import { postFields } from "../lib/post";
import PostPicker from "./PostPicker";

const day = (offset = 0) => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); d.setDate(d.getDate() + offset); return d.toISOString().slice(0, 10); };
const nice = (v) => v === "NA" ? "NA" : new Date(v + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" });
const norm = (j) => [j.title, j.company, j.city].join("|").toLowerCase().replace(/[^a-z0-9|]/g, "");
const fullDate = (v) => v === "NA" ? "NA" : new Date(v + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const jobHash = (url) => "#job=" + encodeURIComponent(url);
const host = (url) => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return "the job site"; } };
const parkUrls = new Set(snapshot.jobs.map((j) => j.url));
// Browsers allow a site about 5 MB. The newest jobs keep their full text, leaving room for the shortlist.
const fit = (jobs, room = 3_000_000) => jobs.map((j) => (!j.description || (room -= j.description.length) >= 0 ? j : { ...j, description: "" }));

function useStored(key, initial) {
  const [value, setValue] = useState(initial);
  const [ready, setReady] = useState(false);
  useEffect(() => { try { const v = localStorage.getItem(key); if (v) setValue(JSON.parse(v)); } catch {} setReady(true); }, [key]);
  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(key, JSON.stringify(value)); }
    catch { try { localStorage.setItem(key, JSON.stringify(value, (k, v) => (k === "description" ? undefined : v))); } catch {} } // storage full: keep the jobs, drop long text
  }, [key, value, ready]);
  return [value, setValue];
}

const EMPTY = { q: "", course: "", city: "", source: "", level: "", days: 30, only: "" };

export default function Home() {
  const [f, setF] = useState(EMPTY);
  const [live, setLive] = useStored("kph-live", []);
  const [manual, setManual] = useStored("kph-manual", []);
  const [marks, setMarks] = useStored("kph-marks", {});
  const [view, setView] = useStored("kph-view", "cards");
  const [theme, setTheme] = useStored("kph-theme", "light");
  const [providers, setProviders] = useState([]);
  const [reports, setReports] = useState([]);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");
  const [adding, setAdding] = useState(false);
  const [picking, setPicking] = useState(false);
  const [shown, setShown] = useState(60);
  const [mounted, setMounted] = useState(false);
  const set = (k, v) => { setF((s) => ({ ...s, [k]: v })); setShown(60); };
  const say = (m) => { setToast(m); setTimeout(() => setToast(""), 3500); };

  useEffect(() => { setMounted(true); fetch("/api/jobs").then((r) => r.json()).then((d) => setProviders(d.providers)).catch(() => say("Could not read API status")); }, []);
  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);

  // The open job is kept in the address (#job=…), so Back returns to the list with its filters
  const [openUrl, setOpenUrl] = useState("");
  const listScroll = useRef(0);
  useEffect(() => {
    const read = () => { let url = ""; try { if (location.hash.startsWith("#job=")) url = decodeURIComponent(location.hash.slice(5)); } catch {} setOpenUrl(url); };
    read(); addEventListener("popstate", read); addEventListener("hashchange", read);
    return () => { removeEventListener("popstate", read); removeEventListener("hashchange", read); };
  }, []);
  useLayoutEffect(() => { setPicking(false); window.scrollTo(0, openUrl ? 0 : listScroll.current); }, [openUrl]);
  // IT park descriptions are loaded when the job is opened
  const [parks, setParks] = useState({});
  useEffect(() => {
    if (!parkUrls.has(openUrl) || parks[openUrl]?.text) return;
    const keep = (result) => setParks((p) => ({ ...p, [openUrl]: result }));
    keep({ loading: true });
    fetch("/api/description?url=" + encodeURIComponent(openUrl)).then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d) => keep({ text: d.description })).catch((status) => keep({ failed: true, gone: status === 410 }));
  }, [openUrl]);
  function openJob(url) { listScroll.current = window.scrollY; history.pushState({ kphJob: true }, "", jobHash(url)); setOpenUrl(url); }
  function backToList() {
    if (history.state?.kphJob) return history.back();
    history.replaceState(null, "", location.pathname + location.search); setOpenUrl("");
  }
  // A tap anywhere on a card or row opens its details; the controls inside keep their own job
  const tap = (url) => (e) => { if (!e.target.closest("a, button, input, select, .actions") && !String(window.getSelection())) openJob(url); };
  const jobLink = (j) => <a href={jobHash(j.url)} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); openJob(j.url); }}>{j.title}</a>;

  // earlier entries win; the same title, company and city from two sources shows once
  const all = useMemo(() => {
    const urls = new Set(), keys = new Map();
    return [...manual, ...snapshot.jobs, ...live].filter((j) => {
      const k = norm(j);
      if (urls.has(j.url) || (keys.has(k) && keys.get(k) !== j.source)) return false;
      urls.add(j.url); keys.set(k, j.source); return true;
    });
  }, [manual, live]);

  const match = (j, skip) => {
    const m = marks[j.url] || {}, today = day();
    return (j.closing === "NA" || j.closing >= today)
      && (!f.days || j.posted === "NA" || j.posted >= day(-f.days))
      && (skip === "course" || !f.course || j.courses.includes(f.course))
      && (!f.city || j.city === f.city) && (!f.source || j.source === f.source)
      && (!f.level || level(j.title) === f.level)
      && (f.only !== "verified" || m.verified) && (f.only !== "saved" || m.saved)
      && (f.only !== "closing" || (j.closing !== "NA" && j.closing <= day(3)))
      && (f.only !== "new" || j.posted >= day(-2))
      && (j.title + " " + j.company).toLowerCase().includes(f.q.toLowerCase());
  };
  const jobs = all.filter((j) => match(j)).sort((a, b) => (b.posted === "NA" ? "" : b.posted).localeCompare(a.posted === "NA" ? "" : a.posted));
  const pool = all.filter((j) => match(j, "course"));
  const open = all.filter((j) => j.closing === "NA" || j.closing >= day());
  const saved = all.filter((j) => marks[j.url]?.saved && (j.closing === "NA" || j.closing >= day()));
  const tally = (fn) => Object.entries(jobs.reduce((o, j) => ((o[fn(j)] = (o[fn(j)] || 0) + 1), o), {})).sort((a, b) => b[1] - a[1]);
  const uniq = (k) => [...new Set(all.map((j) => j[k]))].sort();
  const mark = (url, change) => setMarks((m) => ({ ...m, [url]: { ...m[url], ...change } }));

  async function refresh() {
    setBusy(true); setReports([]);
    try {
      const r = await fetch("/api/jobs", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ course: f.course }) });
      if (!r.ok) throw new Error();
      const d = await r.json();
      setReports(d.reports);
      const urls = new Set(d.jobs.map((j) => j.url));
      setLive((old) => fit([...d.jobs, ...old.filter((j) => !urls.has(j.url) && j.fetched >= day(-30))]));
      say(`${d.jobs.length} live openings received`);
    } catch { say("Refresh failed. Check that the app is still running."); }
    setBusy(false);
  }

  function csv() {
    const safe = (v) => '"' + String(v).replace(/^([=+\-@\t\r])/, "'$1").replace(/"/g, '""') + '"';
    const rows = [["Posted", "Title", "Company", "City", "Level", "Courses", "Last date", "Openings", "Verified on", "Source", "Link"],
      ...jobs.map((j) => [j.posted, j.title, j.company, j.city, level(j.title), j.courses.map((c) => COURSES[c].name).join("; "), j.closing, marks[j.url]?.openings || j.openings, marks[j.url]?.verified || "NA", j.source, j.url])];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["﻿" + rows.map((r) => r.map(safe).join(",")).join("\r\n")], { type: "text/csv" }));
    a.download = `openings-${day()}.csv`; a.click(); URL.revokeObjectURL(a.href);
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

  const stats = [
    ["", "Open postings", open.length, "💼"],
    ["new", "New in 3 days", open.filter((j) => j.posted >= day(-2)).length, "✨"],
    ["closing", "Closing in 3 days", open.filter((j) => j.closing !== "NA" && j.closing <= day(3)).length, "⏳"],
    ["verified", "Verified", open.filter((j) => marks[j.url]?.verified).length, "✅"],
    ["saved", "Shortlisted", saved.length, "⭐"],
  ];
  const Bars = ({ title, rows, field }) => (
    <section className="panel"><h3>{title}</h3>
      {rows.slice(0, 7).map(([name, n]) => (
        <button key={name} className="bar" onClick={() => set(field, f[field] === name ? "" : name)}>
          <span>{name}</span><i><em style={{ width: `${(n / rows[0][1]) * 100}%` }} /></i><b>{n}</b>
        </button>))}
      {!rows.length && <p className="muted">No data</p>}
    </section>);
  const Actions = ({ j }) => { const m = marks[j.url] || {}; return (
    <div className="actions">
      <button className={m.saved ? "on" : ""} aria-pressed={!!m.saved} onClick={() => mark(j.url, { saved: !m.saved })}>{m.saved ? "★ Saved" : "☆ Save"}</button>
      <button className={m.verified ? "ok" : ""} aria-pressed={!!m.verified} title={m.verified ? `Verified ${m.verified}` : "Mark after checking the link"} onClick={() => mark(j.url, { verified: m.verified ? "" : day() })}>{m.verified ? "✓ Verified" : "Verify"}</button>
      <input aria-label="Number of openings" placeholder="Openings: NA" value={m.openings ?? (j.openings === "NA" ? "" : j.openings)} onChange={(e) => mark(j.url, { openings: e.target.value.replace(/\D/g, "") })} />
    </div>); };
  const soon = (j) => j.closing !== "NA" && j.closing <= day(3);
  const themeButton = <button className="ghost" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>{theme === "dark" ? "☀ Light" : "☾ Dark"}</button>;
  const tags = (j) => <div className="tags"><span>📍 {j.city}</span><span>{level(j.title)}</span>{j.courses.map((c) => <span key={c} className="tag" style={{ "--c": COURSES[c]?.color }}>{COURSES[c]?.name}</span>)}</div>;

  if (openUrl) {
    const j = all.find((x) => x.url === openUrl) || [...manual, ...snapshot.jobs, ...live].find((x) => x.url === openUrl);
    const m = (j && marks[j.url]) || {};
    const park = parks[openUrl] || {};
    const text = j?.description || park.text;
    return (<>
      <header className="hero slim">
        <div className="wrap narrow"><nav><button className="ghost" onClick={backToList}>← Back to jobs</button>{themeButton}</nav></div>
      </header>
      <main className="wrap narrow">
        {!j ? <div className="panel detail empty"><p>This job is no longer in your list.</p><button onClick={backToList}>Back to jobs</button></div> : (
          <article className="panel detail" style={{ "--c": COURSES[j.courses[0]]?.color }}>
            <header><div className="avatar">{j.company.slice(0, 1).toUpperCase()}</div><div><h1>{j.title}</h1><small>{j.company}</small></div></header>
            {tags(j)}
            <dl className="facts">
              {[["Location", j.city], ["Posted", fullDate(j.posted)], ["Last date", fullDate(j.closing)], ["Openings", m.openings || j.openings], ["Source", j.source], ["Verified on", m.verified ? fullDate(m.verified) : "Not verified"]]
                .map(([name, v]) => <div key={name}><dt>{name}</dt><dd className={name === "Last date" && soon(j) ? "soon" : ""}>{v}</dd></div>)}
            </dl>
            <div>
              <a className="visit" href={j.url} target="_blank" rel="noopener noreferrer">Visit job site ↗</a>
              <small className="center">Opens {host(j.url)} in a new tab</small>
            </div>
            <button className="copy" disabled={park.loading} onClick={() => setPicking(true)}>{park.loading ? "Loading job details…" : "⧉ Copy job post"}</button>
            {Actions({ j })}
            <section><h2>Job description</h2>
              {text ? <p className="desc">{text}</p>
                : park.loading ? <p className="muted" role="status">Loading the full description from {j.source}…</p>
                : park.gone ? <p className="soon" role="alert">{j.source} no longer has this job page, so it may be closed. Check before sharing it with students.</p>
                : park.failed ? <p className="muted">Could not load the description from {j.source}. Tap “Visit job site” to read it.</p>
                : <p className="muted">No description has been collected for this job. Tap “Visit job site” to read it.</p>}
            </section>
          </article>)}
      </main>
      {j && picking && <PostPicker fields={postFields(j, text)} onCopy={copyPost} onClose={() => setPicking(false)} />}
      {toast && <div className="toast" role="status">{toast}</div>}
    </>);
  }

  return (<>
    <header className="hero">
      <div className="wrap">
        <nav><strong>◆ Kerala Placement Hub</strong>
          {themeButton}</nav>
        <h1>Find the right opening for every student</h1>
        <p>Luminar Technolab courses · IT park list collected {nice(snapshot.collected)} · live APIs on demand</p>
        <div className="search">
          <input placeholder="Search job title or company" value={f.q} onChange={(e) => set("q", e.target.value)} />
          <button onClick={refresh} disabled={busy}>{busy ? <span className="spin" /> : "⟳"} {busy ? "Fetching…" : `Fetch live jobs${f.course ? ": " + COURSES[f.course].name : ""}`}</button>
        </div>
        <div className="stats">{stats.map(([k, label, n, icon]) => (
          <button key={label} className={f.only === k ? "stat on" : "stat"} onClick={() => set("only", k)}><span>{icon}</span><b>{n}</b><small>{label}</small></button>))}</div>
      </div>
    </header>

    <main className="wrap">
      <div className="courses">
        {[["", { name: "All courses", icon: "🎓", color: "#4c6ef5" }], ...Object.entries(COURSES)].map(([k, c]) => (
          <button key={k} style={{ "--c": c.color }} className={f.course === k ? "course on" : "course"} onClick={() => set("course", k)}>
            <span>{c.icon}</span><b>{pool.filter((j) => !k || j.courses.includes(k)).length}</b><small>{c.name}</small></button>))}
      </div>

      <div className="layout">
        <aside>
          {Bars({ title: "By city", field: "city", rows: tally((j) => j.city) })}
          {Bars({ title: "Top sources", field: "source", rows: tally((j) => j.source) })}
          <section className="panel"><h3>Job APIs</h3>
            {providers.map((p) => { const r = reports.find((x) => x.id === p.id); const state = r?.state || (p.ready ? "ready" : "off"); return (
              <div key={p.id} className="api"><i className={state} />
                <div><a href={p.site} target="_blank" rel="noopener">{p.id === "adzuna" ? "Jobs by Adzuna" : p.name}</a>
                  <small>{p.area} · {r ? `${r.state === "ok" ? r.count + " found · " : ""}${r.note}` : p.ready ? "Ready" : "Add " + p.missing.join(", ")}</small></div></div>); })}
            <p className="muted">Add keys in .env.local and restart.</p>
          </section>
        </aside>

        <div>
          <div className="toolbar">
            <select aria-label="City" value={f.city} onChange={(e) => set("city", e.target.value)}><option value="">All cities</option>{uniq("city").map((v) => <option key={v}>{v}</option>)}</select>
            <select aria-label="Level" value={f.level} onChange={(e) => set("level", e.target.value)}><option value="">All levels</option>{["Intern / Trainee", "Junior", "Experienced", "Not stated"].map((v) => <option key={v}>{v}</option>)}</select>
            <select aria-label="Source" value={f.source} onChange={(e) => set("source", e.target.value)}><option value="">All sources</option>{uniq("source").map((v) => <option key={v}>{v}</option>)}</select>
            <select aria-label="Posted" value={f.days} onChange={(e) => set("days", +e.target.value)}><option value={3}>Last 3 days</option><option value={7}>Last 7 days</option><option value={30}>Last 30 days</option><option value={0}>Any date</option></select>
            <button onClick={() => setF(EMPTY)}>Reset</button>
          </div>
          <div className="toolbar">
            <strong>{jobs.length} postings · {new Set(jobs.map((j) => j.company)).size} companies</strong><span className="grow" />
            <div className="seg">{["cards", "table"].map((v) => <button key={v} className={view === v ? "on" : ""} onClick={() => setView(v)}>{v === "cards" ? "▦ Cards" : "☰ Table"}</button>)}</div>
            <button onClick={() => setAdding(true)}>＋ Add</button>
            <button onClick={csv}>↓ CSV</button>
            <button className="primary" disabled={!saved.length} onClick={copyList}>⧉ Copy shortlist ({saved.length})</button>
          </div>

          {!jobs.length && <div className="panel empty"><span>🔍</span><p>No openings match these filters.</p><button onClick={() => setF(EMPTY)}>Clear filters</button></div>}

          {view === "cards" ? (
            <div className="grid">{jobs.slice(0, shown).map((j) => (
              <article key={j.url} className="card" style={{ "--c": COURSES[j.courses[0]]?.color }} onClick={tap(j.url)}>
                <header><div className="avatar">{j.company.slice(0, 1).toUpperCase()}</div>
                  <div>{jobLink(j)}<small>{j.company}</small></div></header>
                {tags(j)}
                <div className="meta"><span>Posted {nice(j.posted)}</span><span className={soon(j) ? "soon" : ""}>Last date {nice(j.closing)}</span><span>{j.source}</span></div>
                {Actions({ j })}
              </article>))}</div>
          ) : jobs.length > 0 && (
            <div className="panel scroll"><table>
              <thead><tr>{["Posted", "Job", "City", "Level", "Last date", "Source", "Actions"].map((h) => <th key={h}>{h}</th>)}</tr></thead>
              <tbody>{jobs.slice(0, shown).map((j) => (<tr key={j.url} className="row" onClick={tap(j.url)}><td>{nice(j.posted)}</td><td>{jobLink(j)}<small>{j.company}</small></td><td>{j.city}</td><td>{level(j.title)}</td><td className={soon(j) ? "soon" : ""}>{nice(j.closing)}</td><td>{j.source}</td>
                <td>{Actions({ j })}</td></tr>))}</tbody></table></div>
          )}
          {jobs.length > shown && <button className="more" onClick={() => setShown(shown + 60)}>Show more</button>}
          <p className="muted">Level and course are guessed from the job title; Flutter is also picked up from some developer job descriptions. NA means not stated or not collected. Counts are job postings, not vacancies. Verify a job before sharing it, and never send students to openings that ask for a fee. Jooble dates show when the listing was last updated.</p>
        </div>
      </div>
    </main>

    {adding && (<div className="overlay" onClick={(e) => e.target === e.currentTarget && setAdding(false)}>
      <form className="modal" onSubmit={add}><h3>Add an opening</h3>
        <input name="title" placeholder="Job title" required /><input name="company" placeholder="Company" required />
        <input name="city" placeholder="City" required /><select name="course" aria-label="Course">{Object.entries(COURSES).map(([k, c]) => <option key={k} value={k}>{c.name}</option>)}</select>
        <input name="url" type="url" placeholder="Apply link (https://…)" required />
        <label>Posted date<input name="posted" type="date" required defaultValue={day()} /></label><label>Last date<input name="closing" type="date" /></label>
        <input name="openings" type="number" min="1" placeholder="Number of openings (optional)" />
        <div className="toolbar"><button type="button" onClick={() => setAdding(false)}>Cancel</button><button className="primary">Add opening</button></div>
      </form></div>)}
    {toast && <div className="toast" role="status">{toast}</div>}
  </>);
}
