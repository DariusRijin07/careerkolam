# CareerKolam

A free resume and job-prep site for Indian freshers, especially in Tamil Nadu.
It has a Tamil heritage look (kolam patterns, Tamil section labels) in the StyleForge colours.

- **Resume builder** with CGPA / percentage, projects, internships, certifications, coursework and a live preview
- **Paste to fill**: paste an old resume or LinkedIn About and the form fills itself
- **9 templates**: Classic, Modern sidebar, Compact fresher, Minimal, Navy column and Timeline (free), plus Kolam Pro, Header band and Editorial (Pro, ₹49 once). Pick one from live thumbnails of your own resume; the choice is saved. Navy column and Header band can show an optional photo, kept in the browser.
- **ATS-friendly PDF**: real selectable text, A4, made in the browser with jsPDF. Every template writes the text in reading order. The sidebar template only *looks* like two columns: its PDF has the main column first, then the side column.
- **Resume health**: scored checks for contact details, summary length, hard vs soft skills, projects, action verbs, numbers, weak phrases and length, plus tips that never lower the score (prove soft skills, certificate issuer and year, language level, optional sections)
- **Job post check**: match score with must-have vs nice-to-have skills, plus percentage, CGPA, batch-year, location and experience checks
- **Job posts from files**: a photo or screenshot, PDF (scans too), Word file or pasted text, on job match and job practice. The builder takes an old resume the same way. `src/postbox.js` is the box, `src/readfile.js` reads the file in the browser with nothing uploaded. The photo reader (Tesseract, English) is about 7 MB, loads only for photos and scans, and is copied to `/ocr/` by `vite.config.js`.
- **Job practice** (`/practice/`, Job Hunt Pass): 8 questions from any job post, answered on the site, then a readiness score, feedback and a stronger version of each answer, and a 7-day plan. No selected or rejected wording anywhere.
- **Interview practice** (`/interview/`): timed 10-question tests (aptitude, reasoning, verbal, SQL and data, Python) with explanations, and a **live spoken interview** (HR, data analyst, software, recruiter, or built from the skills in a pasted job description). The interviewer asks out loud, listens, waits until you press Send (or a long pause in hands-free), reacts to what you said, asks a follow-up, then gives a readiness score, four ratings, fixes and a stronger version of each answer. It uses the browser's own voices and speech recognition, with typing as the fallback.
- **Payments** with Razorpay for the Pro templates (₹49). They switch on by themselves once the Razorpay keys are added in Cloudflare (below). The 30-day Job Hunt Pass (₹149) is on the pricing page as coming soon.
- **Motion**: page cross-fades, the headline rising in word by word, a pinned scroll story (notes become a resume, then a job match, then interview practice), a statement that lights up word by word as you scroll, count-up numbers, sections gliding in, the hero kolam drawing itself and drifting, a tilting hero resume and a template fan. Only transforms and opacity move, scroll work runs once per frame and only while a scene is on screen, and all of it turns off for visitors who set reduced motion.

There's no account. The resume stays in the visitor's browser (`localStorage`). The only server code is
the payment functions in `functions/api/`. Fonts and libraries are bundled; Razorpay's checkout script
loads only when someone presses Pay.

## Switching on payments (Razorpay)

1. Sign up at razorpay.com and finish their checks (KYC): you need your PAN and a bank account. Give
   https://careerkolam.pages.dev as the website. Its policy pages are `/terms/`, `/privacy/`, `/refunds/` and `/contact/`.
2. Start in test mode. In Razorpay's dashboard, find API Keys and generate a test key. You get a Key ID
   (`rzp_test_...`) and a Key Secret. Keep the secret private: never paste it into chat, email or code.
3. In the Cloudflare dashboard, open Workers & Pages, then the `careerkolam` project, then Settings, then
   Variables and Secrets. For Production add:
   - `RAZORPAY_KEY_ID`: the Key ID
   - `RAZORPAY_KEY_SECRET`: the Key Secret, as an encrypted Secret
4. Deploy again (commands below). The Pay button on the Pro window turns on by itself. Pay with
   Razorpay's test UPI or test card to check that the template unlocks.
5. When Razorpay approves live payments, swap both values for the live key (`rzp_live_...`) and deploy again.

Keep automatic capture switched on in Razorpay, which is its default: the site only unlocks orders
Razorpay reports as paid. To sell the Job Hunt Pass (₹149) and the AI interview
pack (₹49, 3 AI interviews, 90 days) later, add `PAID_PLANS` = `pro,pass,pack`. The pass only goes on
sale once job practice and the live interview's AI coach are both switched on, since the pass includes both. The pack needs the same settings.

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
| `/build/` | `build/index.html` | Resume builder, one short step at a time (`src/wizard.js`, `src/wizard.css`): You, Education, Skills, Projects, Extras, Download. A kolam thread shows progress and jumps to any step. New visitors start with an empty form, or paste an old resume. Live preview beside the form, or behind a Preview button on phones |
| `/job-match/` | `job-match/index.html` | Check the saved resume against a job post |
| `/interview/` | `interview/index.html` | Live interview and practice tests |
| `/pricing/` | `pricing/index.html` | Free plan, Pro templates, Job Hunt Pass |
| `/privacy/`, `/terms/`, `/refunds/`, `/contact/` | `*/index.html` | Policy pages Razorpay asks for |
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
src/page.js         Pages without tools (pricing, FAQ, policies, 404)
src/prep.js         Interview practice page; questions in src/questions.js, logic in src/interview.js
src/live.js         Live interview logic: question plan, answer analysis, follow-ups, review
src/livebank.js     What each interview question looks for, and its follow-ups
src/livejob.js      Job description to live interview questions (skills and duties)
src/skillbank.js    Practical questions for common skills
src/livetalk.js     The interviewer's reactions and follow-ups from what was said
src/liveui.js       Live interview screen and review (src/live.css)
src/voice.js        Browser speech: speaking and listening
server/live.js      Optional AI coach for the live interview
src/motion.js       Scroll and hero motion (off under reduced motion)
src/pay.js          Browser side of Razorpay checkout and unlocks
server/pay.js       Prices, Razorpay calls, signature checks, unlock tokens
functions/api/      Cloudflare Pages Functions: pay-status, order, verify, restore, practice/*, live/*
server/practice.js  Job practice: prompts, Claude calls, pass check, readiness report
src/practice.js     Job practice page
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

## Switching on job practice (AI coach)

Job practice (`/practice/`) writes 8 questions from a pasted job post, then scores the typed answers
with a readiness score, feedback on each answer and a 7-day plan. It runs on Claude through the
Anthropic API (`server/practice.js`, `functions/api/practice/`) and only works for people with a
live Job Hunt Pass, so payments must be set up first.

1. Create an API key in the Claude Console (console.anthropic.com) and add credit there. This is
   separate from a claude.ai subscription and is billed by use.
2. In Cloudflare, create a KV namespace (Workers & Pages, then KV) called `careerkolam-practice`.
3. In the `careerkolam` Pages project, Settings, then Bindings: add a KV binding named
   `PRACTICE_KV` pointing to that namespace.
4. In Settings, then Variables and Secrets, add `ANTHROPIC_API_KEY` as an encrypted Secret, and set
   `PAID_PLANS` to `pro,pass`. The pass goes on sale once `LIVE_AI` is `on` too (next section).
5. Deploy again with the Wrangler command below.

Optional settings: `ANTHROPIC_MODEL` (default `claude-sonnet-5-5`), `PRACTICE_EFFORT` (`low`, `medium`
or `high`, default `medium`) and `PRACTICE_PER_PASS` (tests per pass, default 5).

**Free preview.** Anyone can try 2 of the 8 questions and get an early read (a partial score, one fix
per answer and the titles of their 3 focus areas). The rest of the report is locked until they buy the
pass, and buying carries their 2 answers into the full test. Free previews run at low effort to keep
their cost down. Limits stop people from collecting free tests with new accounts or a cleared browser:
- `FREE_PER_DAY`: free previews per visitor per day, counted by a salted hash of their IP address (the
  address itself is never stored). Default 1. Set it to 0 to turn free previews off.
- `FREE_DAILY_CAP`: free previews for the whole site per day. Default 50, which caps free previews at
  about $2 a day on Sonnet 5.5.
- `FREE_MODEL`: a different model for free previews only, if you want them cheaper still.
Free previews need only `ANTHROPIC_API_KEY` and `PRACTICE_KV`; the full report also needs payments.

**Rough cost per test** (two AI calls: questions, then feedback), from Anthropic's list prices
per million tokens. Real cost depends on how long the job post and answers are, so check your
first week of usage in the Claude Console.

| Model | Price per million tokens (in / out) | About per test | Notes |
| --- | --- | --- | --- |
| `claude-sonnet-5-5` (default, chosen Dec 20) | $2 / $10 | $0.10 a full test, about $0.04 a free preview | a fully used ₹149 pass (5 tests, 5 AI interviews) costs about ₹65 in AI, estimated |
| `claude-opus-5-5` | $4 / $20 | $0.20 | Richer feedback; lower `PRACTICE_PER_PASS` to about 3 |
| `claude-haiku-5-5` | $0.10 / $0.50 | under $0.01 | Lowest cost; lets you raise the limit a lot |

If a request is declined for safety reasons, the API retries it on a fallback model it picks
(`fallbacks: "default"`); a fallback is billed at that model's own rates.

## Switching on the AI coach for the live interview (optional)

The live interview is free and works without this: its instant review listens for the points a strong
answer makes, examples, numbers, length, pace and filler words. It can't judge whether a fact is right.
With the AI coach on, Claude reads each answer, asks the follow-up and writes the review
(`server/live.js`, `functions/api/live/`). If it's slow or fails, the instant version takes over.

It comes with the Job Hunt Pass and needs `ANTHROPIC_API_KEY` and `PRACTICE_KV` from the section above. Then add
`LIVE_AI` = `on` and deploy. It stays off until you do, because every AI interview uses API credit: one
small call per answer (Claude Haiku 5.5, or `LIVE_MODEL`) plus one longer call for the review (`ANTHROPIC_MODEL`).

- `LIVE_PER_PASS` and `LIVE_PER_PACK`: AI interviews on each pass (default 5) and in each pack (default 3). One is counted at the first answer, and given back if the review fails.
- `LIVE_PER_DAY`: free AI interviews per visitor per day without a plan. Default 0, so only paying visitors use credit.
- `LIVE_DAILY_CAP`: the most free AI interviews for the whole site per day, default 30.

## The owner's private test site

`careerkolam-private.pages.dev` is a separate Cloudflare Pages project with its own settings, so its Claude key
can't be used by the live site or the open test links. `private/_middleware.js` asks for a password before it
serves any page or API route. Signing in unlocks everything the Job Hunt Pass has, and `/private/` shows what
the AI calls really cost. Until its secrets are set, it stays locked.

- Stage it with `npm run stage:private -- <KV namespace id>`, then run `npx wrangler pages deploy --branch main` **inside `.private/`**.
- Secrets, set in that project only: `SITE_PASSWORD` (12 characters or more) and `RAZORPAY_KEY_SECRET`,
  which there is just a long random value that signs the unlock. No real Razorpay keys go there, so it can't take payments. Add `ANTHROPIC_API_KEY` only to try the AI coach there; it uses API credit.
- A new or changed secret takes effect on the next deployment.
- Limits: 30 AI interviews and 20 practice tests, set in `scripts/stage-private.mjs`.

## Put it online (Cloudflare Pages, like StyleForge)

It's live at https://careerkolam.pages.dev (Cloudflare Pages project `careerkolam`).

1. Run `npm run build`. The finished site is in `dist/`.
2. Upload it:

```powershell
npx wrangler pages deploy dist --project-name careerkolam --branch main
```

Run the command from the project folder, so Wrangler also uploads the payment functions in `functions/`.
Dragging the `dist` folder onto the Cloudflare dashboard uploads the pages only, and payments would stop working.
