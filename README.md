# CareerKolam

A free resume and job-prep site for Indian freshers, especially in Tamil Nadu.
It has a Tamil heritage look (kolam patterns, Tamil section labels) in the StyleForge colours.

- **Resume builder** with CGPA / percentage, projects, internships, certifications, coursework and a live preview
- **Paste to fill**: paste an old resume or LinkedIn About and the form fills itself
- **ATS-friendly PDF**: one column, real selectable text, A4 (made in the browser with jsPDF)
- **Resume health**: checks for action verbs, numbers, weak phrases, length and contact details
- **Job post check**: match score with must-have vs nice-to-have skills, plus percentage, CGPA, batch-year, location and experience checks
- **Kolam Pro template (₹49)**: shown as a preview. **Payments are switched off.**

It's a Python website: a FastAPI server (`app.py`) runs the resume health check, the job post check, the
"paste to fill" parser and the summary writer. The live preview and the PDF are made in the browser, so they stay
instant. There are no accounts: the resume is saved in the visitor's browser (`localStorage`), and what the server
receives is checked and forgotten, never stored or logged.
Fonts and libraries are bundled, so the site makes no third-party requests.

## Run it locally

You need Python 3.12 or newer and Node.js 20 or newer.

```powershell
py -m venv .venv
```

```powershell
.venv\Scripts\python -m pip install -r requirements-dev.txt
```

```powershell
npm install
```

Then build the page and start the server:

```powershell
npm run build
```

```powershell
.venv\Scripts\python -m uvicorn app:app --reload --port 8000
```

Open http://localhost:8000.

While changing the page, you can run `npm run dev` as well (http://localhost:5173, with hot reload).
It sends `/api` calls to the Python server on port 8000, so keep that running.

| Command | What it does |
| --- | --- |
| `.venv\Scripts\python -m pytest` | Python tests: checks, parser, summary and the API |
| `npm test` | Browser tests: resume model, saving, PDF |
| `npm run build` | Build the page into `dist/` (the server serves it) |
| `npm run dev` | Page dev server with hot reload, `/api` goes to port 8000 |

## Project layout

```
app.py                  FastAPI server: /api endpoints, serves dist/, security headers
careerkolam/resume.py   Resume model, plain text, health checks
careerkolam/jobcheck.py Job post analysis (skills, cut-offs, batch, location)
careerkolam/skills.py   Skills dictionary with aliases
careerkolam/parse.py    "Paste your details" parser
careerkolam/summary.py  "Write one for me" summary
careerkolam/state.py    Blank form, sample resume, clean-up of what the browser sends
tests/test_checks.py    Python tests (pytest)
index.html              Page structure and SEO / FAQ structured data
src/main.js             UI: form, live preview, health card, job check, Pro dialog
src/api.js              Calls to the Python server
src/state.js            Empty state, sample resume, sample job, save/load
src/resume.js           Resume model and plain text for the preview and PDF (same as careerkolam/resume.py)
src/pdf.js              PDF output (jsPDF, loaded only when someone downloads)
src/kolam.js            Hero kolam drawing
src/config.js           PAYMENTS_ENABLED switch and Pro price
src/styles.css          Styles, StyleForge palette, light and dark
tests/core.test.js      Browser tests (Vitest)
Dockerfile              Builds the page with Node, then runs the Python server
render.yaml             Render settings (free web service, auto-deploy from GitHub)
Procfile                Start command for other Python hosts
```

## Put it online (Render, like StyleForge)

1. Push this folder to GitHub (it's at github.com/DariusRijin07/careerkolam).
2. On render.com choose **New > Blueprint** and pick the repo. Render reads `render.yaml`: a free web service built
   from the `Dockerfile`, redeployed on every push to `main`.
3. Render gives you an `https://careerkolam….onrender.com` link to share.

On the free plan the server sleeps after 15 minutes without visitors; the first visit after that takes up to a
minute while it wakes up (the page says so). A paid instance stays awake.

## Turning on payments later

`src/config.js` has `PAYMENTS_ENABLED = false`. While it's false, Kolam Pro can be previewed but not
downloaded, and every Pay button is disabled. Before switching it on you need:

1. A payment provider account (for example Razorpay, which supports UPI) with KYC done.
2. Routes in `app.py` that create orders and **verify the payment signature** on the server. Never unlock Pro from browser-only code: it's trivial to bypass.
3. A refund policy, terms and a privacy page, which Indian payment providers ask for.
4. An update to the Content-Security-Policy in `app.py` to allow the provider's checkout script.

## Privacy

The resume is saved only in the visitor's browser. To run the checks, the parser and the summary writer, the page
sends the form to our server, which answers and forgets it: nothing is written to disk, a database or the logs
(uvicorn's access log records only the address that called and the path, like `POST /api/check`). There's no analytics. If you add analytics
or start storing anything, update the FAQ answer "Is my data stored on your servers?" to match.
