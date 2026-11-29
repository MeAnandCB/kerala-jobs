// Writes the backup tabs into a Google Sheet. Runs only on the server, signed in as the Firebase service account,
// so the sheet has to be shared with that account as Editor.
import { PREFIX } from "./backup.js";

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

// True when someone who is not signed in can read the sheet
async function open(id, get) {
  const response = await get(`https://docs.google.com/spreadsheets/d/${id}/export?format=csv`, { cache: "no-store" });
  const found = response.ok && (response.headers.get("content-type") || "").includes("text/csv");
  await response.body?.cancel();
  return found;
}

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

// The requests that make the spreadsheet's backup tabs match `tabs`. `existing` lists the tabs it has now.
export function requestsFor(tabs, existing) {
  const used = new Set(existing.map((s) => s.sheetId));
  let next = 710000;
  return tabs.flatMap((t) => {
    if (!t.title.startsWith(PREFIX)) throw new Error("Not a backup tab: " + t.title);
    let id = existing.find((s) => s.title === t.title)?.sheetId;
    const isNew = id === undefined;
    if (isNew) { do id = ++next; while (used.has(id)); used.add(id); }
    const grid = { rowCount: t.rows.length + 50, columnCount: Math.max(t.widths.length, t.rows[0].length, 1), frozenRowCount: 1 };
    return [
      isNew ? { addSheet: { properties: { sheetId: id, title: t.title, gridProperties: grid } } }
        : { updateSheetProperties: { properties: { sheetId: id, gridProperties: grid }, fields: "gridProperties(rowCount,columnCount,frozenRowCount)" } },
      // covers the whole tab: cells without new content are emptied
      { updateCells: { range: { sheetId: id }, rows: t.rows.map((row) => ({ values: row.map(cell) })), fields: "userEnteredValue,userEnteredFormat" } },
      ...t.widths.map((pixelSize, i) => ({ updateDimensionProperties: { range: { sheetId: id, dimension: "COLUMNS", startIndex: i, endIndex: i + 1 }, properties: { pixelSize }, fields: "pixelSize" } })),
    ];
  });
}

// All tabs are written in one request, which Google applies completely or not at all. Returns the spreadsheet's name.
export async function writeSheet(id, tabs, { account, token, get = fetch }) {
  if (await open(id, get)) throw new SheetProblem("public", "Anyone with the link can open this sheet. In Google Sheets choose Share → General access → Restricted, then try again");
  const call = async (path, body) => {
    const response = await get(API + id + path, { method: body ? "POST" : "GET", cache: "no-store",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, ...(body && { body: JSON.stringify(body) }) });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw explain(response.status, data.error, account);
    return data;
  };
  const info = await call("?fields=properties.title,sheets.properties(sheetId,title)");
  await call(":batchUpdate", { requests: requestsFor(tabs, (info.sheets || []).map((s) => s.properties)) });
  return info.properties?.title || "Google Sheet";
}
