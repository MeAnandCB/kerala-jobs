// "My Sheets": what each sheet holds. Used by both the browser and the server.
// Every line of a sheet is one record: { id, sheet, month: "2026-10", order, cells: { column: text } }.

const col = (key, label, width = 160, options) => ({ key, label, width, ...(options && { options }) });

// The institute's courses: the name offered in the list, a short name for the report, and other ways it has been written
const COURSE_LIST = [
  ["Python Data Science – ML – AI, Gen AI, AWS & Power BI", "Data Science & AI", ["Data Science", "Python Data Science"]],
  ["AI Integrated Python Django Full Stack Developer with ReactJS", "Python Django", ["Django", "Python Full Stack"]],
  ["AI Integrated Data Analytics Program", "Data Analytics", ["Data Analyst"]],
  ["AI Integrated MEA(R)N Full Stack Web Development", "MEA(R)N Stack", ["MEARN Stack", "MERN Stack", "MEAN Stack", "MEARN", "MERN", "MEAN"]],
  ["AI Integrated Digital Marketing Specialist", "Digital Marketing", []],
  ["ASP.NET MVC with Angular – Full Stack", "ASP.NET MVC", ["ASP.NET"]],
  ["Software Testing (Manual & Automation)", "Software Testing", []],
  ["Java Spring Full Stack Development", "Java Full Stack", ["Java Spring", "Java"]],
  ["Robotics with AI & IoT Training", "Robotics, AI & IoT", ["Robotics"]],
  ["Flutter", "Flutter", []],
];
export const COURSES = COURSE_LIST.map(([name]) => name);
export const MODES = ["Online", "Offline", "Telephonic"];
export const RESULTS = ["Interview scheduled", "Waiting for result", "Shortlisted", "Next round", "Selected", "Offer letter received", "On hold", "Rejected", "Not attended", "Student declined", "Closed"];

const plain = (v) => String(v ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "");
// The short name of a course, however it was written. A course that is not on the list is left as typed.
export const courseGroup = (value) => COURSE_LIST.find(([name, short, others]) => [name, short, ...others].some((v) => plain(v) === plain(value)))?.[1] || String(value ?? "").trim();
// In report tables only the long list names are shortened, so that they fit; anything typed stays as it is
export const courseShort = (value) => COURSE_LIST.find(([name]) => name === value)?.[1] || value;

export const COLUMNS = {
  connections: [col("company", "COMPANY NAME", 240), col("technology", "TECHNOLOGY", 270), col("updates", "UPDATES", 380)],
  interviews: [col("date", "DATE", 110), col("company", "COMPANY NAME", 180), col("technology", "TECHNOLOGY", 150), col("student", "STUDENT NAME", 170),
    col("course", "COURSE", 230, COURSES), col("mode", "MODE", 110, MODES), col("result", "RESULT", 210, RESULTS)],
  placements: [col("name", "Name", 180), col("course", "Course", 240, COURSES), col("company", "Company", 190), col("designation", "Designation", 210),
    col("batch", "Batch", 210), col("trainer", "Trainer", 130), col("contact", "Contact number", 130), col("branch", "Branch", 90)],
  followups: [col("company", "", 210), col("technology", "Technology", 220), col("status", "Status", 230)],
};

// The monthly figures, in the order and wording of the review report
export const METRICS = [
  ["placements", "Placements Done"], ["offerPending", "Offer Letter Pending"], ["highestSalary", "Highest Salary package"], ["paid", "Paid"], ["unpaid", "Unpaid"],
  ["internRole", "Intern's Role"], ["fullTimeRole", "Full Time Role"], ["hrConnects", "HR Connects"], ["vacancies", "Vacancies Sourced"],
  ["interviews", "Interviews Conducted (company-wise)"], ["studentsAttended", "Students Attended"], ["offline", "offline"], ["online", "online"],
  ["companiesContacted", "Companies Contacted"], ["newCompanies", "Unique Company (New Companies)"],
];

export const REPORT_FIELDS = [
  ["challenges", "Placement Challenges & Rejections", "One challenge on each line (up to 6)"],
  ["actionsHR", "Corrective actions: HR Side", "One action on each line"],
  ["actionsCandidates", "Corrective actions: To Candidates", "One action on each line"],
  ["actionsCompany", "Corrective actions: Company Side", "One action on each line"],
  ["actionPlan", "Next Month Action Plan", "One point on each line"],
];

const KEYS = {
  ...Object.fromEntries(Object.entries(COLUMNS).map(([sheet, list]) => [sheet, list.map((c) => c.key)])),
  performance: ["target", ...METRICS.map(([k]) => k)],
  report: ["reviewDate", "presenter", ...REPORT_FIELDS.map(([k]) => k)],
};

// Checks one change before it is saved. A change adds or edits cells of a line, or removes the line.
export function cleanSheetChange(change) {
  if (typeof change?.id !== "string" || !/^[A-Za-z0-9_-]{4,80}$/.test(change.id)) return null;
  if (change.remove === true) return { id: change.id, remove: true };
  const { id, sheet, month, order, cells } = change;
  if (!Object.hasOwn(KEYS, sheet) || !/^20\d\d-(0[1-9]|1[0-2])$/.test(month) || !Number.isFinite(order) || !cells || typeof cells !== "object") return null;
  const kept = {};
  for (const key of KEYS[sheet]) if (typeof cells[key] === "string") kept[key] = cells[key].slice(0, 3000);
  return Object.keys(kept).length ? { id, sheet, month, order, cells: kept } : null;
}

// Two changes to the same line, made into one. Only the edited cells are kept, so another device's edits survive.
export const joinChange = (earlier, later) => (!earlier || earlier.remove || later.remove ? later : { ...later, cells: { ...earlier.cells, ...later.cells } });

// The lines (by id) with changes applied
export function applyChanges(rows, changes) {
  const next = { ...rows };
  for (const c of changes) {
    if (c.remove) delete next[c.id];
    else next[c.id] = { ...next[c.id], ...c, cells: { ...next[c.id]?.cells, ...c.cells } };
  }
  return next;
}

const date = (month) => new Date(month + "-01T00:00:00");
export const monthName = (month) => date(month).toLocaleDateString("en-GB", { month: "long" });
export const monthTitle = (month) => date(month).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
export const monthShort = (month) => date(month).toLocaleDateString("en-GB", { month: "short", year: "2-digit" });
export function shiftMonth(month, by) {
  const [y, m] = month.split("-").map(Number), n = y * 12 + m - 1 + by;
  return `${Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, "0")}`;
}

// Heading colours and spelling of the "Monthly Company connections & Update" sheet
const SHEET_COLOURS = { "04": "#ff9900", "05": "#ffff00", "06": "#b6d7a8", "07": "#4a86e8", "08": "#ff00ff", "09": "#dd7e6b", 10: "#a4c2f4", 11: "#b4a7d6", 12: "#f9cb9c", "01": "#a2c4c9", "02": "#ffe599", "03": "#ea9999" };
export const monthColour = (month) => SHEET_COLOURS[month.slice(5)];
export function followupColumns(month, lines) {
  const [company, technology, status] = COLUMNS.followups;
  // July 2026 was kept in two columns, with the technology written after the company name
  const two = month === "2026-07" && !lines.some((r) => r.cells.technology);
  const statusLabel = month === "2026-06" || month === "2026-07" ? "status" : "Status";
  return [{ ...company, label: monthName(month) }, ...(two ? [] : [technology]), { ...status, label: statusLabel }];
}

export const inOrder = (a, b) => a.month.localeCompare(b.month) || a.order - b.order || a.id.localeCompare(b.id);
export const linesOf = (rows, sheet, month) => rows.filter((r) => r.sheet === sheet && (!month || r.month === month)).sort(inOrder);
export const filled = (line) => Object.values(line.cells).some((v) => v.trim());
// The monthly figures and report wording of one month
export const recordOf = (rows, sheet, month) => rows.find((r) => r.id === `${sheet}-${month}`)?.cells || {};

// Company connections that come from verified jobs
const NEW_CONNECTION = "New connection";
const same = (v) => String(v ?? "").toLowerCase().replace(/\s+/g, "");
// a short fixed name for a job's link, so that verifying it again never adds a second line
function shortName(url) {
  let a = 0x811c9dc5, b = 0x01000193;
  for (let i = 0; i < url.length; i++) { const c = url.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b ^ c, 0x85ebca6b); }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}

// actions: [{ add, date, job: { url, title, company } }], where date is the day the job was verified.
// Verifying adds the company to that month's connections, unless the same company and role are there already.
// Taking the mark off removes that line again, unless it has been edited since.
export function connectionChanges(rows, actions) {
  let lines = Object.fromEntries(rows.map((r) => [r.id, r]));
  const changes = [], done = { added: [], already: [], removed: [], kept: [] };
  for (const { add, date, job } of actions) {
    const month = String(date).slice(0, 7), id = `verified-${month}-${shortName(job.url)}`, old = lines[id];
    let change;
    if (add) {
      const there = linesOf(Object.values(lines), "connections", month);
      if (old || there.some((r) => same(r.cells.company) === same(job.company) && same(r.cells.technology) === same(job.title))) { done.already.push({ job, month }); continue; }
      change = { id, sheet: "connections", month, order: Math.max(0, ...there.map((r) => r.order)) + 1, cells: { company: job.company, technology: job.title, updates: NEW_CONNECTION } };
      done.added.push({ job, month });
    } else {
      if (!old) continue;
      const { company, technology, updates } = old.cells;
      if (company !== job.company || technology !== job.title || updates !== NEW_CONNECTION) { done.kept.push({ job, month }); continue; }
      change = { id, remove: true };
      done.removed.push({ job, month });
    }
    changes.push(change); lines = applyChanges(lines, [change]);
  }
  return { changes, ...done };
}
