// Connecting and checking the Google Sheet backup
import { useEffect, useState } from "react";
import { useEscape } from "../parts";

export const when = (iso) => new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

// the short wording and colour for the button in the top bar
export function backupState({ info, busy, problem, waiting }) {
  if (!info?.sheetId) return ["", "Google Sheet backup"];
  if (busy) return ["busy", "Backing up…"];
  if (problem) return ["bad", "Sheet backup failed"];
  if (waiting) return ["busy", "Backup due"];
  return ["ok", "Google Sheet up to date"];
}

export default function GoogleSheet({ backup, onClose, say }) {
  const { info, busy, problem, waiting } = backup;
  const [link, setLink] = useState("");
  useEscape(onClose);
  useEffect(() => { backup.reload(); }, []);
  const url = info?.sheetId && `https://docs.google.com/spreadsheets/d/${info.sheetId}/edit`;

  async function connect(e) {
    e.preventDefault();
    if (await backup.connect(link)) say("Connected. Everything is now in your Google Sheet");
  }
  const copy = () => navigator.clipboard.writeText(info.account).then(() => say("Address copied"), () => say("Select the address and copy it"));
  const failure = problem && <p className="gs-problem" role="alert">{problem.message}{problem.link && <> <a href={problem.link} target="_blank" rel="noreferrer">Open the page</a></>}</p>;

  return (
    <div className="overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal gs" role="dialog" aria-modal="true" aria-labelledby="gs-title">
        <div><h3 id="gs-title">Google Sheet backup</h3><small>Every change saved in the app is also copied to your sheet.</small></div>
        {!info ? <p role="status">Checking…</p> : !info.configured ? <p>The backup needs Firebase, which is not set up here.</p> : url ? (<>
          <p role="status">Connected to <a href={url} target="_blank" rel="noreferrer">{info.title || "your sheet"}</a>.<br />
            Last backup: {info.lastAt ? when(info.lastAt) : "not yet"}.{waiting && !problem ? " New changes will be copied shortly." : ""}</p>
          {failure}
          <small>The app rewrites the tabs it made (Connections, Interviews, Follow-up, Placements, Performance, Report notes and Saved jobs), so type your changes in the app, not in those tabs. Your own tabs are not touched.</small>
          <div className="gs-actions">
            <button type="button" className="btn" disabled={busy} onClick={() => backup.stop()}>Stop backup</button>
            <button type="button" className="btn" onClick={onClose}>Close</button>
            <button type="button" className="btn dark" disabled={busy} onClick={async () => { if (await backup.run()) say("Backup done"); }}>{busy ? "Backing up…" : "Back up now"}</button>
          </div></>) : (<form onSubmit={connect}>
          <ol>
            <li>Turn on the <a href={`https://console.cloud.google.com/apis/library/sheets.googleapis.com?project=${encodeURIComponent(info.project)}`} target="_blank" rel="noreferrer">Google Sheets API</a> for your Firebase project (press <b>Enable</b>).</li>
            <li>In your Google Sheet press <b>Share</b>, add this address as <b>Editor</b>, and set General access to <b>Restricted</b>.
              <span className="gs-account"><code>{info.account}</code><button type="button" className="btn" onClick={copy}>Copy</button></span></li>
            <li>Paste the sheet’s link here.</li>
          </ol>
          <input aria-label="Google Sheet link" required placeholder="https://docs.google.com/spreadsheets/d/…" value={link} onChange={(e) => setLink(e.target.value)} />
          {failure}
          <div className="choose"><button type="button" className="btn" onClick={onClose}>Cancel</button><button className="btn dark" disabled={busy}>{busy ? "Copying…" : "Connect and back up"}</button></div>
        </form>)}
      </div>
    </div>);
}
