// A table that behaves like a spreadsheet: type in any cell, move with Enter and the arrow keys, paste a block
// copied from Excel or Google Sheets, and start a new line by typing in the empty row at the bottom.
import { Fragment, useRef, useState } from "react";
import Icon from "../Icon";

const letter = (i) => (i >= 26 ? letter(Math.floor(i / 26) - 1) : "") + String.fromCharCode(65 + (i % 26));
export const newId = () => "r" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

// Text copied from a spreadsheet: tabs between cells, new lines between rows, quotes round cells with line breaks
export function readBlock(text) {
  const rows = [[""]];
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i], row = rows[rows.length - 1], last = row.length - 1;
    if (quoted) { if (ch === '"' && text[i + 1] === '"') { row[last] += '"'; i++; } else if (ch === '"') quoted = false; else row[last] += ch; }
    else if (ch === '"' && !row[last]) quoted = true;
    else if (ch === "\t") row.push("");
    else if (ch === "\n") rows.push([""]);
    else if (ch !== "\r") row[last] += ch;
  }
  if (rows.length > 1 && rows[rows.length - 1].every((v) => !v)) rows.pop();
  return rows;
}

// columns: [{ key, label, width, colour, fixed }]   lines: [{ id, cells }]
// onEdit([{ line, id, cells }]) receives edits; `line` is missing for a new one. Without onDelete there is no empty row.
export default function Grid({ label, columns, lines, onEdit, onDelete, groups, numbered, canAdd = !!onDelete }) {
  const spare = useRef(newId());
  if (lines.some((l) => l.id === spare.current)) spare.current = newId();
  const [removing, setRemoving] = useState("");
  const table = useRef(null);
  const shown = canAdd ? [...lines, { id: spare.current, cells: {}, spare: true }] : lines;

  const focus = (r, c) => { const el = table.current.querySelector(`[data-at="${r}:${c}"]`); if (el) { el.focus(); el.select(); } return !!el; };
  function keys(e, r, c) {
    const el = e.target;
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Enter" && !e.shiftKey && !e.altKey) { e.preventDefault(); focus(r + 1, c); }
    else if (e.key === "ArrowDown" && el.selectionEnd === el.value.length) { if (focus(r + 1, c)) e.preventDefault(); }
    else if (e.key === "ArrowUp" && el.selectionStart === 0) { if (focus(r - 1, c)) e.preventDefault(); }
  }
  function paste(e, r, c) {
    const text = e.clipboardData.getData("text/plain");
    if (!/[\t\n]/.test(text.replace(/\r?\n$/, ""))) return; // one cell: the browser pastes it as usual
    e.preventDefault();
    const edits = readBlock(text).flatMap((values, i) => {
      const line = shown[r + i];
      if (!line && !canAdd) return [];
      const cells = {};
      values.forEach((v, j) => { const column = columns[c + j]; if (column && !column.fixed) cells[column.key] = v.trim(); });
      return Object.keys(cells).length ? [{ line: line?.spare ? undefined : line, id: line?.id || newId(), cells }] : [];
    });
    onEdit(edits);
  }

  return (
    <div className="xl">
      <table ref={table} aria-label={label} style={{ width: 46 + columns.reduce((n, c) => n + c.width, 0) + (onDelete ? 66 : 0) }}>
        <colgroup><col style={{ width: 46 }} />{columns.map((c) => <col key={c.key} style={{ width: c.width }} />)}{onDelete && <col style={{ width: 66 }} />}</colgroup>
        <thead>
          <tr className="xl-letters"><th />{columns.map((c, i) => <th key={c.key}>{letter(i)}</th>)}{onDelete && <th />}</tr>
          {groups}
          <tr className="xl-head"><th className="xl-num">1</th>{columns.map((c) => <th key={c.key} scope="col" style={c.colour ? { background: c.colour } : undefined}>{c.label}</th>)}{onDelete && <th className="xl-act"><span className="sr">Delete line</span></th>}</tr>
        </thead>
        <tbody>{shown.map((line, r) => (
          <tr key={line.id} className={line.spare ? "spare" : undefined}>
            <th className="xl-num" scope="row">{line.spare ? <Icon name="plus" size={11} /> : r + 2}</th>
            {columns.map((c, i) => {
              const value = line.cells[c.key] ?? "";
              const name = `${c.label || c.key}, row ${r + 2}`;
              if (c.fixed) return <td key={c.key} className="xl-fixed">{c.key === numbered ? (line.spare ? "" : r + 1) : value}</td>;
              return (
                <td key={c.key}><div className={c.options ? "xl-cell has-list" : "xl-cell"} data-v={value + " "}>
                  <textarea rows={1} data-at={`${r}:${i}`} aria-label={name} value={value} placeholder={line.spare && i === columns.findIndex((x) => !x.fixed) ? "Type to add a line" : ""}
                    onChange={(e) => onEdit([{ line: line.spare ? undefined : line, id: line.id, cells: { [c.key]: e.target.value } }])}
                    onKeyDown={(e) => keys(e, r, i)} onPaste={(e) => paste(e, r, i)} />
                  {c.options && <span className="xl-list"><Icon name="chevron" size={12} />
                    <select aria-label={`Choose ${name}`} title="Choose from the list" value={c.options.includes(value) ? value : "-"}
                      onChange={(e) => onEdit([{ line: line.spare ? undefined : line, id: line.id, cells: { [c.key]: e.target.value } }])}>
                      <option value="-" disabled hidden>Choose</option>
                      {c.options.map((o) => <option key={o} value={o}>{o}</option>)}
                      {value && <option value="">Clear this cell</option>}
                    </select>
                  </span>}
                </div></td>);
            })}
            {onDelete && <td className="xl-act">{!line.spare && (removing === line.id
              ? <button type="button" className="xl-sure" autoFocus onBlur={() => setRemoving("")} onClick={() => onDelete(line)}>Delete?</button>
              : <button type="button" className="xl-del" aria-label={`Delete row ${r + 2}`} title="Delete this line" onClick={() => setRemoving(line.id)}><Icon name="close" size={12} /></button>)}</td>}
          </tr>))}
        </tbody>
      </table>
    </div>);
}

// The month blocks side by side, as in the monthly company sheet
export function Blocks({ blocks, onEdit, onOpen }) {
  const longest = Math.max(0, ...blocks.map((b) => b.lines.length));
  let n = 0;
  return (
    <div className="xl">
      <table aria-label="All months side by side" style={{ width: 46 + blocks.reduce((w, b) => w + b.columns.reduce((x, c) => x + c.width, 0), 0) }}>
        <colgroup><col style={{ width: 46 }} />{blocks.flatMap((b) => b.columns.map((c) => <col key={b.month + c.key} style={{ width: c.width }} />))}</colgroup>
        <thead>
          <tr className="xl-letters"><th />{blocks.flatMap((b) => b.columns.map((c) => <th key={b.month + c.key}>{letter(n++)}</th>))}</tr>
          <tr className="xl-head"><th className="xl-num">1</th>{blocks.map((b) => (
            <Fragment key={b.month}>{b.columns.map((c, i) => <th key={c.key} scope="col" style={{ background: b.colour }}>
              {i === 0 ? <button type="button" title={`Open ${c.label} to add lines`} onClick={() => onOpen(b.month)}>{c.label}<Icon name="chevron" size={11} /></button> : c.label}</th>)}</Fragment>))}</tr>
        </thead>
        <tbody>{Array.from({ length: longest }, (_, r) => (
          <tr key={r}><th className="xl-num" scope="row">{r + 2}</th>{blocks.map((b) => b.columns.map((c) => {
            const line = b.lines[r];
            if (!line) return <td key={b.month + c.key} />;
            const value = line.cells[c.key] ?? "";
            return <td key={b.month + c.key}><div className="xl-cell" data-v={value + " "}><textarea rows={1} aria-label={`${c.label}, row ${r + 2}`} value={value} onChange={(e) => onEdit([{ line, id: line.id, cells: { [c.key]: e.target.value } }])} /></div></td>;
          }))}</tr>))}
        </tbody>
      </table>
    </div>);
}
