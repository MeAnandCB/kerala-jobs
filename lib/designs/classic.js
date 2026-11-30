// "Classic Navy": the navy review with corner triangles and serif headings
import { H, W, across, box, byRoom, chunks, fitSize, noted, num, paginate, partOf, poly, table, writer } from "./kit.js";

export const C = { navy: "2A3A8F", deep: "212C74", mid: "3C50B0", sky: "7C90CF", pale: "E6EAF8", stripe: "F3F5FC", white: "FFFFFF", ink: "1B2250", grey: "5B6285", line: "C9D2EE", gold: "FFD53D", night: "140F3D", violet: "5B1FA8" };
// how a table looks unless a design says otherwise
export const TABLE = { head: { fill: C.sky, color: C.white }, rows: [C.white, C.stripe], color: C.ink, border: C.line, lines: "all" };
const text = writer({ color: C.ink });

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

function tiles(list, { x = 0.45, y, w = 9.1, per, h, gap = 0.12 }) {
  const wide = (w - gap * (per - 1)) / per;
  return list.flatMap(([label, value], i) => {
    const left = x + (i % per) * (wide + gap), top = y + Math.floor(i / per) * (h + gap);
    const [big, note] = noted(value);
    return [box(left, top, wide, h, C.white), box(left, top, wide, 0.07, i % 2 ? C.sky : C.gold),
      text(left + 0.05, top + 0.2, wide - 0.1, h * 0.42, big, { size: String(big).length > 5 ? 20 : 30, bold: true, color: C.navy, align: "center", valign: "middle", serif: true }),
      ...(note ? [text(left + 0.05, top + 0.2 + h * 0.4, wide - 0.1, 0.18, note, { size: 8, color: C.grey, align: "center" })] : []),
      text(left + 0.08, top + h - 0.52, wide - 0.16, 0.44, label, { size: 10, color: C.grey, align: "center", valign: "middle" })];
  });
}

export default {
  key: "classic", name: "Classic Navy", about: "Navy slides, serif headings",

  cover: ({ company, title, month, reviewDate, presenter }) => ({ name: "Title", bg: C.navy, items: [
    poly(C.deep, [[6.6, 0], [10, 0], [10, 3.4]]), poly(C.sky, [[6.6, 0], [8.3, 0], [8.3, 1.7]]), poly(C.mid, [[8.3, 1.7], [10, 1.7], [10, 3.4]]),
    poly(C.deep, [[8.3, 3.4], [10, 3.4], [8.3, 5.1]]), poly(C.mid, [[0, 4.6], [1.03, H], [0, H]]),
    text(0.6, 0.75, 4, 0.3, company.toUpperCase(), { size: 12, bold: true, color: "C3CDF2" }),
    text(0.6, 1.15, 6.4, 1.5, title.toUpperCase(), { size: 38, color: C.white, serif: true, valign: "middle" }),
    box(0.6, 2.85, 2.3, 0.5, C.gold), text(0.6, 2.85, 2.3, 0.5, month, { size: 16, bold: true, color: C.ink, align: "center", valign: "middle" }),
    text(0.6, 3.75, 8, 0.35, `Review Date : ${reviewDate}`, { size: 15, color: C.white }),
    text(0.6, 4.15, 7.4, 0.6, presenter ? `Presented by: ${presenter}` : "", { size: 15, color: C.white }),
  ] }),

  stats: ({ name, title, subtitle, items, big }) => [navy(name, title, subtitle, big
    ? tiles(items, { x: (W - items.length * 2.3 + 0.2) / 2, y: 1.9, w: items.length * 2.3 - 0.2, per: items.length, h: 2.1, gap: 0.2 })
    : tiles(items, { y: items.length > 6 ? 1.25 : 2.1, per: Math.min(6, Math.max(4, items.length)), h: 1.8 }))],

  trend: ({ title, subtitle, history, targets }) => {
    const columns = across([["PERIOD", 1.35], ...(targets ? [["TARGET", 0.85]] : []), ["PLACEMENTS", 1.15], ["PAID", 0.65], ["UNPAID", 1.1]], 5.2);
    const body = history.map((p) => ({ h: 0.46, cells: [p.name.toUpperCase(), ...(targets ? [p.target || "-"] : []), p.placements || "-", p.paid || "-", p.unpaid || "-"] }));
    const most = Math.max(1, ...history.flatMap((p) => [num(p.placements), num(p.target) || 0]));
    const LEFT = 5.95, WIDTH = 3.6, BASE = 4.65, TALL = 2.6, step = WIDTH / history.length, bar = Math.min(0.42, step * 0.6);
    return [navy("Month-wise", title, subtitle, [
      { t: "table", x: 0.45, y: 1.25, w: 5.2, colW: columns.map((c) => c[1]), size: 10, headH: 0.46, head: columns.map((c) => c[0]), rows: body },
      box(5.8, 1.25, 3.9, 3.95, C.white), text(5.95, 1.35, 3.6, 0.3, targets ? "Placements (gold line = target)" : "Placement Growth", { size: 11, bold: true, color: C.navy, align: "center" }),
      box(LEFT, BASE, WIDTH, 0.015, C.line),
      ...history.flatMap((p, i) => {
        const x = LEFT + i * step + (step - bar) / 2, h = (num(p.placements) / most) * TALL, goal = num(p.target);
        return [box(x, BASE - h, bar, Math.max(0.01, h), p.current ? C.navy : C.sky),
          text(x - 0.2, BASE - h - 0.27, bar + 0.4, 0.22, p.placements, { size: 11, bold: true, color: C.navy, align: "center" }),
          ...(goal ? [box(x - 0.06, BASE - (goal / most) * TALL, bar + 0.12, 0.035, C.gold)] : []),
          text(x - 0.2, BASE + 0.1, bar + 0.4, 0.22, p.short, { size: 9, color: C.grey, align: "center" })];
      }),
    ])];
  },

  // A table that continues on as many slides as it needs
  table: ({ name, title, subtitle, columns, lines, size }) => {
    const wide = across(columns, 9.1), pages = paginate(lines, wide, { size, room: 4.35, head: 0.34 });
    return pages.map((rows, i) => navy(name, title, partOf(subtitle, i, pages.length), [table(0.45, 1.05, wide, rows, { size, head: 0.34 })]));
  },

  bars: ({ title, subtitle, courses }) => {
    const step = Math.min(0.55, 3.7 / courses.length), top = 1.35 + (3.7 - step * courses.length) / 2;
    return [navy("Courses", title, subtitle, [box(0.45, 1.15, 9.1, 4.1, C.white),
      ...courses.flatMap(([name, n], i) => { const y = top + i * step, w = (n / courses[0][1]) * 5.4; return [
        text(0.65, y, 2.4, step, name, { size: 12, color: C.ink, align: "right", valign: "middle" }),
        box(3.25, y + step * 0.2, w, step * 0.6, i % 2 ? C.sky : C.navy),
        text(3.35 + w, y, 0.6, step, n, { size: 13, bold: true, color: C.navy, valign: "middle" })]; })])];
  },

  challenges: ({ title, items }) => chunks(items, 6).map((six, page) => white("Challenges", title,
    six.flatMap((value, i) => {
      const x = 0.55 + (i % 3) * 3.03, y = (items.length > 3 ? 1.25 : 2) + Math.floor(i / 3) * 2.05;
      return [poly(i % 2 ? C.mid : C.navy, [[x, y], [x + 2.55, y], [x + 2.85, y + 0.29], [x + 2.55, y + 0.58], [x, y + 0.58], [x + 0.26, y + 0.29]]),
        text(x + 0.2, y, 2.4, 0.58, `Challenge ${page * 6 + i + 1}`, { size: 13, bold: true, color: C.white, align: "center", valign: "middle" }),
        text(x + 0.1, y + 0.72, 2.65, 1.2, value, { size: fitSize([value], 2.55, 1.1, 14), color: C.ink, bold: true })];
    }))),

  actions: ({ title, sides }) => {
    const w = (8.9 - 0.25 * (sides.length - 1)) / sides.length;
    return [white("Actions", title, sides.flatMap(([name, list], i) => {
      const x = 0.55 + i * (w + 0.25);
      return [box(x, 1.2, w, 3.85, C.stripe, { line: C.navy }), box(x, 1.2, w, 0.5, C.navy),
        text(x + 0.15, 1.2, w - 0.3, 0.5, name, { size: 14, bold: true, color: C.white, valign: "middle" }),
        text(x + 0.12, 1.85, w - 0.24, 3.1, list.join("\n"), { size: fitSize(list, w - 0.5, 3.05, 13), color: C.ink, bullets: true })];
    }))];
  },

  plan: ({ title, points }) => byRoom(points, { width: 4, gap: 0.8, room: 30 }).map((some) => ({ name: "Action plan", bg: C.white, items: [
    box(4.7, 0, 5.3, H, C.navy), poly(C.deep, [[8.6, 0], [10, 0], [10, 1.4]]),
    text(0.55, 1.7, 3, 2.2, title, { size: 34, color: C.navy, serif: true, valign: "middle" }),
    poly(C.gold, [[3.55, 2.65], [4, 2.65], [4, 2.45], [4.45, 2.8], [4, 3.15], [4, 2.95], [3.55, 2.95]]),
    text(5.15, 0.7, 4.4, 4.25, some.join("\n"), { size: fitSize(some, 4, 4, 18, { gap: 0.8 }), color: C.white, bullets: true, valign: "middle" }),
  ] })),

  thanks: ({ line }) => ({ name: "Thank you", bg: C.night, items: [
    poly(C.violet, [[5.8, 0], [10, 0], [10, H], [8.2, H]]), poly(C.navy, [[7.4, 0], [10, 0], [10, 2.6]]), poly(C.sky, [[8.7, 0], [10, 0], [10, 1.3]]),
    poly(C.deep, [[0, 4.2], [1.43, H], [0, H]]),
    text(0.8, 1.8, 6, 1.2, "Thank You", { size: 54, color: C.white, serif: true, valign: "middle" }), box(0.85, 3.15, 1.4, 0.06, C.gold),
    text(0.8, 3.4, 6, 0.4, line, { size: 13, color: "C3CDF2" }),
  ] }),
};
