// "Clean White": a light, quiet deck with large figures, open space and one green accent
import { across, box, cards, chunks, fitSize, listGrid, noted, num, oneLine, oval, paginate, partOf, round, table, two, writer } from "./kit.js";

const G = { white: "FFFFFF", ink: "14171F", grey: "5F6B7E", soft: "F3F5F7", mid: "CBD2DC", line: "E3E7ED", green: "0A7F62", mint: "E3F3EE", pale: "A8D8C9" };
const text = writer({ color: G.ink });
const bold = (x, y, w, h, value, style) => text(x, y, w, h, value, { bold: true, ...style });
const TABLE = { head: { fill: G.mint, color: G.green }, rows: [G.white, G.soft], color: G.ink, border: G.line, lines: "rows" };

const page = (name, title, subtitle, items) => ({ name, bg: G.white, items: [
  bold(0.55, 0.26, 4.5, 0.22, name.toUpperCase(), { size: 10, color: G.green, track: 2 }),
  bold(0.55, 0.48, 8.9, 0.5, title, { size: oneLine(title, 8.9, 25, 0.56), valign: "middle" }),
  text(5.1, 0.26, 4.35, 0.22, subtitle, { size: 10, color: G.grey, align: "right" }), ...items] });

export default {
  key: "clean", name: "Clean White", about: "Light and minimal, one green accent",

  cover: ({ company, title, month, mon, year, reviewDate, presenter }) => ({ name: "Title", bg: G.white, items: [
    box(6.7, 0, 3.3, 5.625, G.green),
    bold(6.95, 1.75, 2.8, 1.1, mon, { size: 66, color: G.white, align: "center", valign: "middle" }),
    text(6.95, 2.85, 2.8, 0.6, year, { size: 30, color: "CDEBE1", align: "center", valign: "middle" }),
    oval(6.95, 4.55, 0.7, 0.7, "2A9478"), oval(7.4, 4.8, 0.45, 0.45, "58AE96"),
    bold(0.6, 0.55, 5.5, 0.28, company.toUpperCase(), { size: 12, color: G.green, track: 3 }),
    bold(0.6, 1.05, 5.8, 2.4, title.split(" ").join("\n"), { size: 45, valign: "middle" }),
    text(0.6, 3.6, 5.5, 0.36, month, { size: 19, color: G.green }),
    text(0.6, 4.35, 5.7, 0.28, `Review date: ${reviewDate}`, { size: 13, color: G.grey }),
    ...(presenter ? [text(0.6, 4.68, 5.7, 0.56, `Presented by: ${presenter}`, { size: fitSize([`Presented by: ${presenter}`], 5.6, 0.54, 13, { gap: 0 }), color: G.grey })] : []),
  ] }),

  stats: ({ name, title, subtitle, items, big }) => {
    const places = cards(items.length, { x: 0.55, y: 1.25, w: 8.9, h: 4.0, maxH: big ? 2.2 : 1.75, gap: 0.14, maxW: 2.5 });
    return [page(name, title, subtitle, places.flatMap((c, i) => {
      const [label, value] = items[i], [main, note] = noted(value);
      return [round(c.x, c.y, c.w, c.h, i ? G.soft : G.mint, 0.08),
        bold(c.x + 0.08, c.y + 0.18, c.w - 0.16, c.h * 0.46, main, { size: oneLine(main, c.w - 0.2, big ? 50 : 38), color: i ? G.ink : G.green, align: "center", valign: "middle" }),
        ...(note ? [text(c.x + 0.08, c.y + 0.18 + c.h * 0.46, c.w - 0.16, 0.2, note, { size: 8.5, color: G.grey, align: "center" })] : []),
        text(c.x + 0.1, c.y + c.h - 0.6, c.w - 0.2, 0.48, label, { size: fitSize([label], c.w - 0.24, 0.46, 11, { gap: 0 }), color: G.grey, align: "center", valign: "middle" })];
    }))];
  },

  // a wide chart with the figures below it, one column to a month
  trend: ({ title, subtitle, history, targets }) => {
    const names = [...(targets ? [["Target", "target"]] : []), ["Placements", "placements"], ["Paid", "paid"], ["Unpaid", "unpaid"]];
    const first = 1.6, each = (8.9 - first) / history.length;
    const columns = [["", first], ...history.map((p) => [p.short, +each.toFixed(3)])];
    const rows = names.map(([label, key]) => ({ h: 0.3, ...(key === "placements" && { bold: true }), cells: [label, ...history.map((p) => p[key] || "-")] }));
    const top = 5.35 - 0.32 - rows.length * 0.3, BASE = top - 0.22, TALL = BASE - 1.62;
    const most = Math.max(1, ...history.flatMap((p) => [num(p.placements), num(p.target) || 0]));
    return [page("Month-wise", title, subtitle, [
      ...(targets ? [box(8.35, 1.17, 0.28, 0.035, G.ink), text(8.7, 1.07, 0.75, 0.24, "Target", { size: 9.5, color: G.grey, align: "right" })] : []),
      box(0.55 + first, BASE, 8.9 - first, 0.012, G.mid),
      ...history.flatMap((p, i) => {
        const bar = Math.min(0.55, each * 0.5), x = 0.55 + first + i * each + (each - bar) / 2, h = (num(p.placements) / most) * TALL, goal = num(p.target);
        return [box(x, BASE - Math.max(0.012, h), bar, Math.max(0.012, h), p.current ? G.green : G.pale),
          bold(x - 0.2, BASE - h - 0.27, bar + 0.4, 0.22, p.placements, { size: 12, color: p.current ? G.green : G.ink, align: "center" }),
          ...(goal ? [box(x - 0.08, BASE - (goal / most) * TALL, bar + 0.16, 0.035, G.ink)] : [])];
      }),
      bold(0.55, BASE - 0.9, first - 0.15, 0.85, "Placements done, month by month", { size: 12, color: G.grey, valign: "bottom" }),
      table(0.55, top, columns, rows, { size: 10, head: 0.32, style: TABLE }),
    ])];
  },

  table: ({ name, title, subtitle, columns, lines, size }) => {
    const wide = across(columns, 8.9), pages = paginate(lines, wide, { size, room: 4.2, head: 0.36 });
    return pages.map((rows, i) => page(name, title, partOf(subtitle, i, pages.length), [table(0.55, 1.15, wide, rows, { size, head: 0.36, style: TABLE })]));
  },

  bars: ({ title, subtitle, courses }) => {
    const step = Math.min(0.58, 4 / courses.length), top = 1.2 + (4 - step * courses.length) / 2;
    return [page("Courses", title, subtitle, courses.flatMap(([name, n], i) => { const y = top + i * step, w = Math.max(0.05, (n / courses[0][1]) * 5.4); return [
      text(0.55, y, 2.6, step, name, { size: 12, align: "right", valign: "middle" }),
      box(3.35, y + step / 2 - 0.07, w, 0.14, i ? G.pale : G.green), oval(3.35 + w - 0.12, y + step / 2 - 0.12, 0.24, 0.24, G.green),
      bold(3.35 + w + 0.22, y, 0.6, step, n, { size: 14, color: G.green, valign: "middle" })]; }))];
  },

  challenges: ({ title, items }) => chunks(items, 6).map((six, p, all) => page("Challenges", title, partOf("What held placements back", p, all.length),
    listGrid(six.length, { x: 0.55, y: 1.2, w: 8.9, h: 4.1, cols: items.length > 3 ? 2 : 1, maxRow: 1.37, gap: 0.35 }).flatMap((r, i) => [
      bold(r.x, r.y + 0.08, 0.85, r.h - 0.16, two(p * 6 + i + 1), { size: 30, color: G.green, valign: "middle" }),
      round(r.x + 0.95, r.y + 0.08, r.w - 0.95, r.h - 0.16, G.soft, 0.08),
      text(r.x + 1.12, r.y + 0.12, r.w - 1.28, r.h - 0.24, six[i], { size: fitSize([six[i]], r.w - 1.35, r.h - 0.28, 15, { gap: 0 }), valign: "middle" })]))),

  actions: ({ title, sides, page: p, pages }) => {
    const w = (8.9 - 0.3 * (sides.length - 1)) / sides.length;
    return [page("Actions", title, partOf("Follow-up for the coming weeks", p, pages), sides.flatMap(([name, list, at], i) => {
      const x = 0.55 + i * (w + 0.3);
      return [bold(x, 1.15, w, 0.55, two(at + 1), { size: 30, color: G.green, valign: "middle" }), bold(x, 1.75, w, 0.34, name, { size: 15, valign: "middle" }),
        round(x, 2.2, w, 3.1, G.soft, 0.08),
        text(x + 0.14, 2.34, w - 0.28, 2.85, list.join("\n"), { size: fitSize(list, w - 0.55, 2.8, 13), color: G.ink, bullets: true })];
    }))];
  },

  plan: ({ title, points }) => chunks(points, 12).map((some, p, all) => page("Action plan", title, partOf("What we do next", p, all.length),
    listGrid(some.length, { x: 0.55, y: 1.2, w: 8.9, h: 4.1, gap: 0.35 }).flatMap((r, i) => [
      round(r.x, r.y + (r.h - 0.42) / 2, 0.42, 0.42, G.green, 0.09),
      bold(r.x, r.y + (r.h - 0.42) / 2, 0.42, 0.42, p * 12 + i + 1, { size: 12, color: G.white, align: "center", valign: "middle" }),
      text(r.x + 0.6, r.y + 0.04, r.w - 0.62, r.h - 0.08, some[i], { size: fitSize([some[i]], r.w - 0.72, r.h - 0.12, 16, { gap: 0 }), valign: "middle" }),
      ...((i + 1) % Math.ceil(some.length / (some.length > 5 ? 2 : 1)) && i + 1 < some.length ? [box(r.x + 0.6, r.y + r.h - 0.006, r.w - 0.6, 0.012, G.line)] : [])]))),

  thanks: ({ line }) => ({ name: "Thank you", bg: G.white, items: [
    box(6.7, 0, 3.3, 5.625, G.green), oval(7.35, 1.8, 2.0, 2.0, "2A9478"), oval(7.75, 2.2, 1.2, 1.2, "58AE96"), oval(8.1, 2.55, 0.5, 0.5, G.white),
    bold(0.6, 1.75, 5.9, 1.2, "Thank You", { size: 60, valign: "middle" }),
    text(0.62, 3.15, 5.8, 0.36, line, { size: 14, color: G.green }),
  ] }),
};
