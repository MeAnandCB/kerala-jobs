// The pieces every report design is drawn with. A slide is { name, bg, items }, measured in inches on a
// 10 × 5.625 slide. The same items make the preview on screen (Slide.js) and the PowerPoint file (pptx.js).
export const W = 10, H = 5.625;

export const box = (x, y, w, h, fill, extra) => ({ t: "box", x, y, w, h, fill, ...extra });
export const round = (x, y, w, h, fill, radius = 0.1, extra) => box(x, y, w, h, fill, { radius, ...extra });
export const oval = (x, y, w, h, fill, extra) => ({ t: "oval", x, y, w, h, fill, ...extra });
export const poly = (fill, pts) => ({ t: "poly", fill, pts });
// A function that makes text pieces with a design's usual font and colour
export const writer = (base) => (x, y, w, h, value, style) => ({ t: "text", x, y, w, h, text: String(value), size: 12, align: "left", valign: "top", ...base, ...style });

export const num = (v) => { const n = parseFloat(v); return Number.isFinite(n) ? n : null; };

// How many lines a text needs in a given width: used to size table rows and to fit long texts.
// `em` is the width of an average letter of the font, as a share of its size.
export const wraps = (value, width, size, em = 0.54) => String(value).split("\n").reduce((n, part) => n + Math.max(1, Math.ceil((part.length * size * em) / 72 / Math.max(0.2, width))), 0);
// The largest size, up to `size`, at which these lines fit the space
export const fitSize = (lines, width, height, size, { gap = 0.5, em = 0.54, least = 7 } = {}) => {
  while (size > least && lines.reduce((n, l) => n + wraps(l, width, size, em) + gap, 0) * size * 1.22 / 72 > height) size -= 0.5;
  return size;
};
// The largest size at which a short text stays on one line
export const oneLine = (value, width, size, em = 0.6, least = 9) => Math.max(least, Math.min(size, Math.floor((width * 72) / (Math.max(1, String(value).length) * em) * 2) / 2));

// "3 (2 pending)" is shown as a large 3 with a small note
export const noted = (value) => { const [, big = value, note = ""] = String(value).match(/^\s*([^(]+?)\s*(\(.*\))\s*$/) || []; return [big, note]; };

// Stretches column widths so that a table fills the given width
export const across = (columns, width = 9.1) => { const total = columns.reduce((n, c) => n + c[1], 0); return columns.map(([name, w]) => [name, +(w * width / total).toFixed(3)]); };

// Splits the lines of a table into as many slides as they need. Returns pages of { cells, h }.
export function paginate(lines, columns, { size, room, head, em = 0.54, least = 0.24, pad = 0.09 }) {
  const pages = [[]];
  let used = head;
  for (const cells of lines) {
    const h = Math.max(least, Math.max(...cells.map((v, i) => wraps(v, columns[i][1] - 0.12, size, em))) * size * 1.22 / 72 + pad);
    if (used + h > room && pages[pages.length - 1].length) { pages.push([]); used = head; }
    pages[pages.length - 1].push({ cells, h }); used += h;
  }
  return pages;
}
export const table = (x, y, columns, rows, { size, head, style }) =>
  ({ t: "table", x, y, w: columns.reduce((n, c) => n + c[1], 0), colW: columns.map((c) => c[1]), size, headH: head, head: columns.map((c) => c[0]), rows, ...(style && { style }) });

// Splits a long list of points into slides: each takes as many as fit `room` lines of the given width and size
export function byRoom(list, { width, size = 8, gap = 0.5, room }) {
  const pages = [[]];
  let used = 0;
  for (const value of list) {
    const lines = wraps(value, width, size) + gap;
    if (used + lines > room && pages[pages.length - 1].length) { pages.push([]); used = 0; }
    pages[pages.length - 1].push(value); used += lines;
  }
  return pages;
}
export const chunks = (list, size) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, i * size + size));
export const partOf = (subtitle, i, count) => subtitle + (count > 1 ? `  ·  ${i + 1} of ${count}` : "");

// Equal cards for figures, `per` to a row, the whole block centred in the area
export function cards(n, { x, y, w, h, per = n <= 4 ? n : n <= 8 ? 4 : n <= 10 ? 5 : 6, maxH, gap = 0.16, maxW = 2.6 }) {
  const rows = Math.ceil(n / per), wide = Math.min(maxW, (w - gap * (per - 1)) / per), tall = Math.min(maxH, (h - gap * (rows - 1)) / rows);
  const top = y + (h - rows * tall - gap * (rows - 1)) / 2;
  return Array.from({ length: n }, (_, i) => {
    const row = Math.floor(i / per), count = Math.min(per, n - row * per), left = x + (w - count * wide - gap * (count - 1)) / 2;
    return { x: left + (i % per) * (wide + gap), y: top + row * (tall + gap), w: wide, h: tall };
  });
}
// Rows for numbered points, in one column or two (filled downwards), centred in the area
export function listGrid(n, { x, y, w, h, cols = n > 5 ? 2 : 1, maxRow = 0.85, gap = 0.2 }) {
  const rows = Math.ceil(n / cols), tall = Math.min(maxRow, h / rows), wide = (w - gap * (cols - 1)) / cols, top = y + (h - rows * tall) / 2;
  return Array.from({ length: n }, (_, i) => ({ x: x + Math.floor(i / rows) * (wide + gap), y: top + (i % rows) * tall, w: wide, h: tall }));
}
export const two = (n) => String(n).padStart(2, "0");
