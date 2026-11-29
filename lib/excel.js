// Reads an uploaded Excel or CSV file laid out like the "My Sheets" tables, and works out what it would change.
//  - monthly company sheet: month blocks side by side (April | Technology | Status | May | …)
//  - or one table with the headings of a sheet, with the month in a MONTH column or in the worksheet's name
import { COLUMNS, METRICS, linesOf, monthTitle } from "./sheets.js";

const plain = (v) => String(v ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
const NAMES = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MONTH = /^(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sept|sep|oct|nov|dec)[\s.,'_-]*(?:(20\d\d|\d\d))?$/i;

// "2026-10" for "October", "Oct 26" or a date. Without a year, it is the latest such month that is not far ahead.
export function monthOf(value, today) {
  if (value instanceof Date) return Number.isNaN(+value) ? null : value.toISOString().slice(0, 7);
  const [, name, year] = String(value ?? "").trim().match(MONTH) || [];
  if (!name) return null;
  const m = NAMES.indexOf(name.slice(0, 3).toLowerCase()) + 1, [now, current] = today.split("-").map(Number);
  const y = year ? (year.length === 2 ? 2000 + Number(year) : Number(year)) : m > current + 1 ? now - 1 : now;
  return `${y}-${String(m).padStart(2, "0")}`;
}

const text = (v) => v instanceof Date ? v.toISOString().slice(0, 10) : String(v ?? "").replace(/\r\n?/g, "\n").trim().replace(/^'(?=[=+\-@])/, "");

export function readCsv(source) {
  const rows = [[""]];
  let quoted = false;
  const s = source.replace(/^﻿/, "");
  for (let i = 0; i < s.length; i++) {
    const ch = s[i], row = rows[rows.length - 1], last = row.length - 1;
    if (quoted) { if (ch === '"' && s[i + 1] === '"') { row[last] += '"'; i++; } else if (ch === '"') quoted = false; else row[last] += ch; }
    else if (ch === '"' && !row[last]) quoted = true;
    else if (ch === ",") row.push("");
    else if (ch === "\n") rows.push([""]);
    else if (ch !== "\r") row[last] += ch;
  }
  return rows;
}

// Headings of the single tables. The first ones listed must be present for a table to be recognised.
const TABLES = [
  { sheet: "connections", need: ["company", "updates"], heads: { company: ["companyname", "company"], technology: ["technology"], updates: ["updates", "update"] } },
  { sheet: "interviews", need: ["company", "student"], heads: { date: ["date"], company: ["companyname", "company"], technology: ["technology"], student: ["studentname", "student"], course: ["course"], mode: ["mode"], result: ["result"] } },
  { sheet: "placements", need: ["name", "course", "company"], heads: { name: ["name", "studentname"], course: ["course"], company: ["company", "companyname"], designation: ["designation"], batch: ["batch"], trainer: ["trainer"], contact: ["contactnumber", "contact", "phone"], branch: ["branch"] } },
  { sheet: "followups", need: ["company", "status"], heads: { company: ["company", "companyname"], technology: ["technology"], status: ["status"] } },
];
const FIGURES = { target: ["target"], placements: ["placements", "placementsdone"], paid: ["paid"], unpaid: ["unpaid"] };
const METRIC_KEYS = new Map([["target", "target"], ...METRICS.map(([key, name]) => [plain(name), key]), ["interviewsconducted", "interviews"], ["placementdone", "placements"]]);

function monthBlocks(data, top, today) {
  const head = data[top].map(plain);
  const starts = data[top].map((v, i) => [monthOf(text(v), today), i]).filter(([m]) => m);
  const blocks = starts.map(([month, at], n) => {
    const end = starts[n + 1]?.[1] ?? head.length, find = (name) => head.findIndex((h, i) => i > at && i < end && h === name);
    return { month, at, technology: find("technology"), status: find("status") };
  }).filter((b) => b.status > 0);
  if (!blocks.length) return null;
  return blocks.flatMap(({ month, at, technology, status }) => {
    let order = 0;
    return data.slice(top + 1).flatMap((row) => {
      const cells = { company: text(row[at]), ...(technology > 0 && { technology: text(row[technology]) }), status: text(row[status]) };
      return Object.values(cells).some(Boolean) ? [{ sheet: "followups", month, order: ++order, cells }] : [];
    });
  });
}

function glance(data, top, today) {
  const head = data[top];
  if (!plain(head[0]).startsWith("performance")) return null;
  const months = head.map((v, i) => [monthOf(text(v), today), i]).filter(([m]) => m);
  if (!months.length) return null;
  return months.map(([month, i]) => ({ sheet: "performance", month, order: 1, cells: Object.fromEntries(data.slice(top + 1)
    .map((row) => [METRIC_KEYS.get(plain(row[0])), text(row[i])]).filter(([key, v]) => key && v)) })).filter((l) => Object.keys(l.cells).length);
}

function table(data, top, today, fallback) {
  const head = data[top].map(plain), column = (names) => head.findIndex((h) => names.includes(h));
  // the month-wise figures: one line per month
  const period = column(["period", "month"]);
  if (period >= 0 && column(FIGURES.placements) >= 0) {
    return data.slice(top + 1).flatMap((row) => {
      const month = monthOf(row[period] instanceof Date ? row[period] : text(row[period]), today);
      const cells = Object.fromEntries(Object.entries(FIGURES).map(([key, names]) => [key, text(row[column(names)])]).filter(([, v]) => v));
      return month && Object.keys(cells).length ? [{ sheet: "performance", month, order: 1, cells }] : [];
    });
  }
  const kind = TABLES.find((t) => t.need.every((key) => column(t.heads[key]) >= 0));
  if (!kind) return null;
  const columns = Object.entries(kind.heads).map(([key, names]) => [key, column(names)]).filter(([, i]) => i >= 0);
  const monthAt = column(["month"]), count = {};
  return data.slice(top + 1).flatMap((row) => {
    const cells = Object.fromEntries(columns.map(([key, i]) => [key, text(row[i])]));
    if (!Object.values(cells).some(Boolean) || columns.every(([, i]) => plain(row[i]) === head[i])) return []; // empty, or the headings again
    // the month: its own column, else an interview's date, else the worksheet's name
    const dated = kind.sheet === "interviews" && /^20\d\d-\d\d-\d\d$/.test(cells.date) ? cells.date.slice(0, 7) : null;
    const month = (monthAt >= 0 && monthOf(row[monthAt] instanceof Date ? row[monthAt] : text(row[monthAt]), today)) || dated || fallback;
    count[month] = (count[month] || 0) + 1;
    return [{ sheet: kind.sheet, month, order: count[month], cells }];
  });
}

// worksheets: [{ sheet: "name", data: [[cell, …], …] }]. Lines whose month the file does not say have month null.
export function readWorkbook(worksheets, today) {
  const lines = [], skipped = [];
  for (const { sheet: name, data } of worksheets) {
    let found = null;
    // headings may sit below a title, so the first rows are each tried
    for (let top = 0; top < Math.min(8, data.length) && !found?.length; top++) {
      found = glance(data, top, today) || monthBlocks(data, top, today) || table(data, top, today, monthOf(name, today));
    }
    if (found?.length) lines.push(...found);
    else if (data.some((row) => row.some((v) => text(v)))) skipped.push(name);
  }
  return { lines, skipped };
}

// what makes two lines "the same one": first all of these, then the first alone
const KEYS = { followups: ["company", "technology"], connections: ["company", "technology"], placements: ["name", "company"], interviews: ["student", "company", "date"] };

// Compares the file with what is on the site. Returns the changes to save and a summary for each sheet and month.
// A line in the file updates its match; empty cells in the file never erase anything.
export function planImport(rows, lines, { removeMissing = false, newId }) {
  const changes = [], summary = [], examples = [], used = new Set(rows.map((r) => r.id));
  const groups = new Map();
  for (const line of lines) { const key = line.sheet + " " + line.month; if (!groups.has(key)) groups.set(key, []); groups.get(key).push(line); }
  const differences = (old, cells) => Object.fromEntries(Object.entries(cells).filter(([k, v]) => v && v !== (old[k] ?? "").trim()));
  const label = (sheet, key) => key === "target" ? "Target" : sheet === "performance" ? METRICS.find(([k]) => k === key)?.[1] : COLUMNS[sheet].find((c) => c.key === key)?.label || "Company";

  for (const group of groups.values()) {
    const { sheet, month } = group[0], count = { sheet, month, added: 0, updated: 0, same: 0, extra: 0 };
    const note = (who, old, changed) => { for (const [k, v] of Object.entries(changed)) if (old[k] && examples.length < 6) examples.push(`${who}, ${monthTitle(month)}: ${label(sheet, k)} "${old[k]}" → "${v}"`); };
    if (sheet === "performance") {
      const id = `performance-${month}`, old = rows.find((r) => r.id === id)?.cells, cells = Object.assign({}, ...group.map((l) => l.cells));
      const changed = differences(old || {}, cells);
      if (Object.keys(changed).length) { changes.push({ id, sheet, month, order: 1, cells: changed }); count[old ? "updated" : "added"]++; note("Figures", old || {}, changed); }
      else count.same++;
    } else {
      const free = linesOf(rows, sheet, month), match = new Map(), primary = KEYS[sheet][0];
      const key = (cells, size) => KEYS[sheet].slice(0, size).map((k) => plain(cells[k])).join("|");
      const unchanged = (r, line) => !Object.keys(differences(r.cells, line.cells)).length;
      // identical lines are paired first, then those with the same key, then those with the same company or name
      for (const fits of [
        (r, line) => unchanged(r, line) && key(r.cells, 3) === key(line.cells, 3),
        (r, line) => plain(line.cells[primary]) && key(r.cells, 3) === key(line.cells, 3),
        (r, line) => plain(line.cells[primary]) && key(r.cells, 1) === key(line.cells, 1),
      ]) {
        for (const line of group) {
          if (match.has(line)) continue;
          const at = free.findIndex((r) => fits(r, line));
          if (at >= 0) match.set(line, free.splice(at, 1)[0]);
        }
      }
      group.forEach((line, i) => {
        const old = match.get(line), order = i + 1;
        if (old) {
          const changed = differences(old.cells, line.cells), edited = Object.keys(changed).length > 0;
          count[edited ? "updated" : "same"]++; note(old.cells[KEYS[sheet][0]], old.cells, changed);
          // the lines take the order they have in the file
          if (edited || old.order !== order) changes.push({ id: old.id, sheet, month, order, cells: edited ? changed : { [KEYS[sheet][0]]: old.cells[KEYS[sheet][0]] ?? "" } });
        } else {
          // the same numbering as the import data file, so the two never add a line twice
          let id = `${sheet}-${month}-${String(order).padStart(3, "0")}`;
          if (used.has(id)) id = newId();
          used.add(id); count.added++;
          changes.push({ id, sheet, month, order, cells: line.cells });
        }
      });
      count.extra = free.length;
      free.forEach((r, i) => {
        if (removeMissing) changes.push({ id: r.id, remove: true });
        else if (r.order !== group.length + i + 1) changes.push({ id: r.id, sheet, month, order: group.length + i + 1, cells: { [KEYS[sheet][0]]: r.cells[KEYS[sheet][0]] ?? "" } });
      });
    }
    summary.push(count);
  }
  summary.sort((a, b) => a.sheet.localeCompare(b.sheet) || a.month.localeCompare(b.month));
  return { changes, summary, examples };
}
