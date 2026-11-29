// Rules for the shortlist and verified marks that are saved in Firebase. Used by both the browser and the server.
// A "mark" is { saved, verified, openings }. A "patch" holds only the parts that changed, so a browser with
// old information cannot undo what was done on another device.
import { COURSES } from "./courses.js";

const link = (v) => typeof v === "string" && v.length <= 2000 && /^https?:\/\//i.test(v);
const text = (v, fallback = "") => (typeof v === "string" && v ? v.slice(0, 300) : fallback);

// The job's details are saved with its mark, so another device can list it too. The long description is left out.
export function cleanJob(j) {
  if (!j || !text(j.title) || !text(j.company)) return null;
  return {
    title: text(j.title), company: text(j.company), city: text(j.city, "NA"), source: text(j.source, "NA"),
    posted: text(j.posted, "NA"), closing: text(j.closing, "NA"), openings: text(j.openings, "NA"),
    courses: (Array.isArray(j.courses) ? j.courses : []).filter((c) => Object.hasOwn(COURSES, c)),
  };
}

// Checks one change sent by the browser. Returns null if there is nothing valid to save.
export function cleanChange(change) {
  if (!link(change?.url)) return null;
  const { saved, verified, openings } = change.patch || {}, patch = {};
  if (typeof saved === "boolean") patch.saved = saved;
  if (typeof verified === "string" && /^(\d{4}-\d{2}-\d{2})?$/.test(verified)) patch.verified = verified;
  if (typeof openings === "string" && /^\d{0,9}$/.test(openings)) patch.openings = openings;
  return Object.keys(patch).length ? { url: change.url, patch, job: cleanJob(change.job) } : null;
}

// Adds a change to what is still waiting to be sent for a job. `mark` is how the job is marked before this change.
export function changePatch(waiting, mark, change) {
  const patch = { ...waiting, ...change }, next = { ...mark, ...change };
  // a job that is now being shortlisted or verified takes along an openings number typed earlier
  if ((change.saved || change.verified) && next.openings !== undefined) patch.openings = next.openings;
  return patch;
}

// Combines this browser's marks with the saved records. Firebase wins, except for changes still waiting to be sent.
// Marks that Firebase has never seen (made before it was connected) are queued for saving.
export function mergeCloud(marks, waiting, records) {
  const merged = { ...marks }, queue = { ...waiting }, known = new Set();
  for (const r of records) {
    known.add(r.url);
    const mark = { ...marks[r.url], saved: !!r.saved, verified: r.verified || "" };
    if (typeof r.openings === "string") mark.openings = r.openings;
    merged[r.url] = { ...mark, ...queue[r.url] };
  }
  for (const [url, m] of Object.entries(marks)) {
    if (known.has(url) || !(m.saved || m.verified)) continue;
    queue[url] = {
      ...(m.saved && { saved: true }), ...(m.verified && { verified: m.verified }),
      ...(m.openings !== undefined && { openings: m.openings }),
    };
  }
  return { marks: merged, waiting: queue };
}

// Shortlisted and verified jobs that Firebase knows about, shaped like any other job in the list
export const cloudJobs = (records) => records
  .filter((r) => (r.saved || r.verified) && link(r.url) && cleanJob(r.job))
  .map((r) => ({ ...cleanJob(r.job), url: r.url }));
