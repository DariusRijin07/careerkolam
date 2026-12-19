# CareerKolam

A free resume and job-prep site for Indian freshers, especially in Tamil Nadu.
It has a Tamil heritage look (kolam patterns, Tamil section labels) in the StyleForge colours.

- **Resume builder** with CGPA / percentage, projects, internships, certifications, coursework and a live preview
- **Paste to fill**: paste an old resume or LinkedIn About and the form fills itself
- **5 templates**: Classic, Modern sidebar, Compact fresher and Minimal (free), plus Kolam Pro. Pick one from live thumbnails of your own resume; the choice is saved.
- **ATS-friendly PDF**: real selectable text, A4, made in the browser with jsPDF. Every template writes the text in reading order. The sidebar template only *looks* like two columns: its PDF has the main column first, then the side column.
- **Resume health**: scored checks for contact details, summary length, hard vs soft skills, projects, action verbs, numbers, weak phrases and length, plus tips that never lower the score (prove soft skills, certificate issuer and year, language level, optional sections)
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

## Pages

| Address | File | What it is |
| --- | --- | --- |
| `/` | `index.html` | Home: what CareerKolam does, how to pass ATS |
| `/build/` | `build/index.html` | Resume builder, live preview, resume health, PDF |
| `/job-match/` | `job-match/index.html` | Check the saved resume against a job post |
| `/pricing/` | `pricing/index.html` | Free plan and the paid previews |
| `/faq/` | `faq/index.html` | Questions freshers ask |
| (any other) | `404.html` | Page not found |

The builder and the job match page share one resume saved in the browser (`localStorage`), so whatever you
type on one page is there on the other, even in another tab.

## Project layout

```
index.html, build/, job-match/, pricing/, faq/, 404.html   The pages (shared nav and footer in each)
src/common.js       Fonts and styles for every page
src/home.js         Home page: hero kolam drawing
src/build.js        Builder page: form, live preview, health card, PDF, Pro dialog
src/jobmatch.js     Job match page
src/page.js         Pages without tools (pricing, FAQ, 404)
src/ui.js           Small shared UI helpers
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
public/_headers     Security headers and caching for Cloudflare Pages
public/sitemap.xml  Page list for search engines
tests/              Vitest tests
```

## Put it online (Cloudflare Pages, like StyleForge)

It's live at https://careerkolam.pages.dev (Cloudflare Pages project `careerkolam`).

1. Run `npm run build`. The finished site is in `dist/`.
2. Upload it:

```powershell
npx wrangler pages deploy dist --project-name careerkolam --branch main
```

Or drag the `dist` folder onto the project's page in the Cloudflare dashboard (Deployments, then Create deployment).

## Turning on payments later

`src/config.js` has `PAYMENTS_ENABLED = false`. While it's false, Kolam Pro can be previewed but not
downloaded, and every Pay button is disabled. Before switching it on you need:

1. A payment provider account (for example Razorpay, which supports UPI) with KYC done.
2. A small server-side function (for example a Cloudflare Pages Function) that creates orders and **verifies the
   payment signature**. Never unlock Pro from browser-only code: it's trivial to bypass.
3. A refund policy, terms and a privacy page, which Indian payment providers ask for.
4. An update to the Content-Security-Policy in `public/_headers` to allow the provider's checkout script.

## Privacy

Resume details never leave the device. There's no analytics. If you add analytics later, update the FAQ answer
"Is my data stored on your servers?" to match.
