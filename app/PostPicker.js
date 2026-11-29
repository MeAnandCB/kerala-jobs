"use client";
import { useState } from "react";
import { postText } from "../lib/post";
import Icon from "./Icon";
import { useEscape } from "./parts";

// Popup for choosing which lines of the job post to copy. Every line found on the job page starts ticked.
export default function PostPicker({ fields, onCopy, onClose }) {
  const [off, setOff] = useState({});
  const found = fields.filter((f) => f.value);
  const missing = fields.filter((f) => !f.value).map((f) => f.name);
  const chosen = found.filter((f) => !off[f.name]);
  const text = postText(chosen);
  useEscape(onClose);

  return (
    <div className="overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal picker" role="dialog" aria-modal="true" aria-labelledby="picker-title">
        <header>
          <h3 id="picker-title">Create job post</h3>
          <p className="muted">Tick the lines you want. The preview shows the exact message that will be copied.</p>
        </header>
        <section className="picker-fields">
          <div className="picker-label"><b>Fields</b><small>{chosen.length} of {found.length} selected</small></div>
          <div className="picks">{found.map((f) => (
            <label key={f.name}>
              <input type="checkbox" checked={!off[f.name]} onChange={() => setOff((o) => ({ ...o, [f.name]: !o[f.name] }))} />
              <span><b>{f.name}</b><small>{f.value.trim()}</small></span>
            </label>))}
          </div>
          {missing.length > 0 && <p className="muted">Not found for this job: {missing.join(", ")}</p>}
        </section>
        <section className="picker-preview">
          <div className="picker-label"><b>Message preview</b></div>
          <pre className="preview" tabIndex={0} aria-label="Message preview">{text}</pre>
        </section>
        <footer>
          <button className="btn" onClick={onClose}>Cancel</button>
          <button className="btn dark" disabled={!chosen.length} onClick={() => onCopy(text)}><Icon name="copy" />Copy job post</button>
        </footer>
      </div>
    </div>);
}
