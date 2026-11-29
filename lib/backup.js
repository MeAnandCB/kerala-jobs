// Lays out everything the app saves as tabs of a spreadsheet, with the headings of "My Sheets".
// "Upload Excel" can read these tabs back (all but the report wording and the saved jobs).
import { COLUMNS, METRICS, REPORT_FIELDS, linesOf, monthColour, monthName, monthTitle, recordOf } from "./sheets.js";

// Only tabs whose names start like this are written. Anything else in the spreadsheet is left alone.
export const PREFIX = "Backup - ";
const SKY = "#7c90cf";

const heading = (labels, colour = SKY) => labels.map((value) => ({ value, bold: true, colour }));
const tab = (name, widths, head, body) => ({ title: PREFIX + name, widths, rows: [head, ...body] });

function listTab(rows, sheet, name, numbered) {
  const columns = COLUMNS[sheet], seen = {};
  const head = ["MONTH", ...(numbered ? ["SL No"] : []), ...columns.map((c) => c.label)];
  const body = linesOf(rows, sheet).map((l) => [monthTitle(l.month), ...(numbered ? [(seen[l.month] = (seen[l.month] || 0) + 1)] : []), ...columns.map((c) => l.cells[c.key] || "")]);
  return tab(name, [120, ...(numbered ? [60] : []), ...columns.map((c) => c.width)], heading(head), body);
}

// the months side by side, as in the monthly company sheet
function followupTab(rows) {
  const months = [...new Set(rows.filter((r) => r.sheet === "followups").map((r) => r.month))].sort();
  const blocks = months.map((m) => linesOf(rows, "followups", m));
  const head = months.flatMap((m) => heading([monthName(m) + " " + m.slice(0, 4), "Technology", "Status"], monthColour(m)));
  const body = Array.from({ length: Math.max(0, ...blocks.map((b) => b.length)) }, (_, i) =>
    blocks.flatMap((b) => ["company", "technology", "status"].map((k) => b[i]?.cells[k] || "")));
  return tab("Follow-up", months.flatMap(() => [200, 200, 220]), months.length ? head : heading(["Company", "Technology", "Status"]), body);
}

// rows: the lines of My Sheets. marks: the shortlist and verified records.
export function backupTabs(rows, marks) {
  const months = [...new Set(rows.filter((r) => r.sheet === "performance").map((r) => r.month))].sort();
  const worded = [...new Set(rows.filter((r) => r.sheet === "report").map((r) => r.month))].sort();
  const figures = [["target", "Target"], ...METRICS].map(([key, name]) => [name, ...months.map((m) => recordOf(rows, "performance", m)[key] || "")]);
  const jobs = marks.filter((m) => m.saved || m.verified)
    .sort((a, b) => (b.verified || "").localeCompare(a.verified || "") || (a.job?.company || "").localeCompare(b.job?.company || ""));
  return [
    listTab(rows, "connections", "Connections", true),
    listTab(rows, "interviews", "Interviews"),
    followupTab(rows),
    listTab(rows, "placements", "Placements"),
    tab("Performance", [270, ...months.map(() => 140)], heading(["Performance", ...months.map(monthTitle)]), figures),
    tab("Report notes", [120, 120, 200, ...REPORT_FIELDS.map(() => 300)], heading(["Month", "Review date", "Presenter", ...REPORT_FIELDS.map(([, name]) => name)]),
      worded.map((m) => { const w = recordOf(rows, "report", m); return [monthTitle(m), w.reviewDate || "", w.presenter || "", ...REPORT_FIELDS.map(([key]) => w[key] || "")]; })),
    tab("Saved jobs", [280, 220, 120, 120, 110, 90, 100, 110, 360], heading(["Job title", "Company", "Location", "Source", "Last date", "Openings", "Shortlisted", "Verified on", "Link"]),
      jobs.map(({ url, saved, verified, openings, job }) => [job?.title || "", job?.company || "", job?.city || "", job?.source || "", job?.closing || "",
        openings || job?.openings || "", saved ? "Yes" : "No", verified || "", url])),
  ];
}
