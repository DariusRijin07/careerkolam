# CareerKolam project log

The running record of what CareerKolam is, what has been built, the decisions behind it, what is
still open, and how to put a new version online. Written for a developer picking the project up.
The README has the full feature list, page map and setup steps; this file is the history and the to-do list.

Last updated: 20 December 2026, at commit `6155ab5` on `main`.

## Where things are

| What | Where |
| --- | --- |
| Live site | https://careerkolam.pages.dev (Cloudflare Pages project `careerkolam`) |
| Code | GitHub `DariusRijin07/careerkolam`, branch `main` (what is live) |
| Local copy | `C:\Users\ASUS\Desktop\careerkolam` on Darius's laptop |
| Older Python/FastAPI version | branch `python-server` (`a2bb692`), not deployed |
| Older copy | https://careerkolam.netlify.app (see "Open items": it was reported removed) |
| Google Search Console | verified under the account careerkolam06@gmail.com (meta tag in `index.html`) |

Stack: a static Vite multi-page site, plain browser JavaScript, no accounts. A visitor's resume
stays in their own browser (`localStorage`). The only server code is Cloudflare Pages Functions in
`functions/api/` (payments and job practice), which use the shared logic in `server/`.

## What is built

**Resume builder** (`/build/`). Form with CGPA or percentage, projects, internships, certifications
and coursework, a live preview, "paste to fill" from an old resume or LinkedIn About, a "write one for
me" summary, a resume health score with tips, and an ATS-friendly A4 PDF made in the browser with
jsPDF (real selectable text in reading order).

**9 templates** (`src/templates.js`), all original designs:

| Template | Price | Notes |
| --- | --- | --- |
| Classic | Free | One column, black and white |
| Modern sidebar | Free | Looks two-column, PDF reads main column first |
| Compact fresher | Free | Education and projects first |
| Minimal | Free | Serif headings, centred name |
| Navy column | Free, new | Dark side column, optional photo |
| Timeline | Free, new | Line of dots, newest first |
| Kolam Pro | Pro ₹49 | Coloured headings, kolam accent |
| Header band | Pro ₹49, new | Teal band, optional photo |
| Editorial | Pro ₹49, new | Two-tone name, serif headings |

**Job post match check** (`/job-match/`). Match score with must-have vs nice-to-have skills, plus
percentage, CGPA, batch year, location and experience checks against the saved resume.

**Interview practice** (`/interview/`). Timed 10-question tests (aptitude, reasoning, verbal, SQL and
data, Python) from a bank of about 50 questions with explanations, and 4 mock interview rounds (HR,
data analyst, software, recruiter) with answer checks and sample answers. Speech input where the
browser supports it.

**Job practice** (`/practice/`, part of the Job Hunt Pass). Paste a job post and get 8 questions
written for it by Claude (Sonnet 5.5), answer them on the site, then get a readiness score, feedback
and a stronger version of each answer, and a 7-day plan.
- Free preview: 2 of the 8 questions with an early read (partial score, one fix per answer, titles of
  3 focus areas). Buying the pass carries the 2 answers into the full test.
- Limits: 1 free preview per visitor per day (by a salted hash of the IP, the address is never stored)
  and 50 free previews for the whole site per day, both adjustable.
- Paid: 8 full tests per ₹99 pass (30 days, no auto-renewal).
- Code: `server/practice.js`, `functions/api/practice/`, `src/practice.js`.

**Motion.** Apple-style scroll work in `src/motion.js`: headline rising word by word, a pinned scroll
story, a statement that lights up as you scroll, count-ups, the hero kolam drawing itself. Only
transforms and opacity move, and all of it turns off under reduced motion.

**Payments** (Razorpay). Code is complete (`server/pay.js`, `functions/api/`, `src/pay.js`) but
**off**: it switches on by itself once the Razorpay keys are added in Cloudflare.

**Policy pages**: `/privacy/`, `/terms/`, `/refunds/`, `/contact/` (Razorpay asks for these), plus
`/pricing/`, `/faq/` and a 404 page.

**SEO**: `public/sitemap.xml` (11 pages) and `public/robots.txt`. The sitemap is submitted in Search Console.

## Decisions

- **Original templates only.** Never copy Canva, mycvcreator or any other site's templates or content;
  their terms forbid it. Every template here is our own design.
- **Hosting on Cloudflare Pages**, uploaded with Wrangler from the laptop, the same style as Darius's
  StyleForge site. Render and Netlify were dropped.
- **No accounts, data stays in the browser.** Only payment and practice calls touch a server.
- **AI model: Sonnet 5.5** (`claude-sonnet-5-5`), chosen 20 Dec 2026 for feedback quality against
  cost: about $0.10 per full test and $0.04 per free preview, so 8 tests per ₹99 pass stays above cost.
  Free previews run at low effort. `ANTHROPIC_MODEL` / `FREE_MODEL` can override it.
- **Never "selected" or "rejected" wording.** The coach talks only about readiness and how to improve.
  This is in the system prompt and backed by a filter (`softenOutcome` in `server/practice.js`).
- **Prices**: Pro templates ₹49 once; Job Hunt Pass ₹99 for 30 days, 8 tests. Charged amounts live on
  the server in `server/pay.js`; `src/config.js` only labels the buttons.
- **GitHub account**: all work goes under `DariusRijin07`, commits as Darius Rijin.

## Open items

1. **Google indexing request.** The "request indexing" step hit Google's daily limit. Retry on
   21 December 2026 in Search Console (account careerkolam06@gmail.com).
2. **Turn on payments.** Add `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` (as a Secret) in the
   Cloudflare project's Variables and Secrets, after Razorpay KYC. Start with test keys, then live.
   Steps in the README.
3. **Turn on job practice.** Needs an Anthropic API key with credit (`ANTHROPIC_API_KEY`, Secret), a
   KV namespace bound as `PRACTICE_KV`, and `PAID_PLANS=pro,pass` so the pass goes on sale. The free
   preview works with only the key and KV. Until then the live `/practice/` page cannot run tests.
4. **Netlify copy.** Earlier notes (19 Dec) say both Netlify CareerKolam sites were removed, but
   careerkolam.netlify.app was listed as an older copy. A fetch on 20 Dec returned a client error, which
   fits it being gone, but nobody has checked the Netlify dashboard. If it does still exist, delete it
   or point it to the Pages site, so Google doesn't index two copies.
5. **README tidy-up.** The Payments bullet still calls the Job Hunt Pass "coming soon", while the
   practice section describes it as working once `PAID_PLANS` includes `pass`. Update when the pass goes on sale.
6. **Resume samples.** Darius plans to upload sample resumes to improve the health checks and make the
   paid part more lively.

## How to deploy

Nothing deploys automatically from GitHub. From the repo root on the laptop:

```powershell
git pull
npm install
npm run build
npx wrangler pages deploy dist --project-name careerkolam --branch main
```

- Run it from the repo root, not from `dist/`, so Wrangler also uploads `functions/`. Dragging `dist`
  onto the Cloudflare dashboard uploads the pages only, and payments and practice stop working.
- Wrangler's login is saved on the laptop. Node.js 20 or newer (`.nvmrc`).
- Run `npm test` before deploying.
- Cloudflare keeps old deployments, so a bad deploy can be rolled back from the dashboard.
- Gotcha: Git Bash on Windows rewrites arguments that start with `/api/...` into file paths; use PowerShell.

## History

| Commit | Change |
| --- | --- |
| `5224322` | Set up CareerKolam as a Vite web app |
| `a2bb692` | Python (FastAPI) server version, kept on branch `python-server` |
| `60fc392` | Split into separate pages for Cloudflare Pages |
| `c8d2c82` | Smarter resume health check |
| `80a49e3` | Four free templates with a thumbnail picker |
| `418c44e` | Multi-page Cloudflare site becomes `main` |
| `942bd63` | Google Search Console verification tag |
| `d6fdd31` | 4 new templates, photo option, interview practice, motion, Razorpay code, policy pages |
| `d009fd3` | Job practice: questions from a job post, readiness score, 7-day plan |
| `de5dd8b` | Job practice free 2-question preview, Sonnet 5.5, 8 tests per pass |
| `6155ab5` | Apple-style polish: scroll story, word-by-word statement, count-ups |

When you ship something, add a row here and update "Open items".
