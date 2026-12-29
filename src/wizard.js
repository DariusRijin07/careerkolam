// The builder's steps: one short screen at a time, with a kolam thread that grows as you go.
// Works with build.js, which owns the form, the preview and the download.
import './wizard.css';
import { load } from './state.js';

export const STEPS = ['start', 'basics', 'education', 'skills', 'projects', 'extras', 'download'];
/** Steps from the older nine-step builder, so saved places and old links still work. */
const OLD = { experience: 'projects', template: 'download', paste: 'start' };
export const stepFrom = (s) => (STEPS.includes(s) ? s : OLD[s] || null);
const KEY = 'careerkolam.wizard.v1';
const one = (s) => document.querySelector(s);
const all = (s) => [...document.querySelectorAll(s)];
const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

let pref = {};
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(pref)); } catch { /* storage blocked */ } };

/** Which steps have something in them, from the saved resume. */
export function doneSteps(S) {
  const has = (v) => String(v || '').trim().length > 0;
  return {
    basics: has(S.p.name) && has(S.p.email) && has(S.p.phone),
    education: S.edu.some((e) => has(e.deg) || has(e.col)),
    skills: has(S.skills),
    projects: S.proj.some((x) => has(x.t)) || S.exp.some((x) => has(x.t) || has(x.org)),
    extras: [S.sum, S.cert, S.ach, S.lang, S.course, S.int].some(has),
  };
}

let cur = null;
/** Show a step. `keepMsg` leaves the last message (and its Undo) on screen. */
export function go(step, { focus = true, fromHash = false, keepMsg = false } = {}) {
  step = stepFrom(step) || 'start';
  if (step === cur) return;
  const back = STEPS.indexOf(step) < STEPS.indexOf(cur);
  for (const sec of all('.wstep')) {
    const on = sec.dataset.step === step;
    sec.hidden = !on;
    sec.classList.remove('in-fwd', 'in-back');
    if (on && cur && !calm) sec.classList.add(back ? 'in-back' : 'in-fwd');
  }
  cur = step;
  pref.step = step; keep();
  const i = STEPS.indexOf(step), last = STEPS.length - 1;
  one('#wiz').dataset.step = step;
  one('#wiz').style.setProperty('--p', i / last);
  one('#dock').hidden = step === 'start';
  one('#wNext').hidden = i === last;
  one('#dlPdf').hidden = i !== last;
  if (!keepMsg) { one('#fmsg').textContent = ''; one('#pmsg').textContent = ''; }
  // Each step is a history entry, so the phone's Back button goes back one step.
  if (!fromHash && location.hash !== '#' + step) history.pushState(null, '', '#' + step);
  refresh();
  dispatchEvent(new CustomEvent('wizardstep', { detail: step }));
  if (focus) {
    const h = one(`.wstep[data-step="${step}"] h2`);
    h.setAttribute('tabindex', '-1');
    h.focus({ preventScroll: true });
    scrollTo({ top: 0, behavior: 'instant' });
  }
}

function refresh() {
  const d = doneSteps(load());
  for (const a of all('.thread a')) {
    const k = a.dataset.step;
    a.classList.toggle('done', !!d[k]);
    if (k === cur) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current');
  }
}

const move = (by) => go(STEPS[STEPS.indexOf(cur) + by]);

/* ---------- preview sheet (phones and tablets) ---------- */
function openPreview() {
  one('#wpv').classList.add('open');
  document.body.classList.add('pvlock');
  history.pushState({ preview: true }, ''); // so Back closes the preview, not the step
  one('#pvClose').focus();
  dispatchEvent(new Event('previewopen'));
}
function hidePreview() {
  if (!one('#wpv').classList.contains('open')) return;
  one('#wpv').classList.remove('open');
  document.body.classList.remove('pvlock');
  one('#pvOpen').focus();
}

/** `fresh`: nothing of the person's own is saved yet, so begin at the start screen. */
export function startWizard({ fresh }) {
  try { pref = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { pref = {}; }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-step], button[data-step]');
    if (a) { e.preventDefault(); go(a.dataset.step); }
  });
  one('#wBack').onclick = () => move(-1);
  one('#wNext').onclick = () => move(1);
  one('#pvOpen').onclick = openPreview;
  one('#pvClose').onclick = () => history.back();
  addEventListener('popstate', hidePreview);
  addEventListener('hashchange', () => go(location.hash.slice(1), { fromHash: true }));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && one('#wpv').classList.contains('open')) history.back();
    // Enter moves to the next box, and from the last one to the next step.
    if (e.key === 'Enter' && !e.isComposing && e.target.matches?.('.wstep input[data-k]')) {
      e.preventDefault();
      const boxes = all('.wstep:not([hidden]) :is(input,textarea)[data-k]').filter((x) => x.checkVisibility());
      const next = boxes[boxes.indexOf(e.target) + 1];
      if (next) next.focus(); else move(1);
    }
  });
  let t = 0;
  document.addEventListener('input', () => { clearTimeout(t); t = setTimeout(refresh, 250); });
  const asked = stepFrom(location.hash.slice(1));
  const first = fresh && asked !== 'download' ? 'start' : asked || stepFrom(pref.step) || 'start';
  history.replaceState(null, '', '#' + first);
  go(first, { focus: false, fromHash: true });
}
