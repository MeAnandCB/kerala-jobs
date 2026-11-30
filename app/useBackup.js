// Keeps the Google Sheet backup up to date: a little after something is saved to Firebase, it is copied to the sheet.
// A change that has not reached the sheet yet is remembered, and sent the next time the app is open.
import { useCallback, useEffect, useRef, useState } from "react";
import { useStored } from "./parts";

const PAUSE = 10_000, APART = 60_000, AGAIN = 300_000; // wait after a change, between two backups, and after a failure
export const SAVED = "kph-saved"; // announced after Firebase confirms a save

async function ask(options) {
  const response = await fetch("/api/backup", options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(data.error || "Could not reach the backup"), { link: data.link });
  return data;
}
const send = (body) => ask({ method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export function useBackup() {
  const [info, setInfo] = useState(null);
  const [due, setDue] = useStored("kph-backup-due", 0); // when the newest change not yet in the sheet was saved
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(null); // { message, link }
  const last = useRef(0);

  const load = useCallback(() => ask().then(setInfo).catch(() => {}), []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const note = () => setDue(Date.now());
    addEventListener(SAVED, note);
    return () => removeEventListener(SAVED, note);
  }, [setDue]);

  const connected = !!info?.sheetId;
  const act = useCallback(async (body) => {
    const started = Date.now();
    setBusy(true); last.current = started;
    try {
      setInfo(await send(body)); setProblem(null);
      setDue((d) => (d > started ? d : 0)); // a change made meanwhile still has to go
      return true;
    } catch (e) { setProblem({ message: e.message, link: e.link }); return false; }
    finally { setBusy(false); }
  }, [setDue]);

  useEffect(() => {
    if (!due || !connected || busy) return;
    // the longer wait is for trying the same changes again: a newer change goes after the usual wait
    const wait = Math.max(PAUSE, last.current + (problem && due <= last.current ? AGAIN : APART) - Date.now());
    const timer = setTimeout(() => act({ action: "run" }), wait);
    // leaving the page sends it at once
    const leave = () => { if (document.visibilityState === "hidden") { clearTimeout(timer); act({ action: "run" }); } };
    document.addEventListener("visibilitychange", leave);
    return () => { clearTimeout(timer); document.removeEventListener("visibilitychange", leave); };
  }, [due, connected, busy, problem, act]);

  return {
    info, busy, problem, waiting: !!due && connected, reload: load,
    connect: (link) => act({ action: "connect", link }),
    run: () => act({ action: "run" }),
    stop: () => act({ action: "stop" }),
  };
}
