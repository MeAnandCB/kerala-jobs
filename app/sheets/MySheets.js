// "My Sheets": the placement officer's sheets, kept like in Excel and turned into the monthly report.
import { useRef, useState } from "react";
import { COLUMNS, METRICS, cleanSheetChange, connectionChanges, followupColumns, linesOf, monthColour, monthName, monthShort, monthTitle, recordOf, shiftMonth } from "../../lib/sheets";
import { warnings } from "../../lib/report";
import { saveCsv } from "../../lib/csv";
import Icon from "../Icon";
import { day, useStored } from "../parts";
import Grid, { Blocks, newId } from "./Grid";
import Report from "./Report";
import GoogleSheet, { backupState } from "./GoogleSheet";
import Upload from "./Upload";
import { readCsv, readWorkbook } from "../../lib/excel";

const TABS = [
  ["connections", "Company connections & vacancies", "Company connections & Vacancy Sourced"],
  ["interviews", "Company & student interviews", "Company and Students Interviews"],
  ["followups", "Company updates & follow-up", "Monthly Company connections & Update"],
  ["placements", "Placements (individual)", "Detailed Placements Overview"],
  ["performance", "Targets & performance", "Month-wise Placement Performance"],
  ["report", "Monthly report (PPT)", ""],
];
const SKY = "#7c90cf";
const num = (v) => { const n = parseFloat(v); return Number.isFinite(n) ? n : null; };

export default function MySheets({ sheets, backup, say, verified }) {
  const { rows, change, cloud, unsent, loaded, retry } = sheets;
  const [tab, setTab] = useStored("kph-sheets-tab", "connections");
  const [picked, setPicked] = useState(""); // a month, "all", or "" before one is chosen
  const [added, setAdded] = useStored("kph-sheets-months", []);
  const [search, setSearch] = useState("");
  const file = useRef(null);
  const [adding, setAdding] = useState(false); // the form for a connection typed by hand
  const [upload, setUpload] = useState(null); // an Excel file waiting to be confirmed
  const [google, setGoogle] = useState(false); // the Google Sheet backup window
  const today = day().slice(0, 7);
  const months = [...new Set([...rows.map((r) => r.month), ...added, today])].sort();
  const withData = (sheet) => months.filter((m) => rows.some((r) => r.sheet === sheet && r.month === m)).pop();

  const sheet = tab === "report" ? "placements" : tab;
  const all = tab === "followups" ? "all" : "";
  let month = picked || all || withData(sheet) || today;
  if (tab === "report") month = picked && picked !== "all" ? picked : withData("placements") || withData("performance") || today;
  const title = TABS.find((t) => t[0] === tab)?.[2];
  const ready = loaded;

  // writes edits from a table; a new line goes to the end of its month
  function edit(kind, edits, into = month) {
    let last = Math.max(0, ...linesOf(rows, kind, into).map((l) => l.order));
    change(edits.map(({ line, id, cells }) => line ? { id: line.id, sheet: line.sheet, month: line.month, order: line.order, cells } : { id, sheet: kind, month: into, order: ++last, cells }));
  }
  // the one record a month has: its figures, or its report wording
  const record = (kind, m, cells) => ({ id: `${kind}-${m}`, sheet: kind, month: m, order: 1, cells });
  const remove = (line) => change([{ id: line.id, remove: true }]);

  const found = (l) => !search || Object.values(l.cells).join(" ").toLowerCase().includes(search.toLowerCase());
  const monthLines = month === "all" ? linesOf(rows, sheet) : linesOf(rows, sheet, month);
  const lines = monthLines.filter(found);

  // verified jobs whose company is not yet listed in the month they were verified
  const unlisted = ready ? connectionChanges(rows, verified).changes : [];
  function addVerified() {
    change(unlisted); setPicked("all");
    say(`${unlisted.length} verified ${unlisted.length === 1 ? "company" : "companies"} added`);
  }
  function addConnection(e) {
    e.preventDefault();
    const { month: into, ...cells } = Object.fromEntries(new FormData(e.target));
    if (!cells.company.trim()) return;
    edit("connections", [{ id: newId(), cells }], into);
    setAdding(false); setSearch(""); setPicked(into); say(`${cells.company} added to ${monthTitle(into)}`);
  }

  function addMonth() {
    const next = shiftMonth(months[months.length - 1], 1);
    setAdded([...added, next]); setPicked(next); say(`${monthTitle(next)} added`);
  }

  async function importFile(e) {
    const chosen = e.target.files[0]; e.target.value = "";
    if (!chosen) return;
    const kind = chosen.name.split(".").pop().toLowerCase();
    if (kind === "json") return importData(chosen);
    if (kind !== "xlsx" && kind !== "csv") return say("Choose an Excel .xlsx file or a CSV file. Save older .xls files as .xlsx first.");
    try {
      const worksheets = kind === "csv" ? [{ sheet: chosen.name.replace(/\.csv$/i, ""), data: readCsv(await chosen.text()) }]
        : await (await import("read-excel-file/browser")).default(chosen);
      const found = readWorkbook(worksheets, today);
      if (!found.lines.length) return say("No table with the headings of My Sheets was found in this file");
      setUpload({ ...found, name: chosen.name });
    } catch (error) { console.error(error); say("Could not read this file. Check that it opens in Excel."); }
  }
  function addUpload(changes, { added, updated, removed }) {
    const valid = changes.map(cleanSheetChange).filter(Boolean);
    change(valid); setUpload(null); setPicked("");
    say(`Excel added: ${added} new, ${updated} updated${removed ? `, ${removed} deleted` : ""}`);
    const first = valid.find((c) => c.sheet)?.sheet;
    if (first) setTab(first); // show what arrived
  }
  // a backup, or the data file made from earlier records: adds only what is not there yet
  async function importData(chosen) {
    try {
      const data = JSON.parse(await chosen.text());
      if (data.app !== "kph-my-sheets" || !Array.isArray(data.rows)) throw new Error();
      const have = new Set(rows.map((r) => r.id));
      const fresh = data.rows.map(cleanSheetChange).filter((c) => c && !c.remove && !have.has(c.id));
      if (!fresh.length) return say("Everything in this file is already here");
      change(fresh); setPicked(""); say(`${fresh.length} lines imported`);
    } catch { say("This is not a My Sheets data file"); }
  }
  function download() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: "kph-my-sheets", version: 1, rows })], { type: "application/json" }));
    a.download = `my-sheets-backup-${day()}.json`; a.click(); URL.revokeObjectURL(a.href);
  }
  function csv() {
    if (tab === "performance") return saveCsv(`performance-${day()}.csv`, [["Performance at a Glance", ...months.map(monthTitle)],
      ...[["target", "Target"], ...METRICS].map(([k, name]) => [name, ...months.map((m) => recordOf(rows, "performance", m)[k] || "")])]);
    const columns = COLUMNS[tab];
    saveCsv(`${tab}-${month}.csv`, [["Month", ...columns.map((c) => c.label || "Company")], ...lines.map((l) => [monthTitle(l.month), ...columns.map((c) => l.cells[c.key] || "")])]);
  }

  const [sheetDot, sheetLabel] = backupState(backup);

  const waiting = unsent ? ` ${unsent} waiting.` : "";
  const [dot, status] = {
    checking: ["", "Connecting to Firebase…"],
    off: ["warn", "Saved in this browser only. Firebase is not set up."],
    ok: unsent ? ["busy", "Saving to Firebase…"] : ["ok", "Saved to Firebase"],
    error: ["bad", `${cloud.note}. Retrying.${waiting}`],
  }[cloud.state];

  const monthBar = (everything) => (
    <div className="months" role="group" aria-label="Month">
      {everything && <button type="button" className={`tab${month === "all" ? " on" : ""}`} aria-pressed={month === "all"} onClick={() => setPicked("all")}>All months</button>}
      {months.map((m) => <button key={m} type="button" className={`tab month${month === m ? " on" : ""}`} aria-pressed={month === m} style={{ "--c": monthColour(m) }} onClick={() => setPicked(m)}>
        <i />{monthShort(m)}<b>{linesOf(rows, sheet, m).length}</b></button>)}
      <button type="button" className="tab add" onClick={addMonth}><Icon name="plus" size={12} />{monthName(shiftMonth(months[months.length - 1], 1))}</button>
      <label className="searchbox"><Icon name="search" size={14} /><input aria-label="Search this sheet" placeholder="Search this sheet" value={search} onChange={(e) => setSearch(e.target.value)} /></label>
    </div>);

  const banner = (name, note) => <div className="xl-title"><h2>{name}</h2><small>{note}</small></div>;

  // a table of lines: connections, placements, the interview list, and one month of follow-ups
  function list(kind) {
    const every = month === "all";
    const base = kind === "followups" && !every ? followupColumns(month, monthLines).map((c) => ({ ...c, colour: monthColour(month) }))
      : COLUMNS[kind].map((c) => ({ ...c, label: c.label || "Company", colour: SKY }));
    const columns = [
      ...(kind === "connections" ? [{ key: "sl", label: "SL No", width: 64, fixed: true, colour: SKY }] : []),
      ...(every ? [{ key: "monthName", label: kind === "placements" ? "Month" : "MONTH", width: 110, fixed: true, colour: SKY }] : []),
      ...base];
    const shown = lines.map((l) => ({ ...l, cells: { ...l.cells, monthName: monthName(l.month) } }));
    const original = (edits) => edit(kind, edits.map((e) => ({ ...e, line: e.line && rows.find((r) => r.id === e.line.id) })));
    return (<>
      <Grid key={kind + month} label={title} columns={columns} lines={shown} numbered="sl" onEdit={original} onDelete={remove} canAdd={ready && !every && !search} />
      {every ? <p className="note">To add lines, choose a month above.</p> : <p className="note">{lines.length} lines in {monthTitle(month)}. You can paste several rows copied from Excel or Google Sheets.</p>}
    </>);
  }

  // a table with one line per month, all showing figures of that month
  function byMonth(label, fields, extra) {
    const columns = [{ key: "period", label, width: 130, fixed: true, colour: SKY }, ...fields.map(([key, name, width = 130]) => ({ key, label: name, width, colour: SKY })), ...(extra ? [{ key: "achieved", label: "ACHIEVED", width: 110, fixed: true, colour: SKY }] : [])];
    const table = months.map((m) => { const p = recordOf(rows, "performance", m), goal = num(p.target), done = num(p.placements);
      return { id: m, cells: { ...p, period: monthName(m).toUpperCase() + (months[0].slice(0, 4) === months[months.length - 1].slice(0, 4) ? "" : " " + m.slice(0, 4)), achieved: goal && done !== null ? `${Math.round((done / goal) * 100)}%` : "" } }; });
    return <Grid label={label} columns={columns} lines={table} onEdit={(edits) => ready && change(edits.map(({ id, cells }) => record("performance", id, cells)))} />;
  }

  function performance() {
    const m = picked && picked !== "all" ? picked : withData("performance") || today, p = recordOf(rows, "performance", m);
    const goal = num(p.target), done = num(p.placements);
    const matrix = METRICS.map(([key, name]) => ({ id: key, cells: { metric: name, ...Object.fromEntries(months.map((x) => [x, recordOf(rows, "performance", x)[key] || ""])) } }));
    return (<>
      <div className="stats">
        <label className="stat pickmonth"><small>Month</small><select value={m} onChange={(e) => setPicked(e.target.value)}>{months.map((x) => <option key={x} value={x}>{monthTitle(x)}</option>)}</select></label>
        <div className="stat goal"><small>Placements against target</small><b>{done ?? "–"}<span>{goal ? ` / ${goal}` : ""}</span></b>
          {goal ? <i><em style={{ width: `${Math.min(100, ((done || 0) / goal) * 100)}%` }} className={done >= goal ? "met" : ""} /></i> : <small>Type a TARGET below to track it</small>}</div>
        {[["Paid", p.paid], ["Vacancies Sourced", p.vacancies], ["Companies Contacted", p.companiesContacted], ["Students Attended", p.studentsAttended]].map(([name, v]) => <div key={name} className="stat"><small>{name}</small><b>{v || "–"}</b></div>)}
      </div>
      {warnings(rows, m).map((w) => <p key={w} className="check"><Icon name="closing" size={14} />{w}</p>)}
      {banner("Month-wise Placement Performance", "Placements, paid and unpaid, with your monthly target")}
      {byMonth("PERIOD", [["target", "TARGET"], ["placements", "PLACEMENTS"], ["paid", "PAID"], ["unpaid", "UNPAID", 180]], true)}
      {banner("Performance at a Glance", "Each column is a month")}
      <Grid label="Performance at a Glance" onEdit={(edits) => ready && change(edits.flatMap(({ id, cells }) => Object.entries(cells).map(([x, v]) => record("performance", x, { [id]: v }))))}
        columns={[{ key: "metric", label: "Performance", width: 270, fixed: true, colour: SKY }, ...months.map((x) => ({ key: x, label: monthTitle(x), width: 140, colour: SKY }))]} lines={matrix} />
      <button type="button" className="btn more" onClick={addMonth}><Icon name="plus" />Add {monthTitle(shiftMonth(months[months.length - 1], 1))}</button>
    </>);
  }

  const side = () => {
    if (month !== "all") return list("followups");
    const blocks = months.map((m) => ({ month: m, colour: monthColour(m), lines: linesOf(rows, "followups", m).filter(found) }))
      .filter((b) => rows.some((r) => r.sheet === "followups" && r.month === b.month))
      .map((b) => ({ ...b, columns: followupColumns(b.month, linesOf(rows, "followups", b.month)) }));
    return blocks.length ? (<><Blocks blocks={blocks} onOpen={setPicked} onEdit={(edits) => edit("followups", edits)} />
      <p className="note">All months side by side, as in your sheet. Tap a month name to add lines to it.</p></>) : <p className="note">No follow-ups yet. Choose a month above and start typing.</p>;
  };

  return (<>
    <header className="topbar">
      <div className="heading"><h1>My Sheets</h1><small>Placement records and monthly report</small></div>
      <span className="rule" />
      <p className={`saved ${dot}`} role="status"><i />{status}</p>
      {cloud.state === "error" && <button type="button" className="btn" onClick={retry}>Retry now</button>}
      <div className="topbar-end">
        {tab !== "report" && <button type="button" className="btn" onClick={csv}><Icon name="download" />Download CSV</button>}
        <button type="button" className="btn" disabled={!ready || !rows.length} onClick={download}><Icon name="copy" />Download backup</button>
        <button type="button" className={`btn gs-open ${sheetDot}`} onClick={() => setGoogle(true)}>{sheetDot ? <i /> : <Icon name="sheet" />}{sheetLabel}</button>
        <button type="button" className="btn" disabled={!ready} onClick={() => file.current.click()}><Icon name="upload" />Upload Excel</button>
        <input ref={file} type="file" accept=".xlsx,.csv,.json" hidden onChange={importFile} />
      </div>
    </header>

    <div className="sheet-tabs" role="tablist" aria-label="Sheets">
      {TABS.map(([key, name]) => <button key={key} type="button" role="tab" aria-selected={tab === key} className={key === "report" ? "make" : undefined} onClick={() => { setTab(key); setSearch(""); setPicked((m) => (m === "all" ? "" : m)); }}>
        {key === "report" && <Icon name="slides" size={14} />}{name}</button>)}
    </div>

    {google && <GoogleSheet backup={backup} say={say} onClose={() => setGoogle(false)} />}
    {!ready ? <p className="note" role="status">{cloud.state === "error" ? "Your sheets could not be loaded." : "Loading your sheets…"}</p> : (<>
      {!rows.length && <div className="start"><Icon name="sheet" size={22} /><div><b>Your sheets are empty</b><small>Tap “Upload Excel” to bring in your sheet, or the my-sheets-data.json file with your earlier records. You can also just start typing.</small></div>
        <button type="button" className="btn dark" onClick={() => file.current.click()}>Upload Excel</button></div>}
      {tab === "connections" && <>{monthBar(true)}
        <div className="sheet-actions">
          <button type="button" className="btn dark" onClick={() => setAdding(true)}><Icon name="plus" />Add connection</button>
          {unlisted.length > 0 && <button type="button" className="btn" onClick={addVerified}><Icon name="checkCircle" />Add verified companies ({unlisted.length})</button>}
          <small>Verifying a job under Job Openings adds its company to that month.</small>
        </div>
        {banner(title, month === "all" ? "All months" : monthTitle(month))}{list("connections")}</>}
      {tab === "placements" && <>{monthBar(true)}{banner(title, month === "all" ? "All months" : monthTitle(month))}{list("placements")}</>}
      {tab === "followups" && <>{monthBar(true)}{banner(title, month === "all" ? "All months" : monthTitle(month))}{side()}</>}
      {tab === "interviews" && <>{banner("Monthly interview summary", "These figures also appear under Targets & performance")}
        {byMonth("MONTH", [["interviews", "Interviews Conducted (company-wise)", 270], ["studentsAttended", "Students Attended", 170], ["offline", "offline", 110], ["online", "online", 110]])}
        {monthBar(true)}{banner("Interview list", month === "all" ? "All months" : monthTitle(month))}{list("interviews")}</>}
      {tab === "performance" && performance()}
      {adding && <div className="overlay" onClick={(e) => e.target === e.currentTarget && setAdding(false)} onKeyDown={(e) => e.key === "Escape" && setAdding(false)}>
        <form className="modal fields" onSubmit={addConnection} role="dialog" aria-modal="true" aria-labelledby="connection-title">
          <h3 id="connection-title" className="full">Add a company connection</h3>
          <label className="full">COMPANY NAME<input name="company" required autoFocus list="known-companies" autoComplete="off" /></label>
          <datalist id="known-companies">{[...new Set(rows.map((r) => r.cells.company?.trim()).filter(Boolean))].sort().map((c) => <option key={c} value={c} />)}</datalist>
          <label className="full">TECHNOLOGY<input name="technology" placeholder="Role or technology" /></label>
          <label className="full">UPDATES<input name="updates" defaultValue="New connection" /></label>
          <label className="full">Month<select name="month" defaultValue={picked && picked !== "all" ? picked : today}>{months.map((m) => <option key={m} value={m}>{monthTitle(m)}</option>)}</select></label>
          <div className="choose full"><button type="button" className="btn" onClick={() => setAdding(false)}>Cancel</button><button className="btn dark">Add connection</button></div>
        </form></div>}
      {upload && <Upload upload={upload} rows={rows} today={today} onAdd={addUpload} onClose={() => setUpload(null)} />}
      {tab === "report" && <Report rows={rows} month={month} months={months} onMonth={setPicked} disabled={!ready} say={say} onWords={(cells) => change([record("report", month, cells)])} />}
    </>)}
  </>);
}
