/**
 * Calls to the CareerKolam Python server (app.py). The checks, the paste parser and the
 * summary writer run there; the live preview and the PDF stay in the browser.
 */
const TIMEOUT_MS = 60_000; // a free host can take ~50 s to wake up after a quiet spell

async function post(path, body) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch('/api/' + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: ctl.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `The server said ${res.status}.`);
    return data;
  } finally {
    clearTimeout(timer);
  }
}

/** Resume health and job post check in one call: { health, job }. */
export const check = (resume) => post('check', { resume });
/** Pasted text to form state: { resume }. */
export const parseText = (text, jd) => post('parse', { text, jd });
/** Starter summary: { summary }. */
export const writeSummary = (resume) => post('summary', { resume });
