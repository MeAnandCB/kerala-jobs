// What the side menu button shows: an error screen first. "Try again" asks for the password, and a wrong one
// returns to the error screen. Nothing is remembered, so a refresh starts with the menu closed.
import { useState } from "react";
import { useEscape } from "./parts";

export default function MenuLock({ onOpen, onClose }) {
  const [asking, setAsking] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState(""); // only for trouble other than a wrong password
  const [busy, setBusy] = useState(false);
  const back = () => { setAsking(false); setPassword(""); setError(""); };
  useEscape(asking ? back : onClose);
  async function check(e) {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      const r = await fetch("/api/unlock", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) });
      if (r.ok) return onOpen();
      if (r.status === 401) back();
      else setError((await r.json()).error);
    } catch { setError("Could not check the password. Check that the app is still running."); }
    setBusy(false);
  }
  return (
    <div className="lock-screen" role="dialog" aria-modal="true" aria-label={asking ? "Enter password" : "Something went wrong"}>
      {!asking ? (
        <div className="lock-error">
          <img src="/error-art.svg" alt="" />
          <h1>Something went wrong</h1>
          <p>Refresh the page</p>
          <button type="button" className="lock-retry" onClick={() => { setBusy(false); setAsking(true); }} autoFocus>Try again</button>
        </div>
      ) : (
        <form className="modal fields" onSubmit={check}>
          <h3 className="full">Enter password</h3>
          <label className="full">Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="off" required autoFocus /></label>
          {error && <p className="full urgent" role="alert">{error}</p>}
          <div className="choose full"><button type="button" className="btn" onClick={back}>Cancel</button><button className="btn dark" disabled={busy}>{busy ? "Checking…" : "Open"}</button></div>
        </form>)}
    </div>);
}
