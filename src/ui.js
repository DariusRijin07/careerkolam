import { esc } from './utils.js';

export const $ = (s) => document.querySelector(s);

const OK = '<svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
const NO = '<svg viewBox="0 0 24 24"><path d="M12 7v6M12 17h.01"/></svg>';
/** A pass / fail line with a tick or a mark. */
export const dotLi = (ok, text) => `<li><span class="dot ${ok ? 'y' : 'n'}">${ok ? OK : NO}</span><span>${esc(text)}</span></li>`;

const TIP = '<svg viewBox="0 0 24 24"><path d="M12 6v12M6 12h12"/></svg>';
/** A suggestion that doesn't count against the score. */
export const tipLi = (text) => `<li><span class="dot t">${TIP}</span><span>${esc(text)}</span></li>`;

/** What a readiness score means, in words. */
export const band = (n) => (n >= 80 ? 'Interview ready' : n >= 60 ? 'Nearly there' : n >= 40 ? 'Building up' : 'Getting started');

/** Score ring. */
export const ring = (v, what = 'match') => `<svg class="ring" viewBox="0 0 100 100" role="img" aria-label="${v} percent ${what}"><circle class="t" cx="50" cy="50" r="40"/><circle class="v" cx="50" cy="50" r="40" pathLength="100" stroke-dasharray="${Math.max(v, 0.5)} 100"/><text x="50" y="58" text-anchor="middle">${v}</text></svg>`;

/** Show a status message, with an optional Undo button. */
export function msg(id, text, onUndo) {
  const el = $(id);
  el.textContent = text;
  if (!onUndo) return;
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'btn ghost'; b.textContent = 'Undo';
  b.onclick = () => { onUndo(); el.textContent = 'Put back.'; };
  el.append(' ', b);
}

/** Call fn when the resume is changed in another tab (the builder and job match share it). */
export function onOtherTabSave(key, fn) {
  window.addEventListener('storage', (e) => { if (e.key === key) fn(); });
}
