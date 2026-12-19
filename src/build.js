// Resume builder page: form, live preview, resume health, PDF and the Kolam Pro dialog.
// The job post itself is checked on /job-match/; both pages share the saved resume.
import './common.js';
import { esc, clone } from './utils.js';
import { BLANK, SAMPLE, load, save as persist } from './state.js';
import { model, plain, health } from './resume.js';
import { parse } from './parse.js';
import { genSum } from './summary.js';
import { PAYMENTS_ENABLED, PRO_PRICE_INR, STORAGE_KEY } from './config.js';
import { $, dotLi, tipLi, msg as show, onOtherTabSave } from './ui.js';
import { TEMPLATES, arrange, isPaid } from './templates.js';

let S = load();
let undoS = null;
const save = () => persist(S);

/* ---------- form ---------- */
const get = (k) => k.split('.').reduce((o, p) => o?.[p], S);
function set(k, v) {
  const ps = k.split('.');
  let o = S;
  for (let i = 0; i < ps.length - 1; i++) o = o[ps[i]];
  o[ps.at(-1)] = v;
}
const fid = (k) => 'f-' + k.replace(/\./g, '-');
const fld = (k, l, t = 'text', ph = '', cls = '') =>
  `<div class="${cls}"><label for="${fid(k)}">${l}</label><input id="${fid(k)}" data-k="${k}" type="${t}" value="${esc(get(k))}" placeholder="${esc(ph)}"></div>`;
const ta = (k, l, ph = '', r = 3) =>
  `<div class="full"><label for="${fid(k)}">${l}</label><textarea id="${fid(k)}" data-k="${k}" rows="${r}" placeholder="${esc(ph)}">${esc(get(k))}</textarea></div>`;
const rmB = (k) => `<button class="btn ghost rm" type="button" data-rm="${k}">Remove</button>`;

function groups() {
  $('#fBasic').innerHTML = [
    ['name', 'Full name', 'text', '', ''], ['role', 'Role you want', 'text', 'Data Analyst', ''],
    ['email', 'Email', 'email', '', ''], ['phone', 'Phone', 'tel', '', ''],
    ['city', 'City', 'text', 'Chennai', ''], ['link', 'LinkedIn', 'url', 'linkedin.com/in/…', ''],
    ['web', 'GitHub or portfolio', 'url', '', 'full'],
  ].map(([k, l, t, ph, c]) => fld('p.' + k, l, t, ph, c)).join('');
  $('#fEdu').innerHTML = S.edu.map((e, i) => `<div class="ent"><div class="g2">${fld(`edu.${i}.deg`, 'Degree or class', 'text', 'B.Tech, AI and Data Science', 'full')}${fld(`edu.${i}.col`, 'College or school', 'text', '', 'full')}${fld(`edu.${i}.yr`, 'Years', 'text', '2022 – 2026')}${fld(`edu.${i}.score`, 'CGPA or %', 'text', 'CGPA 8.4')}</div>${rmB('edu.' + i)}</div>`).join('');
  $('#fProj').innerHTML = S.proj.map((e, i) => `<div class="ent"><div class="g2">${fld(`proj.${i}.t`, 'Project title')}${fld(`proj.${i}.tech`, 'Tools used', 'text', 'Python, SQL')}${fld(`proj.${i}.l`, 'Link (GitHub or live demo)', 'url', 'github.com/you/project', 'full')}${ta(`proj.${i}.b`, 'What you did and the result, one point per line', 'Built … that … by …', 3)}</div>${rmB('proj.' + i)}</div>`).join('');
  $('#fExp').innerHTML = S.exp.map((e, i) => `<div class="ent"><div class="g2">${fld(`exp.${i}.t`, 'Role', 'text', 'Data Analytics Intern')}${fld(`exp.${i}.org`, 'Company')}${fld(`exp.${i}.dur`, 'Dates', 'text', 'Jun – Jul 2025', 'full')}${ta(`exp.${i}.b`, 'What you did and the result, one point per line', '', 3)}</div>${rmB('exp.' + i)}</div>`).join('');
  for (const k of ['sum', 'skills', 'cert', 'ach', 'lang', 'course', 'int']) $('#' + fid(k)).value = S[k] || '';
}

/* ---------- preview ---------- */
/** Resume HTML for a template. Same order as the PDF: header, main column, then side column. */
function resumeHtml(m, tpl) {
  const secs = (list) => list.map((s) => `<section><h4>${esc(s.t)}</h4>` + s.items.map((it) =>
    `<div class="it">${it.h ? `<div class="ht"><b>${esc(it.h)}</b>${it.r ? `<span>${esc(it.r)}</span>` : ''}</div>` : ''}${it.sub ? `<div class="sb">${esc(it.sub)}</div>` : ''}${it.text ? `<p>${it.lab ? `<b>${esc(it.lab)}:</b> ` : ''}${esc(it.text)}</p>` : ''}${it.b?.length ? `<ul>${it.b.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div>`).join('') + '</section>').join('');
  const head = `<header><h3 class="rn">${esc(m.name || 'Your name')}</h3>${m.role ? `<div class="rr">${esc(m.role)}</div>` : ''}<div class="rc">${m.contact.map(esc).join(' · ') || '<span class="empty">Email · Phone · City · LinkedIn</span>'}</div></header>`;
  if (!m.secs.length) return head + '<p class="empty" style="margin-top:20px">Your sections appear here as you fill the form.</p>';
  const { main, side } = arrange(m, tpl);
  return head + (side.length ? `<div class="cols"><div class="mainc">${secs(main)}</div><aside class="sidec">${secs(side)}</aside></div>` : secs(main));
}

function preview(m) {
  const paper = $('#paper');
  paper.className = 'paper t-' + S.tpl;
  paper.innerHTML = resumeHtml(m, S.tpl);
  // Thumbnails show the person's own resume in every template.
  for (const t of TEMPLATES) {
    const mini = document.querySelector(`[data-tpl="${t.id}"] .mini .paper`);
    if (mini) mini.innerHTML = resumeHtml(m, t.id);
  }
}

function drawHealth(m) {
  const { score, items, tips } = health(S, m);
  $('#hScore').textContent = score;
  $('#hBar').style.width = score + '%';
  $('#hList').innerHTML = items.map((x) => dotLi(x.ok, x.text)).join('');
  $('#hTipsBox').hidden = !tips.length;
  $('#hTips').innerHTML = tips.map(tipLi).join('');
}

function draw() {
  const m = model(S);
  preview(m); drawHealth(m);
  $('#sampleNote').hidden = !S.sample;
  const pro = isPaid(S.tpl);
  $('#proNote').hidden = !pro;
  document.querySelectorAll('[data-tpl]').forEach((b) => { b.setAttribute('aria-checked', String(b.dataset.tpl === S.tpl)); b.tabIndex = b.dataset.tpl === S.tpl ? 0 : -1; });
  $('#tplNote').textContent = TEMPLATES.find((t) => t.id === S.tpl).note;
  $('#dlPdf').textContent = pro ? 'Download Kolam Pro' : 'Download PDF';
}

const undo = () => { if (undoS) { S = undoS; undoS = null; groups(); draw(); save(); } };
const msg = (id, text, withUndo) => show(id, text, withUndo ? undo : null);
function replace(next, text) { undoS = clone(S); S = next; groups(); draw(); save(); msg('#fmsg', text, true); }

/* ---------- events ---------- */
document.addEventListener('input', (e) => {
  const k = e.target.dataset?.k;
  if (!k) return;
  set(k, e.target.value);
  S.sample = false;
  save(); draw();
});

document.addEventListener('click', (e) => {
  const t = e.target.closest('button');
  if (!t) return;
  if (t.dataset.add) {
    const k = t.dataset.add;
    S[k].push(clone(BLANK[k][0]));
    groups(); draw(); save();
    document.querySelector(`[data-k^="${k}.${S[k].length - 1}."]`)?.focus();
    return;
  }
  if (t.dataset.rm) {
    const [k, i] = t.dataset.rm.split('.');
    undoS = clone(S);
    S[k].splice(+i, 1);
    if (!S[k].length && k !== 'exp') S[k].push(clone(BLANK[k][0]));
    groups(); draw(); save(); msg('#fmsg', 'Removed.', true);
    return;
  }
  if (t.dataset.tpl) { S.tpl = t.dataset.tpl; save(); draw(); }
});

$('#doParse').onclick = () => {
  const v = $('#raw').value.trim();
  if (!v) { msg('#fmsg', 'Paste your details in the box first.'); return; }
  replace(parse(v, S.jd), 'Filled from your text. Check each part below.');
};
$('#genSum').onclick = () => { undoS = clone(S); S.sum = genSum(S); S.sample = false; $('#f-sum').value = S.sum; save(); draw(); msg('#fmsg', 'Summary written. Edit it so it sounds like you.', true); };
$('#loadSample').onclick = () => { const n = clone(SAMPLE); n.jd = S.jd; replace(n, 'Sample loaded.'); };
$('#clearAll').onclick = () => { const n = clone(BLANK); n.jd = S.jd; replace(n, 'Cleared.'); };
$('#copyTxt').onclick = async () => {
  try { await navigator.clipboard.writeText(plain(model(S))); msg('#pmsg', 'Resume text copied. Paste it into job portal forms.'); }
  catch { msg('#pmsg', 'Copying is blocked here. Select the text in the preview instead.'); }
};
$('#printIt').onclick = () => window.print();

/* ---------- Kolam Pro (payments off) ---------- */
const dlg = $('#proDlg');
const openPro = () => { dlg.hidden = false; $('#proClose').focus(); };
const closePro = () => { dlg.hidden = true; $('#dlPdf').focus(); };
$('#proClose').onclick = closePro;
dlg.addEventListener('click', (e) => { if (e.target === dlg) closePro(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !dlg.hidden) closePro(); });
$('#proFree').onclick = () => { dlg.hidden = true; download('classic'); };
$('#proPay').disabled = !PAYMENTS_ENABLED;
$('#proPay').textContent = PAYMENTS_ENABLED ? `Pay ₹${PRO_PRICE_INR} with UPI` : `Pay ₹${PRO_PRICE_INR} with UPI · Coming soon`;
$('#dlPdf').onclick = () => { if (isPaid(S.tpl) && !PAYMENTS_ENABLED) openPro(); else download(S.tpl); };

async function download(template) {
  const m = model(S);
  msg('#pmsg', 'Making your PDF…');
  try {
    const { makePdf, fileName } = await import('./pdf.js'); // jsPDF loads only when needed
    const fn = fileName(m);
    const blob = makePdf(m, { template }).output('blob');
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement('a'), { href: url, download: fn });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    msg('#pmsg', 'Downloaded ' + fn);
  } catch (err) {
    msg('#pmsg', 'Could not make the PDF. ' + (err?.message || ''));
  }
}

/* ---------- start ---------- */
// The job match page can add skills or set the target role in another tab.
onOtherTabSave(STORAGE_KEY, () => { S = load(); groups(); draw(); });
groups();
draw();

/* Template picker: arrow keys move between templates, like a radio group. */
$('.tgrid').addEventListener('keydown', (e) => {
  const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (!d) return;
  e.preventDefault();
  const bs = [...document.querySelectorAll('.tgrid [data-tpl]')];
  const next = bs[(bs.indexOf(document.activeElement) + d + bs.length) % bs.length];
  next.focus(); next.click();
});
/* Scale the thumbnails to their box. */
const fitMini = () => document.querySelectorAll('.mini').forEach((x) => x.style.setProperty('--k', x.clientWidth / 520));
new ResizeObserver(fitMini).observe($('.tgrid'));
// On narrow screens the picker scrolls sideways: show the saved choice.
{ const g = $('.tgrid'), b = g.querySelector('[aria-checked="true"]'); if (b) g.scrollLeft = b.offsetLeft - g.offsetLeft - 8; }
