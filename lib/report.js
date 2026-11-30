// The monthly "Placement Performance Review". What goes on each slide is decided here; how it looks is decided by
// one of the designs in ./designs. Slides are drawn twice: as the preview on screen and as the PowerPoint file.
import { METRICS, courseGroup, courseShort, filled, linesOf, monthName, monthShort, monthTitle, recordOf, shiftMonth } from "./sheets.js";
import { designOf } from "./designs/index.js";
import { H, W, byRoom, num } from "./designs/kit.js";

export const SECTIONS = [
  ["glance", "Performance at a glance"], ["monthwise", "Month-wise performance and chart"], ["connections", "Company connections & vacancies"],
  ["interviews", "Company and students interviews"], ["followups", "Company updates & follow-up"], ["pipeline", "Active placements in pipeline"],
  ["placements", "Detailed placements"], ["courses", "Course-wise placements"], ["challenges", "Challenges & rejections"],
  ["actions", "Corrective actions"], ["plan", "Next month action plan"],
];

const split = (value = "") => value.split("\n").map((v) => v.replace(/^\s*[-•]\s*/, "").trim()).filter(Boolean);

export const longDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v || "") ? new Date(v + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : v || "";

// Follow-ups that are still open: waiting, ongoing, being reviewed, interviews to come, or on hold
const OPEN = /new connection|ongoing|waiting|review|shortlisting|schedul|interview|hold|pending|shar/i, SHUT = /reject|not |closed|got another offer|don'?t |\bselected\b(?!.*pending)/i;
export const isOpen = (status) => OPEN.test(status) && !SHUT.test(status);

export function buildReport(rows, month, { skip = [], contacts = true, today = "", design = "classic" } = {}) {
  const look = designOf(design);
  const lines = (sheet) => linesOf(rows, sheet, month).filter(filled);
  const perf = recordOf(rows, "performance", month), words = recordOf(rows, "report", month);
  const when = monthName(month), full = monthTitle(month);
  const placed = lines("placements"), connections = lines("connections"), follow = lines("followups"), log = lines("interviews");
  const slides = [], available = new Set();
  const section = (key, made) => { if (!made.length) return; available.add(key); if (!skip.includes(key)) slides.push(...made); };
  const table = (name, title, subtitle, columns, rowsOfCells, size = 9) => look.table({ name, title, subtitle, columns, lines: rowsOfCells, size });

  slides.push(look.cover({ company: "Luminar Technolab", title: "Placement Performance Review", month: full, mon: when.slice(0, 3).toUpperCase(), year: month.slice(0, 4),
    reviewDate: longDate(words.reviewDate || today), presenter: words.presenter || "" }));

  const glance = METRICS.filter(([k]) => perf[k]?.trim() && !["interviews", "offline", "online"].includes(k)).map(([k, label]) => [label, perf[k].trim()]);
  section("glance", glance.length ? look.stats({ name: "At a glance", title: `${when} Month - Performance at a Glance`, subtitle: full, items: glance }) : []);

  // the six months up to this one that have figures
  const history = Array.from({ length: 6 }, (_, i) => shiftMonth(month, i - 5)).map((m) => [m, recordOf(rows, "performance", m)]).filter(([, p]) => num(p.placements) !== null)
    .map(([m, p]) => ({ name: monthName(m), short: monthShort(m), current: m === month, placements: p.placements, paid: p.paid, unpaid: p.unpaid, target: p.target }));
  if (history.length) section("monthwise", look.trend({ title: "Month-wise Placement Performance", subtitle: `Up to ${full}`, history, targets: history.some((p) => p.target?.trim()) }));

  section("connections", connections.length ? table("Connections", "Company connections & Vacancy Sourced", full,
    [["SL No", 0.6], ["COMPANY NAME", 2.3], ["TECHNOLOGY", 2.4], ["UPDATES", 3.8]],
    connections.map((l, i) => [String(i + 1), l.cells.company || "", l.cells.technology || "", l.cells.updates || ""])) : []);

  const talks = [["interviews", "Interviews Conducted (company-wise)"], ["studentsAttended", "Students Attended"], ["offline", "offline"], ["online", "online"]]
    .filter(([k]) => perf[k]?.trim()).map(([k, label]) => [label, perf[k]]);
  section("interviews", [
    ...(talks.length ? look.stats({ name: "Interviews", title: "Company and Students Interviews", subtitle: full, items: talks, big: true }) : []),
    ...(log.length ? table("Interview list", "Interview Details", full,
      [["DATE", 0.85], ["COMPANY NAME", 1.7], ["TECHNOLOGY", 1.4], ["STUDENT NAME", 1.5], ["COURSE", 1.2], ["MODE", 0.7], ["RESULT", 1.75]],
      log.map((l) => [longDate(l.cells.date), l.cells.company, l.cells.technology, l.cells.student, courseShort(l.cells.course), l.cells.mode, l.cells.result].map((v) => v || ""))) : []),
  ]);

  const followRow = (l, i) => [String(i + 1), l.cells.company || "", l.cells.technology || "", l.cells.status || ""];
  const followCols = [["No", 0.55], ["Company", 2.75], ["Technology", 2.8], ["Status", 3]];
  section("followups", follow.length ? table("Follow-up", "Monthly Company Connections & Update", full, followCols, follow.map(followRow)) : []);
  // one entry per company and technology; where both sheets have it, the report's own list (connections) decides
  const latest = new Map([...follow, ...connections.map((l) => ({ cells: { ...l.cells, status: l.cells.updates } }))]
    .map((l) => [`${l.cells.company}|${l.cells.technology}`.toLowerCase().replace(/\s/g, ""), l]));
  const pipeline = [...latest.values()].filter((l) => isOpen(l.cells.status || ""));
  section("pipeline", pipeline.length ? table("Pipeline", "Active Placement in Pipeline", `${full}  ·  ${pipeline.length} open`, followCols, pipeline.map(followRow), 10) : []);

  const placeCols = [["Name", 1.45, "name"], ["Course", 1.05, "course"], ["Company", 1.35, "company"], ["Designation", 1.45, "designation"], ["Batch", 1.5, "batch"],
    ["Trainer", 0.9, "trainer"], ...(contacts && placed.some((l) => l.cells.contact) ? [["Contact number", 0.95, "contact"]] : []), ...(placed.some((l) => l.cells.branch) ? [["Branch", 0.6, "branch"]] : [])];
  section("placements", placed.length ? table("Placements", "Detailed Placements Overview", `${full}  ·  ${placed.length} listed`,
    placeCols.map(([n, w]) => [n, w]), placed.map((l) => placeCols.map(([, , k]) => l.cells[k] || "")), 8.5) : []);

  const byCourse = new Map();
  for (const l of placed) { const name = courseGroup(l.cells.course) || "Not stated", k = name.toLowerCase(); byCourse.set(k, [byCourse.get(k)?.[0] || name, (byCourse.get(k)?.[1] || 0) + 1]); }
  const courses = [...byCourse.values()].sort((a, b) => b[1] - a[1]).slice(0, 10);
  if (courses.length) section("courses", look.bars({ title: "Course-wise Placements", subtitle: `${full}  ·  from the ${placed.length} listed placements`, courses }));

  const challenges = split(words.challenges);
  section("challenges", challenges.length ? look.challenges({ title: "Placement Challenges & Rejections ?", items: challenges }) : []);

  const sides = [["HR Side", split(words.actionsHR)], ["To Candidates", split(words.actionsCandidates)], ["Company Side", split(words.actionsCompany)]].filter(([, list]) => list.length);
  if (sides.length) {
    // each side has its own column; long lists continue on further slides. A side keeps its number (its colour) there.
    const columns = sides.map(([name, list], at) => [name, byRoom(list, { width: 9 / sides.length - 0.75, room: 21 }), at]);
    const count = Math.max(...columns.map(([, pages]) => pages.length));
    section("actions", Array.from({ length: count }, (_, page) => look.actions({ title: "Corrective / Follow-up Actions to Improve Rejections", page, pages: count,
      sides: columns.filter(([, pages]) => pages[page]).map(([name, pages, at]) => [name, pages[page], at]) })).flat());
  }

  const plan = split(words.actionPlan);
  section("plan", plan.length ? look.plan({ title: "Next Month Action Plan", points: plan }) : []);

  slides.push(look.thanks({ line: `Luminar Technolab  ·  Placement review, ${full}` }));
  return { slides, available, size: { w: W, h: H } };
}

// Things worth checking before the report is shared
export function warnings(rows, month) {
  const perf = recordOf(rows, "performance", month), list = linesOf(rows, "placements", month).filter(filled).length, found = [];
  const done = num(perf.placements);
  if (done !== null && list && done !== list) found.push(`Placements Done is ${done}, but ${list} students are listed in Placements.`);
  const paid = num(perf.paid), unpaid = num(perf.unpaid);
  if (done !== null && paid !== null && unpaid !== null && !/\(/.test(perf.unpaid) && paid + unpaid !== done) found.push(`Paid (${paid}) and Unpaid (${unpaid}) do not add up to Placements Done (${done}).`);
  if (done === null) found.push("Placements Done is empty for this month. Fill it in under Targets & performance.");
  return found;
}
