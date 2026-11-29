// Keeps the shortlist and verified marks in step with Firebase. The browser keeps its own copy, so marking
// works even while Firebase cannot be reached; waiting changes are sent when it is back.
import { useCallback, useEffect, useMemo, useState } from "react";
import { changePatch, cloudJobs, mergeCloud } from "../lib/marks";
import { useStored } from "./parts";
import { SAVED } from "./useBackup";

const RETRY = 30_000;

async function ask(options) {
  const response = await fetch("/api/marks", options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Could not reach Firebase");
  return data;
}

export function useCloudMarks(findJob) {
  const [marks, setMarks] = useStored("kph-marks", {});
  const [waiting, setWaiting] = useStored("kph-marks-waiting", {}); // changes Firebase has not confirmed yet
  const [records, setRecords] = useState(null);
  const [cloud, setCloud] = useState({ state: "checking", note: "" }); // checking, off, ok or error
  const [sending, setSending] = useState(false);

  const load = useCallback(() => ask().then((data) => {
    if (!data.configured) { setCloud({ state: "off", note: "" }); return setWaiting({}); }
    setRecords(data.records);
    setCloud({ state: "ok", note: "" });
  }).catch((e) => setCloud({ state: "error", note: e.message })), [setWaiting]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (cloud.state !== "error") return;
    const timer = setInterval(load, RETRY);
    return () => clearInterval(timer);
  }, [cloud.state, load]);

  // runs each time the saved records arrive
  useEffect(() => {
    if (!records) return;
    const result = mergeCloud(marks, waiting, records);
    setMarks(result.marks); setWaiting(result.waiting);
  }, [records]);

  // sends waiting changes one request at a time, after a short pause so that typing is sent once
  useEffect(() => {
    const batch = Object.entries(waiting).slice(0, 100);
    if (cloud.state !== "ok" || sending || !batch.length) return;
    const timer = setTimeout(async () => {
      setSending(true);
      try {
        const changes = batch.map(([url, patch]) => ({ url, patch, job: findJob(url) }));
        await ask({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ changes }) });
        dispatchEvent(new Event(SAVED));
        // a job changed again while this was being sent stays in the queue
        setWaiting((w) => { const left = { ...w }; for (const [url, patch] of batch) if (left[url] === patch) delete left[url]; return left; });
      } catch (e) { setCloud({ state: "error", note: e.message }); }
      setSending(false);
    }, 800);
    return () => clearTimeout(timer);
  }, [waiting, cloud.state, sending]);

  function mark(url, change) {
    setMarks((m) => ({ ...m, [url]: { ...m[url], ...change } }));
    if (cloud.state !== "off") setWaiting((w) => ({ ...w, [url]: changePatch(w[url], marks[url], change) }));
  }

  const extraJobs = useMemo(() => cloudJobs(records || []), [records]);
  return { marks, mark, extraJobs, cloud, unsent: Object.keys(waiting).length };
}
