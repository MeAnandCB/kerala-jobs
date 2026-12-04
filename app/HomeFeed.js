// The Home page: the open jobs laid out as a social-network feed (top bar, profile, posts, side lists).
import { useEffect, useRef, useState } from "react";
import { COURSES, level } from "../lib/courses";
import FeedNav from "./FeedNav";
import Icon from "./Icon";
import PostBar from "./PostBar";
import { FACES } from "./faces";
import { Avatar, day, isNew, nice, soon } from "./parts";
import { SAMPLE_PEOPLE, SAMPLE_POSTS } from "./sample-posts";

const ago = (v) => {
  if (v === "NA") return "Date not stated";
  const n = Math.round((Date.parse(day()) - Date.parse(v)) / 86400000);
  return n <= 0 ? "Today" : n === 1 ? "1 day ago" : n < 30 ? `${n} days ago` : nice(v);
};
const byPosted = (a, b) => (b.posted === "NA" ? "" : b.posted).localeCompare(a.posted === "NA" ? "" : a.posted);
const top = (jobs, key) => Object.entries(jobs.reduce((o, j) => ((o[j[key]] = (o[j[key]] || 0) + 1), o), {})).sort((a, b) => b[1] - a[1]).slice(0, 5);

// sample numbers: the app does not count views
const VIEWS = [["viewers", "Profile viewers", 28], ["impressions", "Post impressions", 3]];

export default function HomeFeed({ menuOpen, onMenu, jobs, marks, mark, verify, jobLink, tap, goView, openSheets, onJobs, onAdd, onExport, onFetch, busy, progress }) {
  const [q, setQ] = useState("");
  const [course, setCourse] = useState("");
  const [shown, setShown] = useState(20);
  const [liked, setLiked] = useState({}); // sample likes and follows last until the page is left
  const [following, setFollowing] = useState({});
  const [hidden, setHidden] = useState({}); // announcements closed until the page is left
  const [detail, setDetail] = useState(""); // which of the two figures is opened
  // Each side column scrolls with the page until its last box is in view, then stays there while the posts go on
  const cols = useRef(null);
  useEffect(() => {
    const sides = [...cols.current.querySelectorAll(":scope > aside")];
    const place = () => {
      const under = cols.current.previousElementSibling.offsetHeight + 12; // just below the top bar
      sides.forEach((side) => { side.style.top = `${Math.min(under, window.innerHeight - side.offsetHeight - 12)}px`; });
    };
    const watch = new ResizeObserver(place);
    sides.forEach((side) => watch.observe(side));
    addEventListener("resize", place); place();
    return () => { watch.disconnect(); removeEventListener("resize", place); };
  }, []);
  const pick = (c) => { setCourse(c); setShown(20); };
  const feed = jobs.filter((j) => (!course || j.courses.includes(course)) && `${j.title} ${j.company} ${j.city}`.toLowerCase().includes(q.toLowerCase())).sort(byPosted);
  const count = {
    open: jobs.length, new: jobs.filter(isNew).length, closing: jobs.filter(soon).length,
    verified: jobs.filter((j) => marks[j.url]?.verified).length, saved: jobs.filter((j) => marks[j.url]?.saved).length,
  };
  const closing = jobs.filter(soon).sort((a, b) => a.closing.localeCompare(b.closing)).slice(0, 5);
  const samples = !q && !course; // searching or picking a course shows jobs only
  const sample = (p) => (
    <article key={p.id} className="box post sample">
      <header>
        <Avatar name={p.name} src={FACES[p.name]} />
        <div><b>{p.name}</b><small>📍 {p.place} · {p.about}</small><small>{p.when} · <span className="sample-tag">Sample</span></small></div>
      </header>
      <p className="body">{p.text}</p>
      <p className="hash">{p.tags.map((t) => <span key={t}>#{t}</span>)}</p>
      <figure className="photo" onDoubleClick={() => setLiked({ ...liked, [p.id]: true })}>
        <img src={p.image.src} alt={p.image.alt} loading="lazy" referrerPolicy="no-referrer" />
        <figcaption><a href={p.image.page} target="_blank" rel="noopener noreferrer">Photo: {p.image.by} · {p.image.licence}</a></figcaption>
      </figure>
      <PostBar id={p.id} likes={p.likes} comments={p.comments} liked={liked[p.id]} onLike={() => setLiked({ ...liked, [p.id]: !liked[p.id] })} text={p.text} />
    </article>);
  const toTop = () => window.scrollTo(0, 0);
  const show = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "center" });
  // the app's own announcements, mixed into the feed
  const promos = [
    { id: "fetch", title: "Find fresh openings today", text: "Pull the latest jobs from every connected source and match them to your courses.", button: busy ? `Fetching… ${progress}` : "Fetch live jobs", go: onFetch },
    { id: "closing", title: "Don’t miss a last date", text: "See the jobs closing in the next 3 days and share them with students in time.", button: "View closing jobs", go: () => goView("closing") },
    { id: "sheets", title: "Keep placements on track", text: "Record placements and prepare the monthly report in My Sheets.", button: "Open My Sheets", go: openSheets },
  ];
  const promo = (p) => !hidden[p.id] && (
    <article key={"promo-" + p.id} className="box promo">
      <div className="promo-body">
        <small className="promo-brand">Placement Hub</small>
        <h3>{p.title}</h3>
        <p>{p.text}</p>
        <button type="button" onClick={p.go} disabled={p.id === "fetch" && busy}>{p.button}</button>
      </div>
      <div className="promo-art">
        <button type="button" aria-label={`Hide: ${p.title}`} title="Hide this card" onClick={() => setHidden({ ...hidden, [p.id]: true })}><Icon name="close" size={14} /></button>
        <img src={`/promo-${p.id}.svg`} alt="" />
      </div>
    </article>);

  return (
    <div className="feed-page">
      <FeedNav current="Home" menuOpen={menuOpen} onMenu={onMenu} q={q} onSearch={(v) => { setQ(v); setShown(20); }} closing={count.closing}
        onHome={toTop} onNetwork={() => show("feed-people")} onJobs={onJobs} onNotifications={() => goView("closing")}
        onMe={() => { toTop(); show("feed-profile"); }} onSheets={openSheets} onClosing={() => goView("closing")} />

      <div className="feed-cols" ref={cols}>
        <aside className="feed-left">
          <section id="feed-profile" className="box profile">
            <div className="cover" />
            <img className="profile-pic" src="/profile.jpg?v=2" alt="Profile photo" />
            <h2>Bletty Biju <span className="pronouns">She/Her</span></h2>
            <p className="headline">HR @ Luminar Technolab | HR Professional | Talent Acquisition &amp; People Management Enthusiast | Placement Coordinator | IT Recruiter</p>
            <p>Nirmala College, Muvattupuzha - 686 661</p>
            <p>Ernakulam, Kerala, India</p>
            <p className="connections">500+ connections</p>
            <a className="employer" href="https://www.luminartechnolab.com/" target="_blank" rel="noopener noreferrer"><img src="/luminar.png" alt="" />Luminar Technolab</a>
          </section>
          <section className="box views">
            {VIEWS.map(([key, name, n]) => (
              <div key={key}>
                <button type="button" aria-expanded={detail === key} onClick={() => setDetail(detail === key ? "" : key)}><span>{name}</span><b>{n}</b></button>
                {detail === key && <ul>
                  <li><span className="sample-tag">Sample</span></li>
                  {key === "viewers" ? SAMPLE_PEOPLE.map(([who, about]) => <li key={who}><Avatar name={who} src={FACES[who]} /><div><b>{who}</b><small>{about}</small></div></li>)
                    : SAMPLE_POSTS.slice(0, n).map((p) => <li key={p.id}><div><b>{p.name}</b><small>{p.text.split(String.fromCharCode(10))[0]}</small></div></li>)}
                  {key === "viewers" && <li><small>and {n - SAMPLE_PEOPLE.length} others</small></li>}
                </ul>}
              </div>))}
          </section>
          <section className="box menu-box">
            <div className="activity"><span>Activity</span><b>5</b></div>
            <div className="grow">
              <small>Grow your business faster</small>
              <button type="button" title="Not available yet"><i className="premium" />Try Premium Page</button>
              <button type="button" onClick={onAdd}><Icon name="target" size={18} />Advertise a job</button>
            </div>
          </section>
          <section className="box menu-box shortcuts">
            <button type="button" onClick={() => goView("saved")}><Icon name="bookmark" size={18} />Saved items</button>
            {[["people", "Groups"], ["news", "Newsletters"], ["calendar", "Events"]].map(([icon, name]) => <button key={name} type="button" title="Not available yet"><Icon name={icon} size={18} />{name}</button>)}
          </section>
        </aside>

        <div className="feed-main">
          <section className="box composer">
            <div className="composer-top"><img className="profile-pic small" src="/profile.jpg?v=2" alt="" /><button type="button" onClick={onAdd}>Add a job opening</button></div>
            <div className="actions">
              <button type="button" onClick={onFetch} disabled={busy}><span className="c-blue"><Icon name="refresh" size={18} /></span>{busy ? `Fetching… ${progress}` : "Fetch live jobs"}</button>
              <button type="button" onClick={onExport}><span className="c-green"><Icon name="download" size={18} /></span>Export CSV</button>
              <button type="button" onClick={openSheets}><span className="c-orange"><Icon name="sheet" size={18} /></span>My Sheets</button>
            </div>
          </section>
          <div className="divider"><span>{feed.length} openings · newest first{course && <> · #{COURSES[course].name} <button type="button" className="link" onClick={() => pick("")}>Show all</button></>}</span></div>

          {feed.slice(0, shown).flatMap((j, i) => { const m = marks[j.url] || {}; const post = (
            <article key={j.url} className="box post" onClick={tap(j.url)}>
              <header>
                <Avatar name={j.company} sent={j.logo} />
                <div><b>{j.company}</b><small>{j.city} · {j.source}</small><small>{ago(j.posted)}{soon(j) && <strong> · Closing soon</strong>}</small></div>
              </header>
              <p>We’re hiring: <b>{j.title}</b></p>
              {j.description && <p className="snippet">{j.description}</p>}
              <p className="hash">{j.courses.map((c) => <button key={c} type="button" onClick={() => pick(c)}>#{COURSES[c]?.name.replace(/[^\p{L}\p{N}]+/gu, "")}</button>)}</p>
              <div className="job-box">
                <span className="job-icon"><Icon name="briefcase" size={22} /></span>
                <div><b>{jobLink(j)}</b><small>{level(j.title)} · Last date {nice(j.closing)}</small>
                  <span className="job-tools">
                    <button type="button" className={m.saved ? "on" : ""} aria-pressed={!!m.saved} onClick={() => mark(j.url, { saved: !m.saved })}><Icon name={m.saved ? "starFill" : "star"} size={13} />{m.saved ? "Saved" : "Save"}</button>
                    <button type="button" className={m.verified ? "on" : ""} aria-pressed={!!m.verified} onClick={() => verify(j)}><Icon name="checkCircle" size={13} />{m.verified ? "Verified" : "Verify"}</button>
                    <a href={j.url} target="_blank" rel="noopener noreferrer"><Icon name="external" size={13} />Apply</a>
                  </span>
                </div>
                {jobLink(j, { className: "pill" }, "View job")}
              </div>
              <PostBar id={j.url} liked={liked[j.url]} onLike={() => setLiked({ ...liked, [j.url]: !liked[j.url] })} text={`${j.title} · ${j.company}, ${j.city} ${j.url}`} />
            </article>);
            // one sample post before every other job
            const extra = samples && i % 2 === 0 ? SAMPLE_POSTS[i / 2] : null;
            // an announcement after the 2nd, 6th and 10th job
            const ad = samples && i % 4 === 1 ? promos[(i - 1) / 4] : null;
            return [extra && sample(extra), post, ad && promo(ad)].filter(Boolean); })}
          {!feed.length && <section className="box post"><p>No openings match your search.</p></section>}
          {feed.length > shown && <button type="button" className="pill more" onClick={() => setShown(shown + 20)}>Show more jobs</button>}
        </div>

        <aside className="feed-right">
          <section id="feed-people" className="box list">
            <h3>People you may know <span className="sample-tag">Sample</span></h3>
            {SAMPLE_PEOPLE.map(([name, about]) => (
              <div key={name} className="company"><Avatar name={name} src={FACES[name]} /><div><b>{name}</b><small>{about}</small>
                <button type="button" className="pill follow" aria-pressed={!!following[name]} onClick={() => setFollowing({ ...following, [name]: !following[name] })}>{following[name] ? "✓ Following" : "+ Follow"}</button></div></div>))}
          </section>
          <section className="box list">
            <h3>Closing soon</h3>
            {closing.map((j) => <div key={j.url} className="company"><Avatar name={j.company} sent={j.logo} /><div>{jobLink(j)}<small>{j.company} · {nice(j.closing)}</small></div></div>)}
            {!closing.length && <small>Nothing closes in the next 3 days.</small>}
            <button type="button" className="link" onClick={() => goView("closing")}>Show all →</button>
          </section>
          <section className="box list">
            <h3>Top companies hiring</h3>
            {top(jobs, "company").map(([name, n]) => (
              <div key={name} className="company"><Avatar name={name} sent={jobs.find((j) => j.company === name && j.logo)?.logo} /><div><b>{name}</b><small>{n} open {n === 1 ? "job" : "jobs"}</small></div></div>))}
          </section>
          <section className="box list">
            <h3>Top cities</h3>
            {top(jobs, "city").map(([name, n]) => <div key={name} className="city"><span>{name}</span><b>{n}</b></div>)}
          </section>
        </aside>
      </div>
    </div>);
}
