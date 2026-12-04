// The app's version history, newest first. The top entry is the version the app shows.
// With every update that changes what people see or how it works, add an entry at the top:
// the next number (1.7 → 1.8), the date, and the changes in everyday words.
export const VERSIONS = [
  { number: "1.11", date: "2026-12-04", changes: [
    "A new Home page, opened with the Home icon in the side menu: open jobs as a social-style feed, with closing-soon jobs and top companies. Posts and people marked Sample are made-up examples; the jobs are real data",
    "A profile photo and profile details on the Home page",
    "A new top bar on the Home page",
    "On Home, the side columns stop at their last box and stay in view while the posts keep scrolling",
    "A job without a company logo borrows it from the same company's other listings, or shows a grey building placeholder",
    "Live jobs show the company's logo when the source sends one (Himalayas, Jobicy, Remotive, JSearch). Live jobs saved earlier get their logos on their own",
    "Fixed: opening a job from Home or Jobs now shows its full page",
    "On Home and Jobs, the side menu button shows an error screen; Try again asks for the password every time. The job list and My Sheets need it too, and a refresh locks everything again",
    "A new Jobs page, opened with Jobs in the top bar: filters, the list of openings on the left and the picked job with its description on the right. In my network shows companies where you have verified a job",
    "Jobs show the company's own logo, taken from its IT park listing; a company without one shows a grey building placeholder. Logos have their empty margins cut off, and show in the same small box on the job cards, the table view and the Closing soon list",
    "Drawn profile pictures for the sample people on Home",
    "Every Home post has a like, comment, repost and send row; its starting counts are sample numbers",
    "Sample posts now show Kerala, technology and award photos from Wikimedia Commons, with credits",
    "Placement Hub announcement cards mixed into the Home feed",
    "Home profile card shows Luminar Technolab with a link to its website; Profile viewers and Post impressions open sample details",
    "The Courses list on Home is replaced by activity and shortcut boxes",
    "On the Home page the side menu is hidden; the button beside Search shows it",
  ] },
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
