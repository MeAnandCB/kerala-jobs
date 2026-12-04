// The Jobs page: filter pills, the list of real openings on the left, the picked one on the right.
import { useEffect, useRef, useState } from "react";
import { COURSES, level } from "../lib/courses";
import FeedNav from "./FeedNav";
import Icon from "./Icon";
import { Avatar, day, nice, soon } from "./parts";

// what the page starts with; the page that owns this keeps it while a job's full page is visited
export const JOBS_START = { q: "", days: 0, city: "", course: "", source: "", closing: false, saved: false, network: false, more: false, picked: "", shown: 25, hidden: {} };
const FILTERS = ["q", "days", "city", "course", "source", "closing", "saved", "network"];

const ago = (v) => {
  if (v === "NA") return "Date not stated";
  const n = Math.round((Date.parse(day()) - Date.parse(v)) / 86400000);
  return n <= 0 ? "Today" : n === 1 ? "1 day ago" : n < 30 ? `${n} days ago` : nice(v);
};
const byPosted = (a, b) => (b.posted === "NA" ? "" : b.posted).localeCompare(a.posted === "NA" ? "" : a.posted);

// IT park lists carry no description, so it is read from the job's own page when the job is picked
function useDescription(job) {
  const [read, setRead] = useState({});
  const url = job?.url;
  useEffect(() => {
    if (!url || job.description || read[url]?.text || !["Technopark", "Infopark", "Cyberpark"].includes(job.source)) return;
    const keep = (result) => setRead((r) => ({ ...r, [url]: result }));
    keep({ loading: true });
    fetch("/api/description?url=" + encodeURIComponent(url)).then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d) => keep({ text: d.description })).catch((status) => keep({ failed: true, gone: status === 410 }));
  }, [url]);
  return job?.description ? { text: job.description } : read[url] || {};
}

export default function JobsView({ state, setState, jobs, network, marks, mark, verify, jobLink, openJob, nav }) {
  const f = state;
  const change = (patch) => setState((s) => ({ ...s, shown: JOBS_START.shown, ...patch }));
  const [info, setInfo] = useState(""); // the explanation showing under the pills or the heading
  const explain = (key) => setInfo(info === key ? "" : key);
  const list = jobs.filter((j) => !f.hidden[j.url]
    && (!f.days || (j.posted !== "NA" && j.posted >= day(-f.days)))
    && (!f.city || j.city === f.city) && (!f.source || j.source === f.source)
    && (!f.course || j.courses.includes(f.course))
    && (!f.network || network.has(j.company)) && (!f.closing || soon(j)) && (!f.saved || marks[j.url]?.saved)
    && `${j.title} ${j.company} ${j.city}`.toLowerCase().includes(f.q.toLowerCase())).sort(byPosted);
  const job = list.find((j) => j.url === f.picked) || list[0];
  const about = useDescription(job);
  const m = (job && marks[job.url]) || {};
  const others = job ? jobs.filter((j) => j.company === job.company && j.url !== job.url).sort(byPosted) : [];
  const hidden = Object.keys(f.hidden).length;

  const detail = useRef(null);
  useEffect(() => { if (detail.current) detail.current.scrollTop = 0; }, [job?.url]);
  // on a narrow screen there is no room for the right side, so the job opens on its own page
  const pick = (url) => (detail.current?.offsetParent ? setState((s) => ({ ...s, picked: url })) : openJob(url));

  const menu = (key, label, options) => (
    <select className={`jobs-pill${f[key] ? " on" : ""}`} aria-label={label} value={f[key]} onChange={(e) => change({ [key]: key === "days" ? +e.target.value : e.target.value })}>
      <option value={key === "days" ? 0 : ""}>{label}</option>
      {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
    </select>);
  const toggle = (key, label) => <button type="button" className={`jobs-pill${f[key] ? " on" : ""}`} aria-pressed={f[key]} onClick={() => change({ [key]: !f[key] })}>{label}</button>;
  const uniq = (key) => [...new Set(jobs.map((j) => j[key]))].sort().map((v) => [v, v]);

  return (
    <div className="feed-page jobs-page">
      <FeedNav {...nav} current="Jobs" q={f.q} onSearch={(q) => change({ q })} onJobs={() => window.scrollTo(0, 0)} onClosing={() => change({ closing: true })} />

      <div className="jobs-filters" role="group" aria-label="Filters">
        <span className="jobs-select">{menu("days", "Date posted", [[1, "Past 24 hours"], [7, "Past week"], [30, "Past month"]])}</span>
        <button type="button" className="jobs-pill" aria-expanded={info === "easy"} onClick={() => explain("easy")}>Easy Apply</button>
        {toggle("network", "In my network")}
        <button type="button" className="jobs-pill" aria-expanded={info === "few"} onClick={() => explain("few")}>Under 10 applicants</button>
        <button type="button" className="jobs-pill" aria-expanded={f.more} onClick={() => setState((s) => ({ ...s, more: !s.more }))}>All filters</button>
        {FILTERS.some((k) => f[k] !== JOBS_START[k]) && <button type="button" className="jobs-reset" onClick={() => change(Object.fromEntries(FILTERS.map((k) => [k, JOBS_START[k]])))}>Reset</button>}
        {f.more && <div className="jobs-more">
          <span className="jobs-select">{menu("course", "Course", Object.entries(COURSES).map(([k, c]) => [k, c.name]))}</span>
          <span className="jobs-select">{menu("city", "City", uniq("city"))}</span>
          <span className="jobs-select">{menu("source", "Source", uniq("source"))}</span>
          {toggle("closing", "Closing soon")}
          {toggle("saved", "Saved")}
        </div>}
        {(info === "easy" || info === "few") && <p className="jobs-info" role="status">{info === "easy" ? "Your job sources don’t say which jobs offer Easy Apply" : "Your job sources don’t say how many people have applied"}, so the list is unchanged.</p>}
      </div>

      <div className="jobs-split">
        <section className="jobs-list" aria-label="Job openings">
          <div className="jobs-head">
            <h2>Jobs based on your preferences</h2>
            <p>{f.course ? COURSES[f.course].name : "Luminar Technolab course"} openings in {f.city || "all cities"}</p>
            <small>{list.length} {list.length === 1 ? "result" : "results"} · <button type="button" className="jobs-rank" aria-expanded={info === "rank"} onClick={() => explain("rank")}>How jobs are ranked <Icon name="help" size={15} /></button>{hidden > 0 && <> · <button type="button" onClick={() => change({ hidden: {} })}>Show {hidden} hidden</button></>}</small>
            {info === "rank" && <p className="jobs-info" role="status">Newest posted date first. No job here is promoted or paid for.</p>}
          </div>
          {list.slice(0, f.shown).map((j) => (
            <div key={j.url} className={`jobs-item${j.url === job.url ? " on" : ""}`}>
              <button type="button" className="jobs-open" aria-current={j.url === job.url ? "true" : undefined} onClick={() => pick(j.url)}>
                <Avatar name={j.company} sent={j.logo} />
                <span>
                  <b>{j.title}{marks[j.url]?.verified && <i title="Verified by you"><Icon name="checkCircle" size={14} /></i>}</b>
                  <span>{j.company}</span>
                  <span className="jobs-place">{j.city} ({j.source})</span>
                  <small>{ago(j.posted)}{soon(j) && <strong> · Closing soon</strong>}{marks[j.url]?.saved && " · Saved"}</small>
                </span>
              </button>
              <button type="button" className="jobs-hide" aria-label={`Hide ${j.title}`} title="Hide this job" onClick={() => setState((s) => ({ ...s, hidden: { ...s.hidden, [j.url]: true } }))}><Icon name="close" size={16} /></button>
            </div>))}
          {!list.length && <p className="jobs-none">{f.network && !network.size ? "No company is in your network yet. Verify a job to add its company." : "No openings match these filters."}</p>}
          {list.length > f.shown && <button type="button" className="pill more" onClick={() => setState((s) => ({ ...s, shown: s.shown + 25 }))}>Show more ({f.shown} of {list.length})</button>}
        </section>

        <section className="jobs-detail" ref={detail} aria-label="Job details">
          {!job ? <p className="jobs-none">Pick other filters to see a job here.</p> : <>
            <div className="jobs-company"><Avatar name={job.company} sent={job.logo} /><b>{job.company}</b></div>
            <h1>{job.title}</h1>
            <p className="jobs-meta">{job.city} · {ago(job.posted)} · Last date {nice(job.closing)}{soon(job) && <strong> · Closing soon</strong>}</p>
            <p className="jobs-meta">Listed on {job.source}</p>
            <div className="jobs-tags"><span>{level(job.title)}</span>{job.courses.map((c) => <span key={c}>✓ {COURSES[c]?.name}</span>)}</div>
            <div className="jobs-actions">
              <a className="jobs-apply" href={job.url} target="_blank" rel="noopener noreferrer">Apply<Icon name="external" size={15} /></a>
              <button type="button" className="pill" aria-pressed={!!m.saved} onClick={() => mark(job.url, { saved: !m.saved })}>{m.saved ? "Saved" : "Save"}</button>
              <button type="button" className="pill" aria-pressed={!!m.verified} onClick={() => verify(job)}>{m.verified ? "Verified ✓" : "Verify"}</button>
              {jobLink(job, { className: "jobs-full" }, "Full page and job post")}
            </div>

            <div className="jobs-card">
              <h3>This job matches {job.courses.length} {job.courses.length === 1 ? "course" : "courses"}</h3>
              {job.courses.map((c) => { const n = jobs.filter((j) => j.courses.includes(c)).length; return (
                <button key={c} type="button" onClick={() => change({ course: c })}><i style={{ background: COURSES[c]?.color }} />{COURSES[c]?.name}<small>{n} open {n === 1 ? "job" : "jobs"}</small></button>); })}
              <p>Courses are guessed from the job title and description. Check the requirements before sharing.</p>
            </div>

            <h2>About the job</h2>
            {about.text ? <p className="jobs-text">{about.text}</p>
              : about.loading ? <p className="jobs-meta" role="status">Loading the description from {job.source}…</p>
              : about.gone ? <p className="urgent" role="alert">{job.source} no longer has this job page, so it may be closed.</p>
              : about.failed ? <p className="jobs-meta">Could not load the description from {job.source}. Tap Apply to read it there.</p>
              : <p className="jobs-meta">No description has been collected for this job. Tap Apply to read it on the job site.</p>}

            <div className="jobs-card">
              <h3>More openings at {job.company}</h3>
              {others.slice(0, 6).map((j) => <button key={j.url} type="button" onClick={() => { change({ ...Object.fromEntries(FILTERS.map((k) => [k, JOBS_START[k]])), picked: j.url, hidden: {} }); }}>{j.title}<small>{ago(j.posted)}</small></button>)}
              {!others.length && <p>No other open jobs from this company in your list.</p>}
            </div>
          </>}
        </section>
      </div>
    </div>);
}
