// Display pieces of the page. They live outside the page component so that typing in a card never rebuilds it.
import { useEffect, useState } from "react";
import Icon from "./Icon";
import LOGOS from "../data/logos.json";

// A value that is remembered in this browser
export function useStored(key, initial) {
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

export const day = (offset = 0) => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); d.setDate(d.getDate() + offset); return d.toISOString().slice(0, 10); };
export const nice = (v) => v === "NA" ? "NA" : new Date(v + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" });

export const isNew = (j) => j.posted !== "NA" && j.posted >= day(-2);
export const soon = (j) => j.closing !== "NA" && j.closing <= day(3);
const ended = (j) => j.closing !== "NA" && j.closing < day();

// What a card's colour means. A job shows the first one that applies, in this order.
export const STATUS = {
  closed: ["Closed", "The last date has passed"],
  closing: ["Closing soon", "The last date is within 3 days"],
  verified: ["Verified", "You marked it as checked"],
  new: ["New", "Posted within the last 3 days"],
  open: ["Open", "Every other open job"],
};
export const statusOf = (j, mark) => ended(j) ? "closed" : soon(j) ? "closing" : mark.verified ? "verified" : isNew(j) ? "new" : "open";

export const Status = ({ id }) => <span className={`status ${id}`}><Icon name={id} size={14} />{STATUS[id][0]}</span>;

// How much of the time between the posted date and the last date has gone, from 0 to 1
function elapsed(j) {
  if (j.posted === "NA" || j.closing === "NA") return null;
  const span = Date.parse(j.closing) - Date.parse(j.posted);
  return span > 0 ? Math.min(1, Math.max(0, (Date.parse(day()) - Date.parse(j.posted)) / span)) : 1;
}

export function Timeline({ job, format = nice }) {
  const done = elapsed(job);
  return (
    <div className="timeline">
      <div className="dates"><span>Posted {format(job.posted)}</span><span>Last date {format(job.closing)}</span></div>
      <div className={`track${done === null ? " unknown" : done === 1 ? " done" : ""}`} style={{ "--done": done || 0 }} aria-hidden="true"><i /><em /><i /></div>
    </div>);
}

// A company shows its own logo: from its IT park listing (data/logos.json) or from the live job source. Without
// one, or if the picture cannot load, a grey building stands in.
// "Acme Pvt. Ltd." and "ACME" are one company
export const companyKey = (name) => name.toLowerCase().replace(/\b(private|pvt|limited|ltd|llp|inc|llc)\b/g, "").replace(/[^\p{L}\p{N}]/gu, "");
const SAVED = new Map(Object.keys(LOGOS).map((name) => [companyKey(name), name]));
export function Avatar({ name, src, sent }) { // sent: the logo address a live job source gave
  const [broken, setBroken] = useState(null); // the logo address that failed to load
  const saved = SAVED.get(companyKey(name));
  const logo = saved ? "/api/logo?name=" + encodeURIComponent(saved) : sent;
  if (src) return <img className="avatar" src={src} alt="" loading="lazy" referrerPolicy="no-referrer" />;
  // a picture can fail before the page is ready to hear about it, so a finished, empty one counts as failed too
  if (logo && logo !== broken) return <img className="avatar real" src={logo} alt="" title={name} referrerPolicy="no-referrer"
    onError={() => setBroken(logo)} ref={(el) => { if (el?.complete && !el.naturalWidth) setBroken(logo); }} />;
  return (
    <span className="avatar none" aria-hidden="true">
      <svg viewBox="0 0 48 48"><path fill="#e9e5df" d="M0 0h48v48H0z" /><path fill="#9db3c8" d="M18 11h21v37H18z" /><path fill="#56687a" d="M6 26h21v22H6z" /><path fill="#788fa5" d="M18 26h9v22h-9z" /></svg>
    </span>);
}

// A filter pill. The real drop-down lies invisibly over it, so it works like any other select.
// `on` colours it, to show that it has been changed from its starting value.
export function Chip({ icon, label, value, options, onChange, on, className = "" }) {
  const current = options.find(([v]) => String(v) === String(value))?.[1];
  // A tapped chip gets no focus ring, so only the colour marks filters. Keyboard users still see the ring.
  return (
    <label className={`chip ${className}${on ? " on" : ""}`} onPointerDown={(e) => { e.currentTarget.dataset.tapped = "true"; }} onBlur={(e) => { delete e.currentTarget.dataset.tapped; }}>
      <Icon name={icon} size={14} /><b>{label}:</b><span>{current}</span>
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
      </select>
    </label>);
}

// A side menu button. Collapsed, it shows the icon and badge. Expanded, it shows the icon, name and full count.
export const RailButton = ({ icon, label, name, count, active, on, badge, expanded, onClick }) => (
  <button type="button" className={on ? "on" : undefined} data-tip={label} aria-label={label} aria-current={active ? "true" : undefined} aria-expanded={expanded} onClick={onClick}>
    <Icon name={icon} size={19} />
    {name && <span className="rail-name">{name}</span>}
    {count !== undefined && <span className={`rail-count${badge > 0 ? " alert" : ""}`}>{count}</span>}
    {badge > 0 && <span className="badge">{badge > 99 ? "99+" : badge}</span>}
  </button>);

export function useEscape(close) {
  useEffect(() => {
    const key = (e) => e.key === "Escape" && close();
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [close]);
}

export function Drawer({ title, onClose, children }) {
  useEscape(onClose);
  return (
    <div className="scrim" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <section className="drawer" role="dialog" aria-modal="true" aria-label={title}>
        <header><h2>{title}</h2><button type="button" className="tool" aria-label="Close" onClick={onClose} autoFocus><Icon name="close" size={14} /></button></header>
        {children}
      </section>
    </div>);
}
