// Shows what an uploaded Excel file would change, and adds it only after that is confirmed.
import { useMemo, useState } from "react";
import { planImport } from "../../lib/excel";
import { monthTitle, shiftMonth } from "../../lib/sheets";
import { useEscape } from "../parts";
import { newId } from "./Grid";

const SHEETS = { connections: "Company connections", interviews: "Interviews", followups: "Updates & follow-up", placements: "Placements", performance: "Targets & performance" };

export default function Upload({ upload, rows, today, onAdd, onClose }) {
  const { name, lines, skipped } = upload;
  const [month, setMonth] = useState(today); // for tables whose month the file does not say
  const [removeMissing, setRemoveMissing] = useState(false);
  useEscape(onClose);
  const unsure = lines.filter((l) => !l.month);
  const { changes, summary, examples } = useMemo(() => planImport(rows, lines.map((l) => (l.month ? l : { ...l, month })), { removeMissing, newId }), [rows, lines, month, removeMissing]);
  const total = (key) => summary.reduce((n, s) => n + s[key], 0);
  const added = total("added"), updated = total("updated"), extra = total("extra"), nothing = !added && !updated && !(removeMissing && extra);

  return (
    <div className="overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal upload" role="dialog" aria-modal="true" aria-labelledby="upload-title">
        <div><h3 id="upload-title">Check before adding</h3><small>{name}</small></div>
        {unsure.length > 0 && <div className="fields"><label>The file does not say the month of {[...new Set(unsure.map((l) => SHEETS[l.sheet]))].join(" and ")}. Add to
          <select value={month} onChange={(e) => setMonth(e.target.value)}>{Array.from({ length: 14 }, (_, i) => shiftMonth(today, 1 - i)).map((m) => <option key={m} value={m}>{monthTitle(m)}</option>)}</select></label></div>}
        <div className="upload-table"><table>
          <thead><tr>{["Sheet", "Month", "New", "Updated", "No change", "Only on site"].map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>{summary.map((s) => <tr key={s.sheet + s.month}><td>{SHEETS[s.sheet]}</td><td>{monthTitle(s.month)}</td>
            <td>{s.added ? <b className="plus">+{s.added}</b> : 0}</td><td>{s.updated ? <b className="edit">{s.updated}</b> : 0}</td><td>{s.same}</td><td>{s.extra}</td></tr>)}</tbody>
        </table></div>
        {examples.length > 0 && <div><b>Values that will be replaced by the file</b><ul>{examples.map((v, i) => <li key={i}>{v}</li>)}</ul>{updated > examples.length && <small>and others</small>}</div>}
        {extra > 0 && <label className="upload-remove"><input type="checkbox" checked={removeMissing} onChange={(e) => setRemoveMissing(e.target.checked)} />
          Also delete the {extra} {extra === 1 ? "line" : "lines"} on the site that {extra === 1 ? "is" : "are"} not in this file, in these months</label>}
        {skipped.length > 0 && <p className="muted">Not read, because the headings were not recognised: {skipped.join(", ")}</p>}
        {nothing && <p role="status">Everything in this file is already on the site.</p>}
        <div className="choose"><button type="button" className="btn" onClick={onClose}>{nothing ? "Close" : "Cancel"}</button>
          <button type="button" className="btn dark" disabled={nothing} autoFocus onClick={() => onAdd(changes, { added, updated, removed: removeMissing ? extra : 0 })}>Add to My Sheets</button></div>
      </div>
    </div>);
}
