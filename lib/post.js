// Builds the message the HR team shares with students. A detail the job page does not state is never guessed:
// its whole line is left out. The job link and company name are deliberately left out too.
import { level } from "./courses";

const BULLET = /^\s*(?:[•●▪◦·*-]|\d{1,2}[.)])\s+/;
const clean = (s) => String(s || "").replace(BULLET, "").replace(/https?:\/\/\S+|\*\*|Originally posted on Himalayas/gi, "").replace(/\s+/g, " ").trim();

// "Label: value" on one line, or the label alone with its value on the next line
function labelled(lines, label, valid = Boolean) {
  for (let i = 0; i < lines.length; i++) {
    const m = label.exec(clean(lines[i]));
    if (!m) continue;
    const value = m[1].trim() || clean(lines[i + 1]);
    if (value.length <= 150 && valid(value)) return value;
  }
  return "";
}

const DEGREE = /\b(?:b\.?\s?tech|m\.?\s?tech|b\.e\b|mca|bca|b\.?\s?sc|m\.?\s?sc|mba|bba|b\.?com|diploma|bachelor(?:['’]?s)?|master['’]s|degree(?!\s+of\b)|(?:post[- ]?)?graduat(?:es?|ion))(?![a-z])/i;

const qualification = (lines) =>
  labelled(lines, /^(?:educational\s+qualifications?|qualifications?|education)\s*[:–-]\s*(.*)$/i, (v) => DEGREE.test(v))
  || clean(lines.find((l) => l.length <= 200 && DEGREE.test(l)));

const stipend = (lines) =>
  labelled(lines, /^(?:(?:monthly|annual|estimated)\s+)?(?:stipend|salary|pay|ctc|compensation)(?:\s+(?:range|package))?\*?\s*[:–-]?\s*(.*)$/i,
    (v) => /₹|\bINR\b|\bRs\.?\s*\d|\d,\d{3}|\d\s*(?:LPA|k\b|lakh)|performance[- ]based|unpaid/i.test(v)).replace(/\.00\b/g, "");

const MODES = [
  ["Walk-in", /\bwalk[- ]?in\s+(?:interview|drive|selection)/i],
  ["Online", /\b(?:online|virtual|video|zoom)\s+interview/i],
  ["Telephonic", /\b(?:telephonic|phone)\s+interview/i],
  ["Offline", /\b(?:offline|in[- ]person|face[- ]to[- ]face|direct)\s+interview/i],
];
const interview = (lines) =>
  labelled(lines, /^(?:interview\s+mode|mode\s+of\s+interview)\s*[:–-]\s*(.*)$/i)
  || MODES.filter(([, r]) => lines.some((l) => r.test(l))).map(([name]) => name).join(" / ");

// Up to six lines listed under the heading at `at`, stopping where the next heading starts
function section(lines, at) {
  const items = [];
  let bullets = false;
  for (const line of lines.slice(at + 1)) {
    const bullet = BULLET.test(line);
    const heading = !bullet && (line.endsWith(":") || (line.length <= 40 && !/[.,;·]/.test(line)));
    if (!items.length) { if (heading) continue; bullets = bullet; }
    else if (heading || (bullets && !bullet)) break;
    const item = clean(line);
    if (item && item.length <= 200 && !DEGREE.test(item)) items.push(item);
    if (items.length === 6) break;
  }
  return items;
}

function skills(lines) {
  const inline = labelled(lines, /^(?:(?:required|preferred|key|technical|must[- ]have)\s+)?skills(?:\s+required)?\s*:\s*(.+)$/i);
  if (inline) return [inline];
  for (const name of [/\bskills?\b/i, /requirements|must[- ]have/i]) {
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i];
      if (BULLET.test(l) || l.length > 60 || l.endsWith(".") || !name.test(l) || /system|set[- ]?up|hardware|alternative|nice[- ]to[- ]have|bonus/i.test(l)) continue;
      const items = section(lines, i);
      if (items.length) return items;
    }
  }
  return [];
}

const SPAN = "(\\d+(?:\\.\\d+)?)\\s*(?:(?:-|–|—|to)\\s*(\\d+(?:\\.\\d+)?)\\s*)?(\\+?)\\s*(years?|yrs?|months?)";
const EXPERIENCE = [
  new RegExp(`${SPAN}[^.]{0,60}?\\bexp(?:erience)?\\b`, "i"),
  new RegExp(`\\bexperience\\b[^.]{0,30}?${SPAN}`, "i"),
  new RegExp(`^${SPAN}\\s+(?:of|in)\\b`, "i"),
];

function experience(title, lines) {
  let span = new RegExp(SPAN, "i").exec(title);
  for (const line of lines) {
    if (span) break;
    if (line.length > 250 || /\bour\b|\bwe have\b|founded|established/i.test(line)) continue; // the company's own history
    span = EXPERIENCE.map((r) => r.exec(clean(line))).find(Boolean);
  }
  const fresher = [title, ...lines].some((l) => /\bfreshers?\b(?!\s+(?:data|content|ideas?|perspectives?)\b)/i.test(l)
    && !/\b(?:no|not for|not open to) freshers?|freshers?\b[^.]{0,30}\bnot\b/i.test(l));
  if (span) {
    const [, from, to, plus, unit] = span;
    const range = `${from}${to ? `–${to}` : ""}${plus} ${unit.toLowerCase()}`;
    return `${Number(from) === 0 ? "Fresher" : fresher ? "Fresher / Experienced" : "Experienced"} (${range})`;
  }
  const guess = level(title);
  return fresher || guess === "Intern / Trainee" ? "Fresher" : guess === "Experienced" ? "Experienced" : "";
}

// The lines of the HR team's template, in order. `value` is empty when the job page does not state it.
export function postFields(job, description = "") {
  const lines = String(description).split("\n").map((l) => l.trim()).filter(Boolean);
  const list = skills(lines).flatMap((s) => s.split("•")).map((s) => s.trim()).filter(Boolean); // some pages run bullets together
  return [
    ["Position", "📍Position - ", job.title],
    ["Location", "📍 Location - ", job.city === "Kerala (other)" ? "Kerala" : job.city],
    ["Qualification", "📍 Qualification: ", qualification(lines)],
    ["Stipend", "📍 Stipend : ", stipend(lines)],
    ["Interview mode", "📍 Interview mode: ", interview([job.title, ...lines])],
    ["Skills", "📍 skills : ", list.length > 1 ? list.map((s) => `\n• ${s}`).join("") : list[0] || ""],
    ["Fresher or Experienced", "📍fresher or Experienced : ", experience(job.title, lines)],
  ].map(([name, prefix, value]) => ({ name, prefix, value: !value || value === "NA" ? "" : value }));
}

export const postText = (fields) => [
  ...fields.map((f) => (f.value.startsWith("\n") ? f.prefix.trimEnd() : f.prefix) + f.value),
  "", "", "",
  " 👉 Those who are interested please fill the CRM form 1st -  ",
  "", "",
  "For any queries Bletty-8714934449 (Luminar HR Team)",
].join("\n");
