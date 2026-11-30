// The app's version history, newest first. The top entry is the version the app shows.
// With every update that changes what people see or how it works, add an entry at the top:
// the next number (1.7 → 1.8), the date, and the changes in everyday words.
export const VERSIONS = [
  { number: "1.10", date: "2026-11-30", changes: [
    "The list now starts with every open job (Date range: Any date), matching the All open count",
    "Show all button under the list, and Show more says how many are on screen",
  ] },
  { number: "1.9", date: "2026-11-30", changes: [
    "Four templates for the monthly report: Classic Navy, Midnight, Clean White and Sunrise",
    "A preview screen that shows the slides large before you download",
    "Very long lists of actions continue on another slide instead of running off it",
  ] },
  { number: "1.8", date: "2026-11-30", changes: [
    "Jobs from everywhere in India outside Kerala, not only the main IT cities",
  ] },
  { number: "1.7", date: "2026-11-30", changes: [
    "The app shows its version number",
    "What’s new lists the changes in each version",
  ] },
  { number: "1.6", date: "2026-11-30", changes: [
    "Fixed Google Sheet backups that timed out",
    "Tab names in the backup sheet no longer say Backup",
  ] },
  { number: "1.5", date: "2026-11-30", changes: [
    "Jobs from the main IT cities outside Kerala, with All Kerala and Outside Kerala in the City filter",
    "Live jobs appear as each search finishes",
  ] },
  { number: "1.4", date: "2026-11-29", changes: [
    "My Sheets, with spreadsheet-like tables and a monthly PowerPoint report",
    "Excel upload, and Course, Mode and Result lists in My Sheets",
    "Verified companies are added to Company connections, and you can add one by hand",
    "Google Sheet backup of the sheets and saved jobs",
  ] },
  { number: "1.3", date: "2026-11-29", changes: [
    "New design with a side menu, filters, course tabs, sorting and status colours",
    "Shortlist and verified marks can be saved in Firebase",
  ] },
  { number: "1.2", date: "2026-11-29", changes: [
    "The site password is asked once in each browser",
    "Flutter course added and the IT park job list refreshed",
  ] },
  { number: "1.1", date: "2026-11-28", changes: [
    "Job descriptions on the job details page",
    "Copy a job post, choosing which details to include",
  ] },
  { number: "1.0", date: "2026-11-28", changes: ["First version"] },
];

export const VERSION = VERSIONS[0].number;
