// "Midnight": a dark deck with rounded panels, mint and cyan figures and numbered circles
import { across, cards, chunks, fitSize, listGrid, noted, num, oneLine, oval, paginate, partOf, round, table, box, writer } from "./kit.js";

const M = { bg: "0E1321", panel: "171F34", panel2: "222D4A", deep: "121A2C", line: "2E3A5C", text: "F3F6FF", soft: "C7D0EA", muted: "93A0C6", mint: "3DDC97", cyan: "4CC9F0", amber: "F9C74F", rose: "F77FA6", dim: "3B4B7A", glow: "17402F" };
const ACCENTS = [M.mint, M.cyan, M.amber, M.rose];
const FONT = "Trebuchet MS";
const text = writer({ color: M.text });
const bold = (x, y, w, h, value, style) => text(x, y, w, h, value, { bold: true, font: FONT, ...style });

const dots = (x, y) => [M.mint, M.cyan, M.amber].map((c, i) => oval(x + i * 0.24, y, 0.13, 0.13, c));
const page = (name, title, subtitle, items) => ({ name, bg: M.bg, items: [
  bold(0.5, 0.22, 8.1, 0.5, title, { size: oneLine(title, 8.1, 24, 0.56), valign: "middle" }),
  text(0.5, 0.73, 8.1, 0.24, subtitle, { size: 11, color: M.mint }), ...dots(8.9, 0.42), ...items] });
const circle = (x, y, d, fill, value, size = 13) => [oval(x, y, d, d, fill), bold(x, y, d, d, value, { size, color: M.bg, align: "center", valign: "middle" })];

export default {
  key: "midnight", name: "Midnight", about: "Dark, with mint highlights",

  cover: ({ company, title, month, mon, year, reviewDate, presenter }) => ({ name: "Title", bg: M.bg, items: [
    oval(5.85, 0.7, 4.0, 4.0, M.panel), oval(6.5, 1.35, 2.7, 2.7, M.panel2), oval(7.02, 1.87, 1.66, 1.66, M.mint),
    bold(7.02, 2.2, 1.66, 0.6, mon, { size: 30, color: M.bg, align: "center", valign: "middle" }),
    bold(7.02, 2.78, 1.66, 0.34, year, { size: 15, color: M.bg, align: "center", valign: "middle" }),
    oval(6.0, 1.0, 0.42, 0.42, M.cyan), oval(9.15, 4.05, 0.26, 0.26, M.amber),
    ...dots(0.6, 0.45),
    bold(0.6, 0.78, 5, 0.3, company.toUpperCase(), { size: 12, color: M.mint, track: 2 }),
    bold(0.6, 1.15, 5.2, 2.2, title.split(" ").join("\n"), { size: 40, valign: "middle" }),
    text(0.6, 3.45, 5, 0.34, month, { size: 18, color: M.cyan, bold: true, font: FONT }),
    round(0.6, 4.05, 5.4, presenter ? 1.1 : 0.5, M.panel, 0.12),
    text(0.82, 4.17, 1.35, 0.26, "Review date", { size: 11, color: M.muted }), text(2.2, 4.17, 3.6, 0.26, reviewDate, { size: 12 }),
    ...(presenter ? [text(0.82, 4.52, 1.35, 0.26, "Presented by", { size: 11, color: M.muted }),
      text(2.2, 4.52, 3.65, 0.55, presenter, { size: fitSize([presenter], 3.6, 0.52, 12, { gap: 0 }) })] : []),
  ] }),

  stats: ({ name, title, subtitle, items, big }) => [page(name, title, subtitle, cards(items.length, { x: 0.5, y: 1.15, w: 9, h: 4.15, maxH: big ? 2.3 : 1.85 }).flatMap((c, i) => {
    const [label, value] = items[i], [main, note] = noted(value);
    return [round(c.x, c.y, c.w, c.h, M.panel, 0.14), oval(c.x + 0.16, c.y + 0.17, 0.15, 0.15, ACCENTS[i % 4]),
      bold(c.x + 0.14, c.y + 0.4, c.w - 0.26, c.h * 0.36, main, { size: oneLine(main, c.w - 0.28, big ? 44 : 32), color: ACCENTS[i % 4], valign: "middle" }),
      ...(note ? [text(c.x + 0.16, c.y + 0.4 + c.h * 0.36, c.w - 0.3, 0.2, note, { size: 8.5, color: M.muted })] : []),
      text(c.x + 0.16, c.y + c.h - 0.56, c.w - 0.3, 0.46, label, { size: fitSize([label], c.w - 0.34, 0.46, 11, { gap: 0 }), color: M.soft, valign: "bottom" })];
  }))],

  trend: ({ title, subtitle, history, targets }) => {
    const columns = across([["MONTH", 1.0], ...(targets ? [["TARGET", 0.75]] : []), ["PLACED", 0.75], ["PAID", 0.6], ["UNPAID", 0.8]], 3.45);
    const rows = history.map((p) => ({ h: 0.5, ...(p.current && { fill: M.glow, bold: true }), cells: [p.short, ...(targets ? [p.target || "-"] : []), p.placements || "-", p.paid || "-", p.unpaid || "-"] }));
    const most = Math.max(1, ...history.flatMap((p) => [num(p.placements), num(p.target) || 0]));
    const LEFT = 0.75, WIDTH = 4.9, BASE = 4.75, TALL = 2.7, step = WIDTH / history.length, bar = Math.min(0.5, step * 0.58);
    return [page("Month-wise", title, subtitle, [
      round(0.5, 1.15, 5.4, 4.15, M.panel, 0.14), bold(0.75, 1.3, 3, 0.3, "Placements", { size: 12 }),
      ...(targets ? [box(4.35, 1.43, 0.3, 0.04, M.amber), text(4.72, 1.32, 0.9, 0.26, "Target", { size: 10, color: M.muted })] : []),
      box(LEFT, BASE, WIDTH, 0.012, M.line),
      ...history.flatMap((p, i) => {
        const x = LEFT + i * step + (step - bar) / 2, h = (num(p.placements) / most) * TALL, goal = num(p.target);
        return [round(x, BASE - Math.max(0.02, h), bar, Math.max(0.02, h), p.current ? M.mint : M.dim, Math.min(0.07, h / 2)),
          bold(x - 0.2, BASE - h - 0.29, bar + 0.4, 0.24, p.placements, { size: 12, color: p.current ? M.mint : M.text, align: "center" }),
          ...(goal ? [box(x - 0.06, BASE - (goal / most) * TALL, bar + 0.12, 0.04, M.amber)] : []),
          text(x - 0.2, BASE + 0.12, bar + 0.4, 0.24, p.short, { size: 9, color: M.muted, align: "center" })];
      }),
      table(6.05, 1.15, columns, rows, { size: 9.5, head: 0.44, style: { head: { fill: M.panel2, color: M.mint }, rows: [M.panel, M.deep], color: M.text, border: M.line, lines: "rows" } }),
    ])];
  },

  table: ({ name, title, subtitle, columns, lines, size }) => {
    const wide = across(columns, 9), pages = paginate(lines, wide, { size, room: 4.2, head: 0.36 });
    return pages.map((rows, i) => page(name, title, partOf(subtitle, i, pages.length), [table(0.5, 1.12, wide, rows, { size, head: 0.36,
      style: { head: { fill: M.panel2, color: M.mint }, rows: [M.panel, M.deep], color: M.text, border: M.line, lines: "rows" } })]));
  },

  bars: ({ title, subtitle, courses }) => {
    const step = Math.min(0.58, 4 / courses.length), top = 1.2 + (4 - step * courses.length) / 2, tall = step * 0.56;
    return [page("Courses", title, subtitle, courses.flatMap(([name, n], i) => { const y = top + i * step + (step - tall) / 2, w = Math.max(tall, (n / courses[0][1]) * 5.5); return [
      text(0.5, y - 0.04, 2.5, tall + 0.08, name, { size: 12, color: M.soft, align: "right", valign: "middle" }),
      round(3.2, y, 5.5, tall, M.panel, tall / 2), round(3.2, y, w, tall, i % 2 ? M.cyan : M.mint, tall / 2),
      bold(8.85, y - 0.04, 0.65, tall + 0.08, n, { size: 14, color: i % 2 ? M.cyan : M.mint, valign: "middle" })]; }))];
  },

  challenges: ({ title, items }) => chunks(items, 6).map((six, p, all) => page("Challenges", title, partOf("What held placements back", p, all.length),
    cards(six.length, { x: 0.5, y: 1.15, w: 9, h: 4.15, per: Math.min(3, six.length), maxH: items.length > 3 ? 1.98 : 2.8, gap: 0.19, maxW: 2.87 }).flatMap((c, i) => {
      const n = p * 6 + i + 1;
      return [round(c.x, c.y, c.w, c.h, M.panel, 0.14), ...circle(c.x + 0.2, c.y + 0.18, 0.5, ACCENTS[(n - 1) % 4], n, 15),
        text(c.x + 0.82, c.y + 0.18, c.w - 1, 0.5, "Challenge", { size: 11, color: M.muted, valign: "middle" }),
        text(c.x + 0.2, c.y + 0.82, c.w - 0.4, c.h - 0.96, six[i], { size: fitSize([six[i]], c.w - 0.45, c.h - 1.0, 14, { gap: 0 }) })];
    }))),

  actions: ({ title, sides, page: p, pages }) => {
    const w = (9 - 0.2 * (sides.length - 1)) / sides.length;
    return [page("Actions", title, partOf("Follow-up for the coming weeks", p, pages), sides.flatMap(([name, list, at], i) => {
      const x = 0.5 + i * (w + 0.2);
      return [round(x, 1.15, w, 4.15, M.panel, 0.14), ...circle(x + 0.18, 1.33, 0.46, ACCENTS[at], at + 1),
        bold(x + 0.76, 1.33, w - 0.9, 0.46, name, { size: 14, color: ACCENTS[at], valign: "middle" }),
        text(x + 0.2, 2.02, w - 0.38, 3.12, list.join("\n"), { size: fitSize(list, w - 0.62, 3.05, 13), color: M.soft, bullets: true })];
    }))];
  },

  plan: ({ title, points }) => chunks(points, 12).map((some, p, all) => page("Action plan", title, partOf("What we do next", p, all.length),
    listGrid(some.length, { x: 0.5, y: 1.15, w: 9, h: 4.15 }).flatMap((r, i) => {
      const n = p * 12 + i + 1;
      return [round(r.x, r.y + 0.05, r.w, r.h - 0.1, M.panel, 0.1), ...circle(r.x + 0.13, r.y + (r.h - 0.42) / 2, 0.42, ACCENTS[(n - 1) % 4], n, 12),
        text(r.x + 0.7, r.y + 0.05, r.w - 0.82, r.h - 0.1, some[i], { size: fitSize([some[i]], r.w - 0.9, r.h - 0.14, 15, { gap: 0 }), valign: "middle" })];
    }))),

  thanks: ({ line }) => ({ name: "Thank you", bg: M.bg, items: [
    oval(2.45, 0.26, 5.1, 5.1, M.panel), oval(3.25, 1.06, 3.5, 3.5, M.panel2),
    oval(2.35, 1.2, 0.4, 0.4, M.cyan), oval(7.2, 4.0, 0.3, 0.3, M.amber), oval(6.9, 0.75, 0.22, 0.22, M.rose),
    bold(1, 1.9, 8, 1.1, "Thank You", { size: 60, align: "center", valign: "middle" }), ...dots(4.7, 3.15),
    text(1, 3.45, 8, 0.35, line, { size: 13, color: M.mint, align: "center" }),
  ] }),
};
