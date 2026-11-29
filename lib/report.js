// The monthly "Placement Performance Review". It is described once, as slides made of simple pieces measured in
// inches on a 10 × 5.625 slide, and drawn twice: as the preview on screen and as the PowerPoint file.
import { METRICS, courseGroup, courseShort, filled, linesOf, monthName, monthShort, monthTitle, recordOf, shiftMonth } from "./sheets.js";

export const C = { navy: "2A3A8F", deep: "212C74", mid: "3C50B0", sky: "7C90CF", pale: "E6EAF8", stripe: "F3F5FC", white: "FFFFFF", ink: "1B2250", grey: "5B6285", line: "C9D2EE", gold: "FFD53D", night: "140F3D", violet: "5B1FA8" };

export const SECTIONS = [
  ["glance", "Performance at a glance"], ["monthwise", "Month-wise performance and chart"], ["connections", "Company connections & vacancies"],
  ["interviews", "Company and students interviews"], ["followups", "Company updates & follow-up"], ["pipeline", "Active placements in pipeline"],
  ["placements", "Detailed placements"], ["courses", "Course-wise placements"], ["challenges", "Challenges & rejections"],
  ["actions", "Corrective actions"], ["plan", "Next month action plan"],
];

const W = 10, H = 5.625;
const box = (x, y, w, h, fill, extra) => ({ t: "box", x, y, w, h, fill, ...extra });
const text = (x, y, w, h, value, style) => ({ t: "text", x, y, w, h, text: String(value), size: 12, color: C.ink, align: "left", valign: "top", ...style });
const poly = (fill, pts) => ({ t: "poly", fill, pts });
const split = (value = "") => value.split("\n").map((v) => v.replace(/^\s*[-•]\s*/, "").trim()).filter(Boolean);
const num = (v) => { const n = parseFloat(v); return Number.isFinite(n) ? n : null; };

// How many lines a text needs in a given width: used to size table rows and to fit long lists
const wraps = (value, width, size) => String(value).split("\n").reduce((n, part) => n + Math.max(1, Math.ceil((part.length * size * 0.54) / 72 / Math.max(0.2, width))), 0);
const fitSize = (lines, width, height, size, gap = 0.5) => { while (size > 7 && lines.reduce((n, l) => n + wraps(l, width, size) + gap, 0) * size * 1.22 / 72 > height) size -= 0.5; return size; };

const corner = () => [
  poly(C.deep, [[8.55, 0], [10, 0], [10, 1.45]]), poly(C.sky, [[8.55, 0], [9.3, 0], [9.3, 0.75]]),
  poly(C.mid, [[9.3, 0.75], [10, 0.75], [10, 1.45]]),
];
const navy = (name, title, subtitle, items) => ({ name, bg: C.navy, items: [
  ...corner(), text(0.45, 0.2, 8, 0.5, title, { size: 24, color: C.white, serif: true, valign: "middle" }),
  text(0.45, 0.68, 8, 0.26, subtitle, { size: 11, color: "C3CDF2" }), ...items] });
const white = (name, title, items) => ({ name, bg: C.white, items: [
  box(0, 0, 0.16, H, C.navy), poly(C.pale, [[8.9, H], [10, H], [10, 4.5]]), poly(C.sky, [[9.45, H], [10, H], [10, 5.07]]),
  text(0.55, 0.3, 8.9, 0.6, title, { size: 24, color: C.navy, serif: true, valign: "middle" }), ...items] });

// A table that continues on as many slides as it needs
function tables(name, title, subtitle, columns, lines, size = 9) {
  const TOP = 1.05, ROOM = 4.35, HEAD = 0.34;
  const pages = [[]];
  let used = HEAD;
  for (const cells of lines) {
    const h = Math.max(0.24, Math.max(...cells.map((v, i) => wraps(v, columns[i][1] - 0.12, size))) * size * 1.22 / 72 + 0.09);
    if (used + h > ROOM && pages[pages.length - 1].length) { pages.push([]); used = HEAD; }
    pages[pages.length - 1].push({ cells, h }); used += h;
  }
  return pages.map((rows, i) => navy(name, title, subtitle + (pages.length > 1 ? `  ·  ${i + 1} of ${pages.length}` : ""), [
    { t: "table", x: 0.45, y: TOP, w: columns.reduce((n, c) => n + c[1], 0), colW: columns.map((c) => c[1]), size, headH: HEAD, head: columns.map((c) => c[0]), rows }]));
}
// Stretches column widths so that a table fills the slide
const across = (columns, width = 9.1) => { const total = columns.reduce((n, c) => n + c[1], 0); return columns.map(([name, w]) => [name, +(w * width / total).toFixed(3)]); };

function tiles(list, { x = 0.45, y, w = 9.1, per, h, gap = 0.12 }) {
  const wide = (w - gap * (per - 1)) / per;
  return list.flatMap(([label, value], i) => {
    const left = x + (i % per) * (wide + gap), top = y + Math.floor(i / per) * (h + gap);
    const [, big = value, note = ""] = String(value).match(/^\s*([^(]+?)\s*(\(.*\))\s*$/) || [];
    return [box(left, top, wide, h, C.white), box(left, top, wide, 0.07, i % 2 ? C.sky : C.gold),
      text(left + 0.05, top + 0.2, wide - 0.1, h * 0.42, big, { size: String(big).length > 5 ? 20 : 30, bold: true, color: C.navy, align: "center", valign: "middle", serif: true }),
      ...(note ? [text(left + 0.05, top + 0.2 + h * 0.4, wide - 0.1, 0.18, note, { size: 8, color: C.grey, align: "center" })] : []),
      text(left + 0.08, top + h - 0.52, wide - 0.16, 0.44, label, { size: 10, color: C.grey, align: "center", valign: "middle" })];
  });
}

export const longDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v || "") ? new Date(v + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : v || "";

// Follow-ups that are still open: waiting, ongoing, being reviewed, interviews to come, or on hold
const OPEN = /new connection|ongoing|waiting|review|shortlisting|schedul|interview|hold|pending|shar/i, SHUT = /reject|not |closed|got another offer|don'?t |\bselected\b(?!.*pending)/i;
export const isOpen = (status) => OPEN.test(status) && !SHUT.test(status);

export function buildReport(rows, month, { skip = [], contacts = true, today = "" } = {}) {
  const lines = (sheet) => linesOf(rows, sheet, month).filter(filled);
  const perf = recordOf(rows, "performance", month), words = recordOf(rows, "report", month);
  const when = monthName(month), full = monthTitle(month);
  const placed = lines("placements"), connections = lines("connections"), follow = lines("followups"), log = lines("interviews");
  const slides = [], available = new Set();
  const section = (key, made) => { if (!made.length) return; available.add(key); if (!skip.includes(key)) slides.push(...made); };

  slides.push({ name: "Title", bg: C.navy, items: [
    poly(C.deep, [[6.6, 0], [10, 0], [10, 3.4]]), poly(C.sky, [[6.6, 0], [8.3, 0], [8.3, 1.7]]), poly(C.mid, [[8.3, 1.7], [10, 1.7], [10, 3.4]]),
    poly(C.deep, [[8.3, 3.4], [10, 3.4], [8.3, 5.1]]), poly(C.mid, [[0, 4.6], [1.03, H], [0, H]]),
    text(0.6, 0.75, 4, 0.3, "LUMINAR TECHNOLAB", { size: 12, bold: true, color: "C3CDF2" }),
    text(0.6, 1.15, 6.4, 1.5, "PLACEMENT PERFORMANCE REVIEW", { size: 38, color: C.white, serif: true, valign: "middle" }),
    box(0.6, 2.85, 2.3, 0.5, C.gold), text(0.6, 2.85, 2.3, 0.5, full, { size: 16, bold: true, color: C.ink, align: "center", valign: "middle" }),
    text(0.6, 3.75, 8, 0.35, `Review Date : ${longDate(words.reviewDate || today)}`, { size: 15, color: C.white }),
    text(0.6, 4.15, 7.4, 0.6, words.presenter ? `Presented by: ${words.presenter}` : "", { size: 15, color: C.white }),
  ] });

  const glance = METRICS.filter(([k]) => perf[k]?.trim() && !["interviews", "offline", "online"].includes(k)).map(([k, label]) => [label, perf[k].trim()]);
  section("glance", glance.length ? [navy("At a glance", `${when} Month - Performance at a Glance`, full,
    tiles(glance, { y: glance.length > 6 ? 1.25 : 2.1, per: Math.min(6, Math.max(4, glance.length)), h: 1.8 }))] : []);

  // the six months up to this one that have figures
  const history = Array.from({ length: 6 }, (_, i) => shiftMonth(month, i - 5)).map((m) => [m, recordOf(rows, "performance", m)]).filter(([, p]) => num(p.placements) !== null);
  if (history.length) {
    const targets = history.some(([, p]) => p.target?.trim());
    const columns = across([["PERIOD", 1.35], ...(targets ? [["TARGET", 0.85]] : []), ["PLACEMENTS", 1.15], ["PAID", 0.65], ["UNPAID", 1.1]], 5.2);
    const body = history.map(([m, p]) => ({ h: 0.46, cells: [monthName(m).toUpperCase(), ...(targets ? [p.target || "-"] : []), p.placements || "-", p.paid || "-", p.unpaid || "-"] }));
    const most = Math.max(1, ...history.flatMap(([, p]) => [num(p.placements), num(p.target) || 0]));
    const LEFT = 5.95, WIDTH = 3.6, BASE = 4.65, TALL = 2.6, step = WIDTH / history.length, bar = Math.min(0.42, step * 0.6);
    section("monthwise", [navy("Month-wise", "Month-wise Placement Performance", `Up to ${full}`, [
      { t: "table", x: 0.45, y: 1.25, w: 5.2, colW: columns.map((c) => c[1]), size: 10, headH: 0.46, head: columns.map((c) => c[0]), rows: body },
      box(5.8, 1.25, 3.9, 3.95, C.white), text(5.95, 1.35, 3.6, 0.3, targets ? "Placements (gold line = target)" : "Placement Growth", { size: 11, bold: true, color: C.navy, align: "center" }),
      box(LEFT, BASE, WIDTH, 0.015, C.line),
      ...history.flatMap(([m, p], i) => {
        const x = LEFT + i * step + (step - bar) / 2, h = (num(p.placements) / most) * TALL, goal = num(p.target);
        return [box(x, BASE - h, bar, Math.max(0.01, h), m === month ? C.navy : C.sky),
          text(x - 0.2, BASE - h - 0.27, bar + 0.4, 0.22, p.placements, { size: 11, bold: true, color: C.navy, align: "center" }),
          ...(goal ? [box(x - 0.06, BASE - (goal / most) * TALL, bar + 0.12, 0.035, C.gold)] : []),
          text(x - 0.2, BASE + 0.1, bar + 0.4, 0.22, monthShort(m), { size: 9, color: C.grey, align: "center" })];
      }),
    ])]);
  }

  section("connections", connections.length ? tables("Connections", "Company connections & Vacancy Sourced", full,
    [["SL No", 0.6], ["COMPANY NAME", 2.3], ["TECHNOLOGY", 2.4], ["UPDATES", 3.8]],
    connections.map((l, i) => [String(i + 1), l.cells.company || "", l.cells.technology || "", l.cells.updates || ""])) : []);

  const talks = [["interviews", "Interviews Conducted (company-wise)"], ["studentsAttended", "Students Attended"], ["offline", "offline"], ["online", "online"]]
    .filter(([k]) => perf[k]?.trim()).map(([k, label]) => [label, perf[k]]);
  section("interviews", [
    ...(talks.length ? [navy("Interviews", "Company and Students Interviews", full, tiles(talks, { x: (W - talks.length * 2.3 + 0.2) / 2, y: 1.9, w: talks.length * 2.3 - 0.2, per: talks.length, h: 2.1, gap: 0.2 }))] : []),
    ...(log.length ? tables("Interview list", "Interview Details", full,
      across([["DATE", 0.85], ["COMPANY NAME", 1.7], ["TECHNOLOGY", 1.4], ["STUDENT NAME", 1.5], ["COURSE", 1.2], ["MODE", 0.7], ["RESULT", 1.75]]),
      log.map((l) => [longDate(l.cells.date), l.cells.company, l.cells.technology, l.cells.student, courseShort(l.cells.course), l.cells.mode, l.cells.result].map((v) => v || ""))) : []),
  ]);

  const followRow = (l, i) => [String(i + 1), l.cells.company || "", l.cells.technology || "", l.cells.status || ""];
  const followCols = [["No", 0.55], ["Company", 2.75], ["Technology", 2.8], ["Status", 3]];
  section("followups", follow.length ? tables("Follow-up", "Monthly Company Connections & Update", full, followCols, follow.map(followRow)) : []);
  // one entry per company and technology; where both sheets have it, the report's own list (connections) decides
  const latest = new Map([...follow, ...connections.map((l) => ({ cells: { ...l.cells, status: l.cells.updates } }))]
    .map((l) => [`${l.cells.company}|${l.cells.technology}`.toLowerCase().replace(/\s/g, ""), l]));
  const pipeline = [...latest.values()].filter((l) => isOpen(l.cells.status || ""));
  section("pipeline", pipeline.length ? tables("Pipeline", "Active Placement in Pipeline", `${full}  ·  ${pipeline.length} open`, followCols, pipeline.map(followRow), 10) : []);

  const placeCols = [["Name", 1.45, "name"], ["Course", 1.05, "course"], ["Company", 1.35, "company"], ["Designation", 1.45, "designation"], ["Batch", 1.5, "batch"],
    ["Trainer", 0.9, "trainer"], ...(contacts && placed.some((l) => l.cells.contact) ? [["Contact number", 0.95, "contact"]] : []), ...(placed.some((l) => l.cells.branch) ? [["Branch", 0.6, "branch"]] : [])];
  section("placements", placed.length ? tables("Placements", "Detailed Placements Overview", `${full}  ·  ${placed.length} listed`,
    across(placeCols.map(([n, w]) => [n, w])), placed.map((l) => placeCols.map(([, , k]) => l.cells[k] || "")), 8.5) : []);

  const byCourse = new Map();
  for (const l of placed) { const name = courseGroup(l.cells.course) || "Not stated", k = name.toLowerCase(); byCourse.set(k, [byCourse.get(k)?.[0] || name, (byCourse.get(k)?.[1] || 0) + 1]); }
  const courses = [...byCourse.values()].sort((a, b) => b[1] - a[1]).slice(0, 10);
  if (courses.length) {
    const step = Math.min(0.55, 3.7 / courses.length), top = 1.35 + (3.7 - step * courses.length) / 2;
    section("courses", [navy("Courses", "Course-wise Placements", `${full}  ·  from the ${placed.length} listed placements`, [box(0.45, 1.15, 9.1, 4.1, C.white),
      ...courses.flatMap(([name, n], i) => { const y = top + i * step, w = (n / courses[0][1]) * 5.4; return [
        text(0.65, y, 2.4, step, name, { size: 12, color: C.ink, align: "right", valign: "middle" }),
        box(3.25, y + step * 0.2, w, step * 0.6, i % 2 ? C.sky : C.navy),
        text(3.35 + w, y, 0.6, step, n, { size: 13, bold: true, color: C.navy, valign: "middle" })]; })])]);
  }

  const challenges = split(words.challenges);
  section("challenges", Array.from({ length: Math.ceil(challenges.length / 6) }, (_, page) => white("Challenges", "Placement Challenges & Rejections ?",
    challenges.slice(page * 6, page * 6 + 6).flatMap((value, i) => {
      const x = 0.55 + (i % 3) * 3.03, y = (challenges.length > 3 ? 1.25 : 2) + Math.floor(i / 3) * 2.05;
      return [poly(i % 2 ? C.mid : C.navy, [[x, y], [x + 2.55, y], [x + 2.85, y + 0.29], [x + 2.55, y + 0.58], [x, y + 0.58], [x + 0.26, y + 0.29]]),
        text(x + 0.2, y, 2.4, 0.58, `Challenge ${page * 6 + i + 1}`, { size: 13, bold: true, color: C.white, align: "center", valign: "middle" }),
        text(x + 0.1, y + 0.72, 2.65, 1.2, value, { size: fitSize([value], 2.55, 1.1, 14), color: C.ink, bold: true })];
    }))));

  const sides = [["HR Side", split(words.actionsHR)], ["To Candidates", split(words.actionsCandidates)], ["Company Side", split(words.actionsCompany)]].filter(([, list]) => list.length);
  if (sides.length) {
    const w = (8.9 - 0.25 * (sides.length - 1)) / sides.length;
    section("actions", [white("Actions", "Corrective / Follow-up Actions to Improve Rejections", sides.flatMap(([name, list], i) => {
      const x = 0.55 + i * (w + 0.25);
      return [box(x, 1.2, w, 3.85, C.stripe, { line: C.navy }), box(x, 1.2, w, 0.5, C.navy),
        text(x + 0.15, 1.2, w - 0.3, 0.5, name, { size: 14, bold: true, color: C.white, valign: "middle" }),
        text(x + 0.12, 1.85, w - 0.24, 3.1, list.join("\n"), { size: fitSize(list, w - 0.5, 3.05, 13), color: C.ink, bullets: true })];
    }))]);
  }

  const plan = split(words.actionPlan);
  section("plan", plan.length ? [{ name: "Action plan", bg: C.white, items: [
    box(4.7, 0, 5.3, H, C.navy), poly(C.deep, [[8.6, 0], [10, 0], [10, 1.4]]),
    text(0.55, 1.7, 3, 2.2, "Next Month Action Plan", { size: 34, color: C.navy, serif: true, valign: "middle" }),
    poly(C.gold, [[3.55, 2.65], [4, 2.65], [4, 2.45], [4.45, 2.8], [4, 3.15], [4, 2.95], [3.55, 2.95]]),
    text(5.15, 0.7, 4.4, 4.25, plan.join("\n"), { size: fitSize(plan, 4, 4, 18, 0.8), color: C.white, bullets: true, valign: "middle" }),
  ] }] : []);

  slides.push({ name: "Thank you", bg: C.night, items: [
    poly(C.violet, [[5.8, 0], [10, 0], [10, H], [8.2, H]]), poly(C.navy, [[7.4, 0], [10, 0], [10, 2.6]]), poly(C.sky, [[8.7, 0], [10, 0], [10, 1.3]]),
    poly(C.deep, [[0, 4.2], [1.43, H], [0, H]]),
    text(0.8, 1.8, 6, 1.2, "Thank You", { size: 54, color: C.white, serif: true, valign: "middle" }), box(0.85, 3.15, 1.4, 0.06, C.gold),
    text(0.8, 3.4, 6, 0.4, `Luminar Technolab  ·  Placement review, ${full}`, { size: 13, color: "C3CDF2" }),
  ] });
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
