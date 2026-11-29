// Keeps "My Sheets" in step with Firebase. Edits appear at once and wait in this browser until Firebase has
// confirmed them. Without Firebase, the sheets are stored in this browser.
import { useCallback, useEffect, useMemo, useState } from "react";
import { applyChanges, joinChange } from "../../lib/sheets";
import { useStored } from "../parts";
import { SAVED } from "../useBackup";

const RETRY = 30_000, BATCH = 200;

async function ask(options) {
  const response = await fetch("/api/sheets", options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Could not reach Firebase");
  return data;
}

const byId = (rows) => Object.fromEntries(rows.map((r) => [r.id, r]));

export function useSheets(enabled) {
  const [saved, setSaved] = useState(null); // what Firebase holds
  const [local, setLocal] = useStored("kph-sheets-local", {}); // used only without Firebase
  const [waiting, setWaiting] = useStored("kph-sheets-waiting", {}); // changes Firebase has not confirmed yet
  const [cloud, setCloud] = useState({ state: "checking", note: "" }); // checking, off, ok or error
  const [sending, setSending] = useState(false);

  const load = useCallback(() => ask().then((data) => {
    if (!data.configured) return setCloud({ state: "off", note: "" });
    setSaved(byId(data.rows));
    setCloud({ state: "ok", note: "" });
  }).catch((e) => setCloud({ state: "error", note: e.message })), []);

  useEffect(() => { if (enabled) load(); }, [enabled, load]);
  useEffect(() => {
    if (cloud.state !== "error") return;
    const timer = setInterval(load, RETRY);
    return () => clearInterval(timer);
  }, [cloud.state, load]);

  // changes typed before it was known that there is no Firebase move into the browser's copy
  useEffect(() => {
    if (cloud.state !== "off" || !Object.keys(waiting).length) return;
    setLocal((rows) => applyChanges(rows, Object.values(waiting))); setWaiting({});
  }, [cloud.state, waiting]);

  // sends waiting changes one request at a time, after a short pause so that typing is sent once
  useEffect(() => {
    const batch = Object.values(waiting).slice(0, BATCH);
    if (cloud.state !== "ok" || sending || !batch.length) return;
    const timer = setTimeout(async () => {
      setSending(true);
      try {
        await ask({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ changes: batch }) });
        setSaved((rows) => applyChanges(rows, batch));
        dispatchEvent(new Event(SAVED));
        // a line changed again while this was being sent stays in the queue
        setWaiting((w) => { const left = { ...w }; for (const c of batch) if (left[c.id] === c) delete left[c.id]; return left; });
      } catch (e) { setCloud({ state: "error", note: e.message }); }
      setSending(false);
    }, 800);
    return () => clearTimeout(timer);
  }, [waiting, cloud.state, sending]);

  const change = useCallback((changes) => {
    if (cloud.state === "off") return setLocal((rows) => applyChanges(rows, changes));
    setWaiting((w) => { const next = { ...w }; for (const c of changes) next[c.id] = joinChange(next[c.id], c); return next; });
  }, [cloud.state, setLocal, setWaiting]);

  const rows = useMemo(() => Object.values(applyChanges((cloud.state === "off" ? local : saved) || {}, Object.values(waiting))).filter((r) => r.cells),
    [cloud.state, local, saved, waiting]);
  const unsent = Object.keys(waiting).length;
  // true once the saved lines have arrived (or there is no Firebase)
  const loaded = cloud.state === "off" || saved !== null;
  return { rows, change, cloud, unsent, loaded, retry: load };
}
