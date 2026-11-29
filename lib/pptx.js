// Writes the slides of lib/report.js as a PowerPoint file. The tables and texts stay editable in PowerPoint.
import { C } from "./report.js";

const SERIF = "Georgia", SANS = "Arial";

export function draw(pptx, slides) {
  pptx.layout = "LAYOUT_16x9"; // 10 × 5.625 inches
  for (const { bg, items } of slides) {
    const slide = pptx.addSlide();
    slide.background = { color: bg };
    for (const item of items) {
      const { t, x, y, w, h, fill } = item;
      if (t === "box") slide.addShape("rect", { x, y, w, h, fill: { color: fill }, line: item.line ? { color: item.line, width: 0.75 } : { type: "none" } });
      else if (t === "poly") {
        const xs = item.pts.map((p) => p[0]), ys = item.pts.map((p) => p[1]), left = Math.min(...xs), top = Math.min(...ys);
        slide.addShape("custGeom", { x: left, y: top, w: Math.max(...xs) - left, h: Math.max(...ys) - top, fill: { color: fill }, line: { type: "none" },
          points: [...item.pts.map(([px, py]) => ({ x: px - left, y: py - top })), { close: true }] });
      } else if (t === "text") {
        if (!item.text) continue;
        const lines = item.text.split("\n");
        const runs = item.bullets ? lines.map((text, i) => ({ text, options: { bullet: { indent: 14 }, breakLine: i < lines.length - 1, paraSpaceAfter: item.size * 0.5 } })) : item.text;
        slide.addText(runs, { x, y, w, h, margin: 0, fontSize: item.size, fontFace: item.serif ? SERIF : SANS, color: item.color, bold: !!item.bold, align: item.align, valign: item.valign });
      } else {
        const cell = (text, options) => ({ text: String(text), options });
        const rows = [item.head.map((v) => cell(v, { bold: true, color: C.white, fill: { color: C.sky } })),
          ...item.rows.map((row, i) => row.cells.map((v) => cell(v, { color: C.ink, fill: { color: i % 2 ? C.stripe : C.white } })))];
        slide.addTable(rows, { x, y, w, colW: item.colW, rowH: [item.headH, ...item.rows.map((r) => r.h)], fontSize: item.size, fontFace: SANS,
          valign: "middle", margin: 0.05, border: { type: "solid", pt: 0.5, color: C.line }, autoPage: false });
      }
    }
  }
  return pptx;
}

// Corrects two faults in the library's output that can make PowerPoint offer to "repair" the file: shapes on a
// slide sharing a number, and a contents list naming parts that are not in the file.
export async function tidy(data, JSZip) {
  const zip = await JSZip.loadAsync(data);
  for (const name of Object.keys(zip.files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n))) {
    let id = 0;
    zip.file(name, (await zip.file(name).async("string")).replace(/(<p:cNvPr id=")\d+(")/g, (_, a, b) => a + ++id + b));
  }
  const types = "[Content_Types].xml";
  zip.file(types, (await zip.file(types).async("string")).replace(/<Override PartName="\/([^"]+)"[^>]*\/>/g, (all, part) => (zip.file(part) ? all : "")));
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
