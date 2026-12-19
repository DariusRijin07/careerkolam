# CareerKolam

A free resume and job-prep site for Indian freshers, especially in Tamil Nadu.
It has a Tamil heritage look (kolam patterns, Tamil section labels) in the StyleForge colours.

- **Resume builder** with CGPA / percentage, projects, internships, certifications, coursework and a live preview
- **Paste to fill**: paste an old resume or LinkedIn About and the form fills itself
- **ATS-friendly PDF**: one column, real selectable text, A4 (made in the browser with jsPDF)
- **Resume health**: checks for action verbs, numbers, weak phrases, length and contact details
- **Job post check**: match score with must-have vs nice-to-have skills, plus percentage, CGPA, batch-year, location and experience checks
- **Kolam Pro template (₹49)**: shown as a preview. **Payments are switched off.**

There's no backend and no account. Everything stays in the visitor's browser (`localStorage`).
Fonts and libraries are bundled, so the site makes no third-party requests.

## Run it locally

You need Node.js 20 or newer.

```powershell
npm install
```

```powershell
npm run dev
```

Then open http://localhost:5173.

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm test` | Unit tests (parser, job check, health score, PDF) |
| `npm run build` | Production build in `dist/` |
| `npm run preview` | Serve the production build at http://localhost:4173 |

## Project layout

```
index.html          Page structure and SEO / FAQ structured data
src/main.js         UI: form, live preview, health card, job check, Pro dialog
src/state.js        Empty state, sample resume, sample job, save/load
src/resume.js       Resume model, plain-text export, health checks
src/jobcheck.js     Job post analysis (skills, cut-offs, batch, location)
src/skills.js       Skills dictionary with aliases
src/parse.js        "Paste your details" parser
src/summary.js      "Write one for me" summary
src/pdf.js          PDF output (jsPDF, loaded only when someone downloads)
src/kolam.js        Hero kolam drawing
src/config.js       PAYMENTS_ENABLED switch and Pro price
src/styles.css      Styles, StyleForge palette, light and dark
tests/              Vitest tests
netlify.toml        Netlify build settings and security headers
```

## Deploy free on Netlify

Nothing has been deployed yet. When you're ready, pick one of these:

**A. From GitHub (redeploys on every push)**
1. Push this folder to a GitHub repository.
2. In Netlify: *Add new site → Import an existing project → GitHub*, and pick the repo.
3. Netlify reads `netlify.toml`, so the build command (`npm run build`) and publish folder (`dist`) are filled in. Click *Deploy*.

**B. Drag and drop (no Git needed)**
1. Run `npm run build`.
2. Drag the `dist` folder onto https://app.netlify.com/drop.

**C. Netlify CLI**

```powershell
npx netlify-cli deploy --build
```

That gives you a draft URL. Add `--prod` when you're happy with it.

After the first deploy, you can add a `<link rel="canonical">` and an `og:url` with the final address in `index.html`.

## Turning on payments later

`src/config.js` has `PAYMENTS_ENABLED = false`. While it's false, Kolam Pro can be previewed but not
downloaded, and every Pay button is disabled. Before switching it on you need:

1. A payment provider account (for example Razorpay, which supports UPI) with KYC done.
2. A small server-side function (for example a Netlify Function) that creates orders and **verifies the
   payment signature**. Never unlock Pro from browser-only code: it's trivial to bypass.
3. A refund policy, terms and a privacy page, which Indian payment providers ask for.
4. An update to the Content-Security-Policy in `netlify.toml` to allow the provider's checkout script.

## Privacy

Resume details never leave the device. There's no analytics. If you add analytics later, update the FAQ answer
"Is my data stored on your servers?" to match.
