import { useMemo, useState } from "react";
import { SECTIONS, buildReport, warnings } from "../../lib/report";
import { DESIGNS, designOf } from "../../lib/designs";
import { REPORT_FIELDS, monthTitle, recordOf, shiftMonth } from "../../lib/sheets";
import { download } from "../../lib/pptx";
import Icon from "../Icon";
import { day, useStored } from "../parts";
import Preview from "./Preview";
import Slide from "./Slide";

// The wording last used before this month, offered as a starting point
function earlier(rows, month) {
  for (let i = 1; i <= 12; i++) { const m = shiftMonth(month, -i), words = recordOf(rows, "report", m); if (REPORT_FIELDS.some(([k]) => words[k])) return [m, words]; }
  return [];
}

export default function Report({ rows, month, months, onMonth, onWords, disabled, say }) {
  const [skip, setSkip] = useStored("kph-report-skip", []);
  const [contacts, setContacts] = useStored("kph-report-contacts", true);
  const [chosen, setDesign] = useStored("kph-report-design", "classic");
  const [shown, setShown] = useState(null); // the slide open on the preview screen
  const [busy, setBusy] = useState(false);
  const words = recordOf(rows, "report", month);
  const [from, previous] = earlier(rows, month);
  const presenter = words.presenter ?? previous?.presenter ?? "";
  const design = designOf(chosen);
  const data = useMemo(() => presenter ? [...rows.filter((r) => r.id !== `report-${month}`),
    { id: `report-${month}`, sheet: "report", month, order: 1, cells: { ...words, presenter } }] : rows, [rows, month, presenter]);
  const { slides, available } = useMemo(() => buildReport(data, month, { skip, contacts, today: day(), design: design.key }), [data, month, skip, contacts, design]);
  // the title slide of every design, to choose from
  const covers = useMemo(() => DESIGNS.map((d) => buildReport(data, month, { today: day(), design: d.key }).slides[0]), [data, month]);
  const check = warnings(rows, month);
  const empty = REPORT_FIELDS.every(([k]) => !words[k]);

  async function save() {
    setBusy(true);
    const name = `Placement Performance Review - ${monthTitle(month)}${design.key === "classic" ? "" : ` (${design.name})`}.pptx`;
    try { await download(slides, name); say("Report downloaded. Look in your Downloads folder."); }
    catch (e) { console.error(e); say("Could not create the PowerPoint file. Reload the page and try again."); }
    setBusy(false);
  }

  const get = (
    <button type="button" className="btn accent" disabled={busy || disabled} onClick={save}>{busy ? <span className="spin" /> : <Icon name="download" />}{busy ? "Creating…" : "Download PPT"}</button>);

  return (
    <div className="report">
      <div className="report-form fields">
        <label className="full">Report month<select value={month} onChange={(e) => onMonth(e.target.value)}>{months.map((m) => <option key={m} value={m}>{monthTitle(m)}</option>)}</select></label>
        <label className="full">Review date<input type="date" disabled={disabled} value={words.reviewDate ?? day()} onChange={(e) => onWords({ reviewDate: e.target.value })} /></label>
        <label className="full">Presented by<input disabled={disabled} value={presenter} placeholder="Name - role - branch" onChange={(e) => onWords({ presenter: e.target.value })} /></label>
        {empty && previous && <button type="button" className="btn full" disabled={disabled} onClick={() => onWords({ ...previous, reviewDate: day() })}><Icon name="copy" />Start with the wording of {monthTitle(from)}</button>}
        {REPORT_FIELDS.map(([key, name, hint]) => <label key={key} className="full">{name}<textarea rows={4} disabled={disabled} placeholder={hint} value={words[key] ?? ""} onChange={(e) => onWords({ [key]: e.target.value })} /></label>)}
      </div>

      <div className="report-main">
        <div className="report-top">
          <div><h2>{monthTitle(month)} report</h2><small>{slides.length} slides · {design.name} · the PowerPoint file stays editable</small></div>
          <div className="report-do"><button type="button" className="btn" onClick={() => setShown(0)}><Icon name="eye" />Preview</button>{get}</div>
        </div>
        {check.length > 0 && <ul className="report-check" role="status">{check.map((v) => <li key={v}><Icon name="closing" size={14} />{v}</li>)}</ul>}
        <fieldset className="designs">
          <legend>Choose a template</legend>
          {DESIGNS.map((d, i) => (
            <label key={d.key} className="design">
              <input type="radio" name="design" className="sr" checked={d.key === design.key} onChange={() => setDesign(d.key)} />
              <Slide slide={covers[i]} label={`${d.name} title slide`} />
              <b>{d.key === design.key && <Icon name="check" size={13} />}{d.name}</b><small>{d.about}</small>
            </label>))}
        </fieldset>
        <div className="report-parts" role="group" aria-label="Slides to include">
          {SECTIONS.map(([key, name]) => { const has = available.has(key), on = has && !skip.includes(key); return (
            <button key={key} type="button" className={`tab${on ? " on" : ""}`} disabled={!has} aria-pressed={on} title={has ? undefined : "No data for this month yet"}
              onClick={() => setSkip(skip.includes(key) ? skip.filter((k) => k !== key) : [...skip, key])}>{on && <Icon name="check" size={12} />}{name}</button>); })}
          <label className="report-contact"><input type="checkbox" checked={contacts} onChange={(e) => setContacts(e.target.checked)} />Show students' contact numbers</label>
        </div>
        <ol className="slides">{slides.map((s, i) => <li key={i}>
          <button type="button" className="slide-open" title="Open in the preview screen" onClick={() => setShown(i)}><Slide slide={s} label={`Slide ${i + 1}: ${s.name}`} /></button>
          <small>{i + 1}. {s.name}</small></li>)}</ol>
      </div>
      {shown !== null && <Preview title={`${monthTitle(month)} report`} slides={slides} design={design.key} onDesign={setDesign} at={shown} onAt={setShown} action={get} onClose={() => setShown(null)} />}
    </div>);
}
