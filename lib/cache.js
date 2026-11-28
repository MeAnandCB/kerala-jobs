// Disk cache keeps us inside each provider's request limits, even across restarts.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const dir = path.join(process.cwd(), ".cache");
const pending = new Map();

export function cached(key, hours, load) {
  if (pending.has(key)) return pending.get(key);
  const task = (async () => {
    const file = path.join(dir, key.replace(/[^\w-]/g, "_") + ".json");
    try {
      const hit = JSON.parse(await readFile(file, "utf8"));
      if (Date.now() - hit.at < hours * 3600e3) return { ...hit, cached: true };
    } catch {}
    const fresh = { at: Date.now(), data: await load() };
    await mkdir(dir, { recursive: true });
    await writeFile(file, JSON.stringify(fresh));
    return { ...fresh, cached: false };
  })().finally(() => pending.delete(key));
  pending.set(key, task);
  return task;
}
