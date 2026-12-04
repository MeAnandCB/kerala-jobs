# Kerala Placement Hub (Next.js)

## Run
1. Needs Node.js 22 or newer (nodejs.org).
2. In Terminal, inside this folder: `npm install` then `npm run dev`
3. Open http://127.0.0.1:3000

## Version number
The app shows its version at the bottom of the side menu and in Help (on a phone, use Help). Tap it to see **What's new**. With every update, add an entry at the top of `lib/versions.js`; the top entry is the version shown.

## Add API keys
`cp .env.example .env.local`, fill in the keys, then restart. Open `.env.local` in any text editor.

| Source | Key | Covers | Check before relying on it |
|---|---|---|---|
| Adzuna | free | All India | Organisations get a trial, then need a licence. Show "Jobs by Adzuna". |
| Jooble (India key) | free | All India | 100 requests a day. Fetching all courses uses 20. |
| JSearch | free tier | Google for Jobs: All India | 200 requests a month. Fetching all courses uses 20; Kerala results are kept for 72 hours, the others for 96. |
| Careerjet | publisher key | All India | Needs your public IP. Runs only with one course selected. |
| Greenhouse / Lever | none | Companies you list, All India | Only companies using these systems. |
| Himalayas, Jobicy, Remotive | none | Remote jobs only | Keep source links. Do not re-post their jobs to other job boards. |

Jobs from everywhere in India are shown if they match a course; jobs in other countries are left out. Adzuna, Jooble, JSearch and Careerjet are searched twice for each course, once for Kerala and once for all of India. Each search reads only the first page of results (10 for JSearch), so this is a selection of the openings, not all of them. A job with no city is listed under its state, or **India (other)**. Cities with more than one name, such as Bangalore and Bengaluru, are listed once (`OUTSIDE` in `lib/courses.js`). The City filter has **All Kerala** and **Outside Kerala**.

Results are saved in `.cache/` for 6 to 96 hours to respect request limits. **Fetch live jobs** adds jobs to the page as each search finishes. JSearch is the slow one, so it runs three searches at a time; the button shows how many searches are done.
The IT park list in `data/snapshot.json` does not update by itself. Company logos come from the same listings (`data/logos.json`). To refresh both, run `npm run update-jobs` (needs Node.js 22.12 or newer), then build the app again. Its job descriptions are read from the park's job page when you open a job, and saved for 24 hours (`lib/parks.js`).
Shortlist, verified marks and manual jobs are stored in your browser. With Firebase set up, shortlist and verified marks are saved there too. Download the CSV for a copy.

On your computer the app has no password unless you set APP_PASSWORD.

## Save the shortlist and verified marks in Firebase
Without this, the marks stay in one browser. With it, every device that opens the app shows the same ones.

1. At console.firebase.google.com, sign in with a Google account and create a project. Google Analytics is not needed. Stay on the free Spark plan.
2. Under Databases & Storage, open Firestore and add a database: Standard edition, the default database ID, location asia-south1 (Mumbai), **production mode**. The location cannot be changed later. Production mode blocks all browsers; the app's server still has access, so leave the rules as they are.
3. In Project settings, open Service accounts and choose Generate new private key. A file is downloaded. It gives full access to the project: do not share or commit it.
4. In this folder run `npm run connect-firebase -- "/path/to/the-key.json"`, then build and restart the app. Delete the downloaded file afterwards.
5. For the hosted site, add `FIREBASE_SERVICE_ACCOUNT` in the Vercel project's environment variables (Production), with the value from `.env.local`, then redeploy. This copies the value without showing it: `grep '^FIREBASE_SERVICE_ACCOUNT=' .env.local | cut -d= -f2- | tr -d '\n' | pbcopy`

Saved in the `marks` collection, one record per job: shortlisted, verified date, number of openings, and the job's title, company, city, source, dates, courses and link. The job description is not saved. Marks already in a browser are uploaded the first time it connects. Other devices show changes when the page is reloaded. Removing a mark keeps the record, with shortlisted and verified switched off.

## My Sheets
Menu → My Sheets, under Insights. Five sheets that work like a spreadsheet (type in a cell, move with Enter and the arrow keys, paste rows copied from Excel or Google Sheets): company connections and vacancies, interviews, monthly company updates, individual placements, and targets and performance. "Monthly report (PPT)" turns one month into a designed PowerPoint file, in one of four templates (Classic Navy, Midnight, Clean White, Sunrise). **Preview** shows every slide large before you download; the template can be changed there too. What goes on the slides is decided in `lib/report.js`, and how each template looks in `lib/designs/`.

Course, Mode and Result (Course also in placements) have a list behind the arrow in each cell; typing something else still works. The lists are in `lib/sheets.js`. The report shows short course names and counts old spellings under the same course.

Verifying a job adds its company and role to Company connections for that month, with the update "New connection". Taking the mark off removes the line again unless you have edited it. Jobs verified earlier are added with "Add verified companies"; "Add connection" types one in by hand.

With Firebase set up, the sheets are saved in the `sheets` collection, one record per line; without it they stay in the browser. **Upload Excel** reads an `.xlsx` or CSV file laid out like the sheets: the monthly company sheet (April | Technology | Status | May | …), or one table per worksheet with a sheet's headings and the month in a MONTH column or the worksheet's name. It shows what would change first. Matching lines are updated from the file (empty cells erase nothing), new ones are added, and lines that are only on the site are kept unless you choose to delete them. The same button takes a backup or data file (`.json`), which only adds lines that are not there yet (including imported lines you deleted). The sheets contain students' names and phone numbers: never commit data or backup files. Set APP_PASSWORD before putting this online.

### Google Sheet backup
My Sheets → **Google Sheet backup**. Turn on the Google Sheets API for the Firebase project, share a Google Sheet with the service account's address as Editor (General access: Restricted), and paste its link. About ten seconds after something is saved (at most once a minute) the app rewrites its own tabs: Connections, Interviews, Follow-up, Placements, Performance, Report notes and Saved jobs (every sheet, the report wording, and the shortlisted and verified jobs). It only writes to tabs it made (numbered 710001–719999); other tabs are left alone, and a sheet that anyone with the link can open is refused. The link is kept in the Firestore collection `settings`. To restore, download the sheet as .xlsx and use **Upload Excel** (this does not bring back the report wording or the saved jobs).

## Host on Vercel
Double-click `deploy.command`. The hosted site requires APP_PASSWORD; each browser asks for it once and stays signed in for up to a year, until you change the password. Vercel's free Hobby plan is for non-commercial personal use only. Also add `KPH_MENU_PASSWORD` in the project's environment variables (Production) and redeploy, or the side menu, job list and My Sheets stay locked.

## Side menu password

On the Home and Jobs pages, the button beside Search shows a "Something went wrong" screen; **Try again** asks for a password before the side menu is shown. Add a line `KPH_MENU_PASSWORD=your password` to `.env.local`. The job list and My Sheets ask for it too, and a refresh locks them again, returning to Home. Home, Jobs and single job pages stay open. This is a screen lock, not a login: it does not protect the app's data from someone who can use the computer or read the app's files.
