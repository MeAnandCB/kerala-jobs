// Writes the backup tabs into a Google Sheet. Runs only on the server, signed in as the Firebase service account,
// so the sheet has to be shared with that account as Editor.
import { createHash } from "node:crypto";
import { OLD_PREFIX } from "./backup.js";

const API = "https://sheets.googleapis.com/v4/spreadsheets/";

// A spreadsheet's link, or its ID on its own
export function sheetId(link) {
  const value = String(link ?? "").trim();
  const id = value.match(/^https:\/\/docs\.google\.com\/spreadsheets\/(?:u\/\d+\/)?d\/([A-Za-z0-9_-]+)/)?.[1] || value;
  return /^[A-Za-z0-9_-]{25,100}$/.test(id) ? id : null;
}

export class SheetProblem extends Error {
  constructor(code, message, link) { super(message); this.code = code; this.link = link; }
}

// Every request to Google has a time limit, and how long it took is written to the server log
async function timed(name, seconds, run) {
  const start = Date.now();
  try { return await run(AbortSignal.timeout(seconds * 1000)); }
  catch (e) {
    if (e.name === "TimeoutError" || e.name === "AbortError") throw new SheetProblem("slow", `Google did not answer in time (${name}). It will try again`);
    throw e;
  } finally { console.log(`backup: ${name} ${Date.now() - start}ms`); }
}

// True when someone who is not signed in can read the sheet
const open = (id, get) => timed("sharing check", 20, async (signal) => {
  const response = await get(`https://docs.google.com/spreadsheets/d/${id}/export?format=csv`, { cache: "no-store", signal });
  const found = response.ok && (response.headers.get("content-type") || "").includes("text/csv");
  response.body?.cancel().catch(() => {}); // not waited for: only the headers matter
  return found;
});

function explain(status, error, account) {
  const reason = JSON.stringify(error?.details || "") + " " + (error?.message || "");
  if (status === 403 && /SERVICE_DISABLED|has not been used|is disabled/i.test(reason))
    return new SheetProblem("api-off", "Turn on the Google Sheets API for your Firebase project (step 1), wait a minute, then try again",
      `https://console.cloud.google.com/apis/library/sheets.googleapis.com?project=${encodeURIComponent(account.project_id || "")}`);
  if (status === 403) return new SheetProblem("not-shared", `Share the sheet with ${account.client_email} as Editor`);
  if (status === 404) return new SheetProblem("missing", "No sheet was found at this link");
  if (status === 400 && /not supported for this document/i.test(reason)) return new SheetProblem("excel", "This is an Excel file in Drive. Open it and choose File → Save as Google Sheets");
  if (status === 429) return new SheetProblem("busy", "Google is limiting requests. It will try again shortly");
  console.error("Google Sheets error:", status, error?.status, error?.message);
  return new SheetProblem("failed", "Google Sheets did not accept the backup");
}

const rgb = (hex) => Object.fromEntries(["red", "green", "blue"].map((k, i) => [k, parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255]));

// Text is always written as text, so a job title starting with "=" cannot become a formula
function cell(v) {
  const { value, bold, colour } = typeof v === "object" ? v : { value: v };
  return {
    userEnteredValue: typeof value === "number" ? { numberValue: value } : { stringValue: String(value).slice(0, 49000) },
    userEnteredFormat: { wrapStrategy: "WRAP", verticalAlignment: "TOP", ...(bold && { textFormat: { bold: true } }), ...(colour && { backgroundColor: rgb(colour) }) },
  };
}

// The tabs this app makes get numbers in this range. No other tab is ever written to.
const FIRST = 710000, LAST = 719999;
const ours = (s) => s.sheetId > FIRST && s.sheetId <= LAST;
const digest = (t) => createHash("sha1").update(JSON.stringify([t.widths, t.rows])).digest("hex");

// The requests that make the app's tabs match `tabs`. `existing` lists the tabs the spreadsheet has now, and `saved`
// remembers what each tab was last given: a tab that would not change is not written again, unless `all` is set.
export function requestsFor(tabs, existing, { saved = {}, all = false } = {}) {
  const used = new Set(existing.map((s) => s.sheetId)), digests = {};
  let next = FIRST;
  const requests = tabs.flatMap((t) => {
    const own = existing.find((s) => ours(s) && s.title === t.title) || existing.find((s) => ours(s) && s.title === OLD_PREFIX + t.title);
    if (existing.some((s) => s.title === t.title && !ours(s)))
      throw new SheetProblem("taken", `Your sheet already has its own tab named “${t.title}”. Rename that tab, then try again`);
    digests[t.title] = digest(t);
    const renamed = own && own.title !== t.title;
    if (own && !renamed && !all && saved[t.title] === digests[t.title]) return [];
    let id = own?.sheetId;
    if (!own) { do id = ++next; while (used.has(id)); used.add(id); }
    const grid = { rowCount: t.rows.length + 50, columnCount: Math.max(t.widths.length, t.rows[0].length, 1), frozenRowCount: 1 };
    return [
      !own ? { addSheet: { properties: { sheetId: id, title: t.title, gridProperties: grid } } }
        : { updateSheetProperties: { properties: { sheetId: id, title: t.title, gridProperties: grid }, fields: "title,gridProperties(rowCount,columnCount,frozenRowCount)" } },
      // covers the whole tab: cells without new content are emptied
      { updateCells: { range: { sheetId: id }, rows: t.rows.map((row) => ({ values: row.map(cell) })), fields: "userEnteredValue,userEnteredFormat" } },
      // widths are set once; the follow-up tab gains columns with each month
      ...(!own || renamed || t.title === "Follow-up" ? t.widths.map((pixelSize, i) => ({ updateDimensionProperties: { range: { sheetId: id, dimension: "COLUMNS", startIndex: i, endIndex: i + 1 }, properties: { pixelSize }, fields: "pixelSize" } })) : []),
    ];
  });
  return { requests, digests };
}

// All changed tabs are written in one request, which Google applies completely or not at all.
export async function writeSheet(id, tabs, { account, token, get = fetch, saved, all }) {
  if (await open(id, get)) throw new SheetProblem("public", "Anyone with the link can open this sheet. In Google Sheets choose Share → General access → Restricted, then try again");
  const call = (name, seconds, path, body) => timed(name, seconds, async (signal) => {
    const response = await get(API + id + path, { method: body ? "POST" : "GET", cache: "no-store", signal,
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, ...(body && { body: JSON.stringify(body) }) });
    const data = await response.json().catch((e) => { if (signal.aborted) throw e; return {}; });
    if (!response.ok) throw explain(response.status, data.error, account);
    return data;
  });
  const info = await call("reading the sheet", 30, "?fields=properties.title,sheets.properties(sheetId,title)");
  const { requests, digests } = requestsFor(tabs, (info.sheets || []).map((s) => s.properties), { saved, all });
  if (requests.length) await call("writing the sheet", 110, ":batchUpdate", { requests });
  return { title: info.properties?.title || "Google Sheet", digests };
}
