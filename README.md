# Kerala Placement Hub (Next.js)

## Run
1. Needs Node.js 20.9 or newer (nodejs.org).
2. In Terminal, inside this folder: `npm install` then `npm run dev`
3. Open http://127.0.0.1:3000

## Add API keys
`cp .env.example .env.local`, fill in the keys, then restart. Open `.env.local` in any text editor.

| Source | Key | Covers | Check before relying on it |
|---|---|---|---|
| Adzuna | free | Kerala search | Organisations get a trial, then need a licence. Show "Jobs by Adzuna". |
| Jooble (India key) | free | Kerala search | 100 requests a day. Fetching all courses uses 9. |
| JSearch | free tier | Google for Jobs | 200 requests a month. Runs only with one course selected. |
| Careerjet | publisher key | Kerala search | Needs your public IP. Runs only with one course selected. |
| Greenhouse / Lever | none | Companies you list | Only companies using these systems. |
| Himalayas, Jobicy, Remotive | none | Remote jobs only | Keep source links. Do not re-post their jobs to other job boards. |

Results are saved in `.cache/` for 6 to 24 hours to respect request limits.
The IT park list in `data/snapshot.json` does not update by itself.
Shortlist, verified marks and manual jobs are stored in your browser. Download the CSV for a copy.

This app has no login and listens only on this computer. Add a login before putting it online.
