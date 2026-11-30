// "Sunrise": a colourful deck in coral, amber, teal and plum, with circles and solid cards
import { across, box, cards, chunks, fitSize, listGrid, noted, num, oneLine, oval, paginate, partOf, round, table, writer } from "./kit.js";

const S = { white: "FFFFFF", ink: "2B1B45", grey: "6C5F84", plum: "47206E", coral: "E8503F", amber: "FFB534", teal: "0B8585", berry: "B8326F", blush: "FDEDEA", lilac: "F4EFF9", line: "E9DCEB" };
// each card colour with the text colour that reads well on it
const CARDS = [[S.coral, S.white], [S.amber, S.ink], [S.teal, S.white], [S.berry, S.white], [S.plum, S.white]];
const FONT = "Verdana";
const text = writer({ color: S.ink });
const bold = (x, y, w, h, value, style) => text(x, y, w, h, value, { bold: true, font: FONT, ...style });
const TABLE = { head: { fill: S.plum, color: S.white }, rows: [S.white, S.blush], color: S.ink, border: S.line, lines: "all" };

const page = (name, title, subtitle, items) => {
  const tag = Math.min(8, subtitle.length * 0.074 + 0.3);
  return { name, bg: S.white, items: [
    oval(9.0, 0.17, 0.66, 0.66, S.amber), oval(8.68, 0.58, 0.38, 0.38, S.coral), oval(9.5, 0.82, 0.18, 0.18, S.teal),
    bold(0.45, 0.2, 8.05, 0.48, title, { size: oneLine(title, 8.05, 22, 0.66), color: S.plum, valign: "middle" }),
    round(0.45, 0.73, tag, 0.27, S.blush, 0.135), text(0.45, 0.73, tag, 0.27, subtitle, { size: 10, color: S.berry, bold: true, align: "center", valign: "middle" }),
    ...items] };
};
const circle = (x, y, d, i, value, size = 13) => { const [fill, color] = CARDS[i % CARDS.length]; return [oval(x, y, d, d, fill), bold(x, y, d, d, value, { size, color, align: "center", valign: "middle" })]; };

export default {
  key: "sunrise", name: "Sunrise", about: "Bright cards and circles",

  cover: ({ company, title, month, mon, year, reviewDate, presenter }) => ({ name: "Title", bg: S.plum, items: [
    oval(6.15, 0.35, 3.55, 3.55, S.coral), oval(5.65, 3.2, 1.75, 1.75, S.amber), oval(8.2, 3.75, 1.45, 1.45, S.teal), oval(5.85, 0.3, 0.55, 0.55, S.berry),
    bold(6.15, 1.45, 3.55, 0.9, mon, { size: 48, color: S.white, align: "center", valign: "middle" }),
    bold(6.15, 2.35, 3.55, 0.45, year, { size: 22, color: S.white, align: "center", valign: "middle" }),
    bold(0.55, 0.6, 5, 0.28, company.toUpperCase(), { size: 12, color: S.amber, track: 2 }),
    bold(0.55, 1.05, 5.4, 2.15, title.split(" ").join("\n"), { size: 34, color: S.white, valign: "middle" }),
    round(0.55, 3.4, 2.6, 0.46, S.amber, 0.23), bold(0.55, 3.4, 2.6, 0.46, month, { size: 14, align: "center", valign: "middle" }),
    text(0.55, 4.15, 4.9, 0.3, `Review date: ${reviewDate}`, { size: 14, color: S.white }),
    ...(presenter ? [text(0.55, 4.5, 4.9, 0.66, `Presented by: ${presenter}`, { size: fitSize([`Presented by: ${presenter}`], 4.8, 0.62, 14, { gap: 0 }), color: S.white })] : []),
  ] }),

  stats: ({ name, title, subtitle, items, big }) => [page(name, title, subtitle, cards(items.length, { x: 0.45, y: 1.2, w: 9.1, h: 4.1, maxH: big ? 2.3 : 1.85 }).flatMap((c, i) => {
    const [label, value] = items[i], [main, note] = noted(value), [fill, color] = CARDS[i % CARDS.length];
    return [round(c.x, c.y, c.w, c.h, fill, 0.18),
      bold(c.x + 0.08, c.y + 0.18, c.w - 0.16, c.h * 0.44, main, { size: oneLine(main, c.w - 0.2, big ? 44 : 32, 0.7), color, align: "center", valign: "middle" }),
      ...(note ? [text(c.x + 0.08, c.y + 0.18 + c.h * 0.44, c.w - 0.16, 0.2, note, { size: 8.5, color, align: "center" })] : []),
      text(c.x + 0.1, c.y + c.h - 0.62, c.w - 0.2, 0.5, label, { size: fitSize([label], c.w - 0.24, 0.48, 11.5, { gap: 0 }), color, bold: true, align: "center", valign: "middle" })];
  }))],

  // the chart comes first, with the table beside it
  trend: ({ title, subtitle, history, targets }) => {
    const columns = across([["Month", 1.05], ...(targets ? [["Target", 0.75]] : []), ["Placed", 0.75], ["Paid", 0.6], ["Unpaid", 0.85]], 4.2);
    const rows = history.map((p) => ({ h: 0.5, ...(p.current && { fill: "FFE3A8", bold: true }), cells: [p.name, ...(targets ? [p.target || "-"] : []), p.placements || "-", p.paid || "-", p.unpaid || "-"] }));
    const most = Math.max(1, ...history.flatMap((p) => [num(p.placements), num(p.target) || 0]));
    const LEFT = 0.65, WIDTH = 4.25, BASE = 4.75, TALL = 2.75, step = WIDTH / history.length, bar = Math.min(0.48, step * 0.62);
    return [page("Month-wise", title, subtitle, [
      round(0.45, 1.2, 4.65, 4.1, S.lilac, 0.18), bold(0.65, 1.34, 2.6, 0.28, "Placements", { size: 11, color: S.plum }),
      ...(targets ? [box(3.8, 1.46, 0.28, 0.04, S.plum), text(4.14, 1.36, 0.8, 0.24, "Target", { size: 10, color: S.grey })] : []),
      ...history.flatMap((p, i) => {
        const x = LEFT + i * step + (step - bar) / 2, h = (num(p.placements) / most) * TALL, goal = num(p.target);
        return [round(x, BASE - Math.max(0.02, h), bar, Math.max(0.02, h), p.current ? S.coral : S.amber, Math.min(0.1, h / 2)),
          bold(x - 0.2, BASE - h - 0.29, bar + 0.4, 0.24, p.placements, { size: 11, color: S.plum, align: "center" }),
          ...(goal ? [box(x - 0.05, BASE - (goal / most) * TALL, bar + 0.1, 0.04, S.plum)] : []),
          text(x - 0.15, BASE + 0.12, bar + 0.3, 0.24, p.short, { size: 9, color: S.grey, align: "center" })];
      }),
      table(5.35, 1.2, columns, rows, { size: 10, head: 0.44, style: TABLE }),
    ])];
  },

  table: ({ name, title, subtitle, columns, lines, size }) => {
    const wide = across(columns, 9.1), pages = paginate(lines, wide, { size, room: 4.25, head: 0.36 });
    return pages.map((rows, i) => page(name, title, partOf(subtitle, i, pages.length), [table(0.45, 1.13, wide, rows, { size, head: 0.36, style: TABLE })]));
  },

  bars: ({ title, subtitle, courses }) => {
    const step = Math.min(0.58, 4 / courses.length), top = 1.2 + (4 - step * courses.length) / 2, tall = step * 0.7;
    return [page("Courses", title, subtitle, courses.flatMap(([name, n], i) => { const y = top + i * step + (step - tall) / 2, w = Math.max(tall, (n / courses[0][1]) * 5.7); return [
      text(0.45, y - 0.03, 2.55, tall + 0.06, name, { size: 12, bold: true, align: "right", valign: "middle" }),
      round(3.15, y, w, tall, CARDS[i % CARDS.length][0], tall / 2),
      oval(3.25 + w, y, tall, tall, S.lilac), bold(3.25 + w - 0.1, y, tall + 0.2, tall, n, { size: 11, color: S.plum, align: "center", valign: "middle" })]; }))];
  },

  challenges: ({ title, items }) => chunks(items, 6).map((six, p, all) => page("Challenges", title, partOf("What held placements back", p, all.length),
    cards(six.length, { x: 0.45, y: 1.2, w: 9.1, h: 4.1, per: Math.min(3, six.length), maxH: items.length > 3 ? 1.97 : 2.9, gap: 0.16, maxW: 2.92 }).flatMap((c, i) => {
      const n = p * 6 + i, [fill, color] = CARDS[n % CARDS.length];
      return [round(c.x, c.y, c.w, c.h, S.lilac, 0.14), round(c.x + 0.14, c.y + 0.14, c.w - 0.28, 0.44, fill, 0.22),
        bold(c.x + 0.14, c.y + 0.14, c.w - 0.28, 0.44, `Challenge ${n + 1}`, { size: 12, color, align: "center", valign: "middle" }),
        text(c.x + 0.16, c.y + 0.68, c.w - 0.32, c.h - 0.78, six[i], { size: fitSize([six[i]], c.w - 0.38, c.h - 0.84, 14, { gap: 0 }), align: "center", valign: "middle" })];
    }))),

  actions: ({ title, sides, page: p, pages }) => {
    const w = (9.1 - 0.22 * (sides.length - 1)) / sides.length, colours = [CARDS[0], CARDS[2], CARDS[4]];
    return [page("Actions", title, partOf("Follow-up for the coming weeks", p, pages), sides.flatMap(([name, list, at], i) => {
      const x = 0.45 + i * (w + 0.22), [fill, color] = colours[at];
      return [round(x, 1.2, w, 0.66, fill, 0.18), bold(x + 0.1, 1.2, w - 0.2, 0.66, name, { size: 13, color, align: "center", valign: "middle" }),
        round(x, 1.98, w, 3.32, S.lilac, 0.18),
        text(x + 0.16, 2.14, w - 0.3, 3.05, list.join("\n"), { size: fitSize(list, w - 0.58, 3.0, 13), bullets: true })];
    }))];
  },

  // the heading fills a plum panel on the left, the points run down the right
  plan: ({ title, points }) => chunks(points, 12).map((some, p, all) => ({ name: "Action plan", bg: S.white, items: [
    round(0.3, 0.3, 3.0, 5.02, S.plum, 0.22), oval(0.6, 0.62, 0.7, 0.7, S.amber), oval(1.12, 0.98, 0.42, 0.42, S.coral),
    bold(0.55, 1.75, 2.6, 2.2, title.replace("Action Plan", "\nAction Plan"), { size: 27, color: S.white, valign: "middle" }),
    ...(all.length > 1 ? [text(0.55, 4.5, 2.5, 0.3, `${p + 1} of ${all.length}`, { size: 12, color: S.amber })] : []),
    ...listGrid(some.length, { x: 3.55, y: 0.35, w: 6.1, h: 4.95, cols: some.length > 7 ? 2 : 1, maxRow: 0.8, gap: 0.2 }).flatMap((r, i) => [
      ...circle(r.x, r.y + (r.h - 0.44) / 2, 0.44, p * 12 + i, p * 12 + i + 1, 11),
      text(r.x + 0.58, r.y + 0.04, r.w - 0.6, r.h - 0.08, some[i], { size: fitSize([some[i]], r.w - 0.7, r.h - 0.12, 15, { gap: 0 }), valign: "middle" })]),
  ] })),

  thanks: ({ line }) => ({ name: "Thank you", bg: S.coral, items: [
    oval(6.9, 0.45, 2.7, 2.7, S.amber), oval(5.95, 2.5, 1.6, 1.6, S.plum), oval(7.85, 3.35, 1.8, 1.8, S.teal), oval(0.45, 4.35, 0.75, 0.75, S.berry),
    bold(0.7, 1.7, 6, 1.2, "Thank You", { size: 52, color: S.white, valign: "middle" }),
    round(0.7, 3.15, 5.0, 0.5, S.white, 0.25), bold(0.7, 3.15, 5.0, 0.5, line, { size: oneLine(line, 4.7, 12, 0.64), color: S.plum, align: "center", valign: "middle" }),
  ] }),
};
