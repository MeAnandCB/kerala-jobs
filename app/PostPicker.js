"use client";
import { useEffect, useState } from "react";
import { postText } from "../lib/post";

// Popup for choosing which lines of the job post to copy. Every line found on the job page starts ticked.
export default function PostPicker({ fields, onCopy, onClose }) {
  const [off, setOff] = useState({});
  const found = fields.filter((f) => f.value);
  const missing = fields.filter((f) => !f.value).map((f) => f.name);
  const chosen = found.filter((f) => !off[f.name]);
  const text = postText(chosen);
  useEffect(() => {
    const key = (e) => e.key === "Escape" && onClose();
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [onClose]);

  return (
    <div className="overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="picker-title">
        <h3 id="picker-title">Select fields to copy</h3>
        <div className="picks">{found.map((f) => (
          <label key={f.name}>
            <input type="checkbox" checked={!off[f.name]} onChange={() => setOff((o) => ({ ...o, [f.name]: !o[f.name] }))} />
            <span><b>{f.name}</b><small>{f.value.trim()}</small></span>
          </label>))}
        </div>
        {missing.length > 0 && <p className="muted">Not found for this job: {missing.join(", ")}</p>}
        <b>Preview</b>
        <pre className="preview">{text}</pre>
        <div className="choose">
          <button onClick={onClose}>Cancel</button>
          <button className="primary" disabled={!chosen.length} onClick={() => onCopy(text)}>⧉ Copy</button>
        </div>
      </div>
    </div>);
}
