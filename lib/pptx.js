// Writes the slides of lib/report.js as a PowerPoint file. The tables and texts stay editable in PowerPoint.
import { TABLE } from "./designs/classic.js";

const SERIF = "Georgia", SANS = "Arial";

export function draw(pptx, slides) {
  pptx.layout = "LAYOUT_16x9"; // 10 × 5.625 inches
  for (const { bg, items } of slides) {
    const slide = pptx.addSlide();
    slide.background = { color: bg };
    for (const item of items) {
      const { t, x, y, w, h, fill } = item;
      if (t === "box" || t === "oval") slide.addShape(t === "oval" ? "ellipse" : item.radius ? "roundRect" : "rect",
        { x, y, w, h, fill: { color: fill }, line: item.line ? { color: item.line, width: 0.75 } : { type: "none" }, ...(item.radius && { rectRadius: Math.min(item.radius, w / 2, h / 2) }) });
      else if (t === "poly") {
        const xs = item.pts.map((p) => p[0]), ys = item.pts.map((p) => p[1]), left = Math.min(...xs), top = Math.min(...ys);
        slide.addShape("custGeom", { x: left, y: top, w: Math.max(...xs) - left, h: Math.max(...ys) - top, fill: { color: fill }, line: { type: "none" },
          points: [...item.pts.map(([px, py]) => ({ x: px - left, y: py - top })), { close: true }] });
      } else if (t === "text") {
        if (!item.text) continue;
        const lines = item.text.split("\n");
        const runs = item.bullets ? lines.map((text, i) => ({ text, options: { bullet: { indent: 14 }, breakLine: i < lines.length - 1, paraSpaceAfter: item.size * 0.5 } })) : item.text;
        slide.addText(runs, { x, y, w, h, margin: 0, isTextBox: true, fontSize: item.size, fontFace: item.font || (item.serif ? SERIF : SANS), color: item.color, bold: !!item.bold,
          align: item.align, valign: item.valign, ...(item.track && { charSpacing: item.track }) });
      } else {
        const look = item.style || TABLE;
        const cell = (text, options) => ({ text: String(text), options });
        const rows = [item.head.map((v) => cell(v, { bold: true, color: look.head.color, fill: { color: look.head.fill } })),
          ...item.rows.map((row, i) => row.cells.map((v) => cell(v, { color: look.color, bold: !!row.bold, fill: { color: row.fill || look.rows[i % 2] } })))];
        const rule = () => ({ type: "solid", pt: 0.5, color: look.border });
        slide.addTable(rows, { x, y, w, colW: item.colW, rowH: [item.headH, ...item.rows.map((r) => r.h)], fontSize: item.size, fontFace: SANS,
          valign: "middle", margin: 0.05, border: look.lines === "rows" ? [rule(), { type: "none" }, rule(), { type: "none" }] : rule(), autoPage: false });
      }
    }
  }
  return pptx;
}

// Corrects faults in the library's output that can make PowerPoint offer to "repair" the file, or stop it opening
// from a cloud drive: shapes on a slide sharing a number, a contents list naming parts that are not in the file,
// and folders listed as if they were files.
export async function tidy(data, JSZip) {
  const zip = await JSZip.loadAsync(data);
  for (const name of Object.keys(zip.files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n))) {
    let id = 0;
    zip.file(name, (await zip.file(name).async("string")).replace(/(<p:cNvPr id=")\d+(")/g, (_, a, b) => a + ++id + b));
  }
  const types = "[Content_Types].xml";
  zip.file(types, (await zip.file(types).async("string")).replace(/<Override PartName="\/([^"]+)"[^>]*\/>/g, (all, part) => (zip.file(part) ? all : "")));
  // last, because writing a file above lists its folders again. zip.remove() would take their contents too.
  for (const name of Object.keys(zip.files)) if (zip.files[name].dir) delete zip.files[name];
  return zip;
}

export async function download(slides, fileName) {
  const [{ default: PptxGenJS }, { default: JSZip }] = await Promise.all([import("pptxgenjs"), import("jszip")]);
  const zip = await tidy(await draw(new PptxGenJS(), slides).write({ outputType: "arraybuffer" }), JSZip);
  const blob = await zip.generateAsync({ type: "blob", compression: "DEFLATE", mimeType: "application/vnd.openxmlformats-officedocument.presentationml.presentation" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = fileName; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}
