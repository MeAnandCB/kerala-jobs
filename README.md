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
| Jooble (India key) | free | Kerala search | 100 requests a day. Fetching all courses uses 10. |
| JSearch | free tier | Google for Jobs | 200 requests a month. Fetching all courses uses 10; results are kept for 48 hours. |
| Careerjet | publisher key | Kerala search | Needs your public IP. Runs only with one course selected. |
| Greenhouse / Lever | none | Companies you list | Only companies using these systems. |
| Himalayas, Jobicy, Remotive | none | Remote jobs only | Keep source links. Do not re-post their jobs to other job boards. |

Results are saved in `.cache/` for 6 to 48 hours to respect request limits.
The IT park list in `data/snapshot.json` does not update by itself. To refresh it, run `npm run update-jobs` (needs Node.js 22.12 or newer), then build the app again. Its job descriptions are read from the park's job page when you open a job, and saved for 24 hours (`lib/parks.js`).
Shortlist, verified marks and manual jobs are stored in your browser. Download the CSV for a copy.

On your computer the app has no password unless you set APP_PASSWORD.

## Host on Vercel
Double-click `deploy.command`. The hosted site requires APP_PASSWORD; each browser asks for it once and stays signed in for up to a year, until you change the password. Vercel's free Hobby plan is for non-commercial personal use only.
