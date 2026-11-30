// One report slide drawn on screen. Everything is placed in percent of the slide, so it scales to any width.
import { memo } from "react";
import { TABLE } from "../../lib/designs/classic.js";

const x = (v) => `${v * 10}%`, y = (v) => `${(v / 5.625) * 100}%`;
const inch = (v) => `${v * 10}cqw`, point = (v) => `${(v / 720) * 100}cqw`;
const place = (i) => ({ left: x(i.x), top: y(i.y), width: x(i.w), height: i.h === undefined ? undefined : y(i.h) });
const colour = (v) => "#" + v;
const ENDS = { top: "flex-start", middle: "center", bottom: "flex-end" };
const FONTS = { serif: "Georgia, 'Times New Roman', serif", sans: "Arial, Helvetica, sans-serif", "Trebuchet MS": "'Trebuchet MS', 'Segoe UI', Arial, sans-serif", Verdana: "Verdana, Geneva, 'DejaVu Sans', sans-serif" };

export default memo(function Slide({ slide, label }) {
  return (
    <div className="slide" role="img" aria-label={label} style={{ background: colour(slide.bg) }}>
      {slide.items.map((item, n) => {
        if (item.t === "box" || item.t === "oval") return <div key={n} style={{ ...place(item), background: colour(item.fill), borderRadius: item.t === "oval" ? "50%" : item.radius ? inch(item.radius) : undefined,
          boxShadow: item.line ? `inset 0 0 0 ${point(0.75)} ${colour(item.line)}` : undefined }} />;
        if (item.t === "poly") return <div key={n} style={{ left: 0, top: 0, width: "100%", height: "100%", background: colour(item.fill), clipPath: `polygon(${item.pts.map(([a, b]) => `${x(a)} ${y(b)}`).join(",")})` }} />;
        if (item.t === "text") {
          const style = { ...place(item), display: "flex", flexDirection: "column", justifyContent: ENDS[item.valign], textAlign: item.align, fontSize: point(item.size),
            color: colour(item.color), fontWeight: item.bold ? 700 : 400, fontFamily: FONTS[item.font || (item.serif ? "serif" : "sans")], letterSpacing: item.track ? point(item.track) : undefined };
          return <div key={n} style={style}>{item.bullets ? <ul>{item.text.split("\n").map((v, i) => <li key={i}>{v}</li>)}</ul> : <span>{item.text}</span>}</div>;
        }
        const columns = item.colW.map((w) => `${(w / item.w) * 100}%`).join(" "), look = item.style || TABLE;
        const row = (cells, height, style, key) => <div key={key} className="slide-row" style={{ gridTemplateColumns: columns, height: inch(height), ...style }}>{cells.map((v, i) => <span key={i}>{v}</span>)}</div>;
        return (
          <div key={n} className={`slide-table${look.lines === "rows" ? " ruled" : ""}`} style={{ ...place(item), fontFamily: FONTS.sans, fontSize: point(item.size), "--rule": colour(look.border) }}>
            {row(item.head, item.headH, { background: colour(look.head.fill), color: colour(look.head.color), fontWeight: 700 }, "head")}
            {item.rows.map((r, i) => row(r.cells, r.h, { background: colour(r.fill || look.rows[i % 2]), color: colour(look.color), fontWeight: r.bold ? 700 : 400 }, i))}
          </div>);
      })}
    </div>);
});
