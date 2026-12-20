// Step-by-step builder: one step on screen at a time, a side menu that opens and closes,
// and an "everything on one page" view. Works with build.js, which owns the form and preview.
import './wizard.css';
import { load } from './state.js';

export const STEPS = ['start', 'basics', 'education', 'skills', 'projects', 'experience', 'extras', 'template', 'download'];
const NAMES = { start: 'Start', basics: 'Basics and summary', education: 'Education', skills: 'Skills', projects: 'Projects', experience: 'Internships', extras: 'Extras', template: 'Template', download: 'Download PDF' };
const KEY = 'careerkolam.wizard.v1';
const one = (s) => document.querySelector(s);
const all = (s) => [...document.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const narrow = () => matchMedia('(max-width: 980px)').matches;

const pref = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(pref)); } catch { /* storage blocked */ } };
pref.seen ||= {};

/** Which steps look finished, from the saved resume. Optional steps count once visited. */
export function doneSteps(S, seen = {}) {
  const has = (v) => String(v || '').trim().length > 0;
  return {
    start: !!(seen.start || seen.basics),
    basics: has(S.p.name) && has(S.p.email) && has(S.p.phone),
    education: S.edu.some((e) => has(e.deg) || has(e.col)),
    skills: has(S.skills),
    projects: S.proj.some((x) => has(x.t)),
    experience: S.exp.some((x) => has(x.t) || has(x.org)) || !!seen.experience,
    extras: [S.cert, S.ach, S.lang, S.course, S.int].some(has) || !!seen.extras,
    template: !!seen.template,
    download: !!seen.download,
  };
}

let cur = null;
function go(step, { focus = true, fromHash = false } = {}) {
  if (!STEPS.includes(step)) step = 'start';
  const wiz = one('#wiz');
  if (wiz.classList.contains('wall')) {
    one(`.wstep[data-step="${step}"]`)?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
    closeNavOnPhone();
    return;
  }
  const from = STEPS.indexOf(cur), to = STEPS.indexOf(step);
  for (const sec of all('.wstep')) {
    const on = sec.dataset.step === step;
    sec.hidden = !on;
    sec.classList.remove('in-fwd', 'in-back');
    if (on && cur && !calm) { void sec.offsetWidth; sec.classList.add(to >= from ? 'in-fwd' : 'in-back'); }
  }
  cur = step;
  pref.seen[step] = true; pref.step = step; keep();
  one('#wWhere').textContent = `Step ${to + 1} of ${STEPS.length} · ${NAMES[step]}`;
  one('#wBar').style.width = ((to + 1) / STEPS.length) * 100 + '%';
  wiz.dataset.step = step;
  if (!fromHash && location.hash !== '#' + step) history.replaceState(null, '', '#' + step);
  refresh();
  closeNavOnPhone();
  if (focus) {
    const h = one(`.wstep[data-step="${step}"] h2, .wstep[data-step="${step}"] h3`);
    h?.setAttribute('tabindex', '-1');
    h?.focus({ preventScroll: true });
    const top = one('.wmain').getBoundingClientRect().top + scrollY - 70;
    if (scrollY > top) scrollTo({ top, behavior: calm ? 'auto' : 'smooth' });
  }
}

function refresh() {
  const d = doneSteps(load(), pref.seen);
  const n = STEPS.filter((k) => d[k]).length, pct = Math.round((n / STEPS.length) * 100);
  for (const a of all('.wsteps a')) {
    const k = a.dataset.step;
    a.classList.toggle('done', !!d[k]);
    if (k === cur) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current');
  }
  for (const a of all('.wtools a[data-step]')) a.classList.toggle('on', a.dataset.step === cur);
  one('#wRing').setAttribute('stroke-dasharray', `${Math.max(pct, 0.5)} 100`);
  one('#wPct').textContent = `${pct}% done`;
  const next = STEPS.find((k) => !d[k]);
  one('#wLeft').textContent = next ? `Next: ${NAMES[next]}` : 'Ready to download';
}

/* ---------- side menu ---------- */
function setNav(open, save = true) {
  const wiz = one('#wiz');
  wiz.classList.toggle('navclosed', !open);
  one('#wMenu').setAttribute('aria-expanded', String(open));
  one('#wScrim').hidden = !(open && narrow());
  if (save && !narrow()) { pref.nav = open; keep(); }
}
const closeNavOnPhone = () => { if (narrow()) setNav(false, false); };

/* ---------- one-page view ---------- */
function setAll(on) {
  one('#wiz').classList.toggle('wall', on);
  one('#wAll').checked = on;
  for (const sec of all('.wstep')) sec.hidden = on ? false : sec.dataset.step !== cur;
  pref.all = on; keep();
}

export function startWizard() {
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-step]');
    if (a) { e.preventDefault(); go(a.dataset.step); return; }
    const g = e.target.closest('[data-go]');
    if (g) { go(g.dataset.go); return; }
    if (e.target.closest('[data-paste]')) {
      e.preventDefault();
      if (cur !== 'start') go('start', { focus: false });
      const box = one('#gPaste');
      box.classList.add('glow');
      one('#raw').focus({ preventScroll: true });
      box.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' });
      setTimeout(() => box.classList.remove('glow'), 1600);
    }
  });
  addEventListener('hashchange', () => go(location.hash.slice(1), { fromHash: true }));
  one('#wMenu').onclick = () => setNav(one('#wiz').classList.contains('navclosed'));
  one('#wClose').onclick = () => setNav(false);
  one('#wScrim').onclick = () => setNav(false);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && narrow() && !one('#wiz').classList.contains('navclosed')) { setNav(false); one('#wMenu').focus(); }
  });
  one('#wAll').onchange = () => setAll(one('#wAll').checked);
  let t = 0;
  document.addEventListener('input', () => { clearTimeout(t); t = setTimeout(refresh, 250); });
  // Quick build: once the paste fills the form, go straight to the download step to check and download.
  one('#doParse').addEventListener('click', () => setTimeout(() => { if (/^Filled/.test(one('#fmsg').textContent)) go('download'); }, 0));
  one('#pvToggle').onclick = () => {
    const open = one('#pvBody').hidden;
    one('#pvBody').hidden = !open;
    one('#pvToggle').setAttribute('aria-expanded', String(open));
    one('#pvToggle').textContent = open ? 'Hide preview' : 'Show preview';
  };
  setNav(narrow() ? false : pref.nav !== false, false);
  const first = location.hash.slice(1);
  go(STEPS.includes(first) ? first : pref.step || 'start', { focus: false, fromHash: true });
  if (pref.all) setAll(true);
}
