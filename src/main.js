import '@fontsource-variable/inter';
import '@fontsource/catamaran/500.css';
import '@fontsource/catamaran/600.css';
import '@fontsource/catamaran/700.css';
import './styles.css';

import { esc, clone, lines } from './utils.js';
import { BLANK, SAMPLE, SAMPLE_JD, load, save as persist } from './state.js';
import { model, plain } from './resume.js';
import { check, parseText, writeSummary } from './api.js';
import { PAYMENTS_ENABLED, PRO_PRICE_INR } from './config.js';
import { drawKolam } from './kolam.js';

const $ = (s) => document.querySelector(s);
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
  $('#jd').value = S.jd || '';
}

/* ---------- preview ---------- */
function preview(m) {
  let h = `<h3 class="rn">${esc(m.name || 'Your name')}</h3>${m.role ? `<div class="rr">${esc(m.role)}</div>` : ''}<div class="rc">${m.contact.map(esc).join(' · ') || '<span class="empty">Email · Phone · City · LinkedIn</span>'}</div>`;
  for (const s of m.secs) {
    h += `<h4>${esc(s.t.toUpperCase())}</h4>` + s.items.map((it) =>
      `<div class="it">${it.h ? `<div class="ht"><b>${esc(it.h)}</b>${it.r ? `<span>${esc(it.r)}</span>` : ''}</div>` : ''}${it.sub ? `<div class="sb">${esc(it.sub)}</div>` : ''}${it.text ? `<p>${it.lab ? `<b>${esc(it.lab)}:</b> ` : ''}${esc(it.text)}</p>` : ''}${it.b?.length ? `<ul>${it.b.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div>`).join('');
  }
  if (!m.secs.length) h += '<p class="empty" style="margin-top:20px">Your sections appear here as you fill the form.</p>';
  $('#paper').innerHTML = h;
}

const OK = '<svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
const NO = '<svg viewBox="0 0 24 24"><path d="M12 7v6M12 17h.01"/></svg>';
const dotLi = (ok, text) => `<li><span class="dot ${ok ? 'y' : 'n'}">${ok ? OK : NO}</span><span>${esc(text)}</span></li>`;

function drawHealth(h) {
  $('#hScore').textContent = h.score;
  $('#hBar').style.width = h.score + '%';
  $('#hList').innerHTML = h.items.map((x) => dotLi(x.ok, x.text)).join('');
}

const ring = (v) => `<svg class="ring" viewBox="0 0 100 100" role="img" aria-label="${v} percent match"><circle class="t" cx="50" cy="50" r="40"/><circle class="v" cx="50" cy="50" r="40" pathLength="100" stroke-dasharray="${Math.max(v, 0.5)} 100"/><text x="50" y="58" text-anchor="middle">${v}</text></svg>`;

const EMPTY_JOB = `<div class="score">${ring(0)}<div><h3>Paste a job post</h3><p class="mini">You'll get a match score, the must-have and nice-to-have skills, what your resume is missing, and checks on marks, batch and location.</p></div></div>`;

function drawCheck(r) {
  const o = $('#ckOut');
  if (r.empty) {
    o.innerHTML = EMPTY_JOB;
    return;
  }
  const chips = (a) => a.map((x) => `<button type="button" data-addsk="${esc(x.name)}">+ ${esc(x.name)}</button>`).join('');
  const showTitle = r.title && r.title.toLowerCase() !== S.p.role.trim().toLowerCase();
  o.innerHTML = `<div class="score">${ring(r.pct)}<div><h3>${esc(r.verdict)}</h3><p class="mini">${r.hit.length} of ${r.found.length} skills in this post show on your resume. Must-haves count double.</p>${showTitle ? `<button class="btn ghost" type="button" id="useTitle" data-t="${esc(r.title)}">Use “${esc(r.title)}” as my target role</button>` : ''}</div></div>
 ${r.mustMiss.length ? `<p class="kwh">Must-haves missing. Add only the ones you really have.</p><div class="kw">${chips(r.mustMiss)}</div>` : ''}
 ${r.niceMiss.length ? `<p class="kwh">Nice to have, missing</p><div class="kw">${chips(r.niceMiss)}</div>` : ''}
 ${r.hit.length ? `<p class="kwh">Already on your resume</p><div class="kw">${r.hit.map((x) => `<span class="ok">${esc(x.name)}</span>`).join('')}</div>` : ''}
 ${r.repeated.length ? `<p class="kwh">Words the post repeats that your resume doesn't use</p><div class="kw">${r.repeated.map(([k, c]) => `<span>${esc(k)} ×${c}</span>`).join('')}</div>` : ''}
 ${r.notes.length ? `<div class="notes"><ul>${r.notes.map(([y, t]) => dotLi(y, t)).join('')}</ul></div>` : ''}
 ${r.mustMiss.length ? `<p class="note">Tip: if you have ${esc(r.mustMiss.slice(0, 2).map((x) => x.name).join(' or '))}, show it in a project point too, not just in Skills.</p>` : ''}`;
}

/* The checks run on the Python server. Ask again a moment after typing stops,
   and only draw the newest answer. */
let seq = 0, timer = 0, slow = 0;
function scheduleCheck(wait = 250) {
  clearTimeout(timer);
  if (!S.jd.trim()) $('#ckOut').innerHTML = EMPTY_JOB;
  timer = setTimeout(runCheck, wait);
}
async function runCheck() {
  const my = ++seq;
  clearTimeout(slow);
  slow = setTimeout(() => { if (my === seq) $('#ckStatus').textContent = 'Waking up the checker, this can take up to a minute…'; }, 2500);
  try {
    const r = await check(S);
    if (my !== seq) return;
    drawHealth(r.health); drawCheck(r.job);
    $('#ckStatus').textContent = '';
  } catch {
    if (my !== seq) return;
    $('#ckStatus').innerHTML = 'Couldn’t reach the checker. Check your internet. <button class="btn ghost" type="button" id="retryCheck">Try again</button>';
  } finally {
    if (my === seq) clearTimeout(slow);
  }
}

function draw() {
  const m = model(S);
  preview(m); scheduleCheck();
  $('#sampleNote').hidden = !S.sample;
  const pro = S.tpl === 'pro';
  $('#paper').classList.toggle('pro', pro);
  $('#proNote').hidden = !pro;
  document.querySelectorAll('[data-tpl]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.tpl === S.tpl)));
  $('#dlPdf').textContent = pro ? 'Download Kolam Pro' : 'Download PDF';
}

function msg(id, text, undo) {
  const el = $(id);
  el.textContent = text;
  if (!undo) return;
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'btn ghost'; b.textContent = 'Undo';
  b.onclick = () => { if (undoS) { S = undoS; undoS = null; groups(); draw(); save(); el.textContent = 'Put back.'; } };
  el.append(' ', b);
}
function replace(next, text) { undoS = clone(S); S = next; groups(); draw(); save(); msg('#fmsg', text, true); }

/* ---------- events ---------- */
document.addEventListener('input', (e) => {
  const k = e.target.dataset?.k;
  if (!k) return;
  set(k, e.target.value);
  if (k !== 'jd') S.sample = false;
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
  if (t.dataset.tpl) { S.tpl = t.dataset.tpl; save(); draw(); return; }
  if (t.id === 'retryCheck') { $('#ckStatus').textContent = 'Checking…'; runCheck(); return; }
  if (t.id === 'useTitle') { S.p.role = t.dataset.t; $('#f-p-role').value = S.p.role; save(); draw(); msg('#pmsg', 'Target role set to ' + S.p.role + '.'); return; }
  if (t.dataset.addsk) {
    const s = t.dataset.addsk, ls = lines(S.skills);
    if (ls.length) ls[ls.length - 1] += /[:,]\s*$/.test(ls.at(-1)) ? ' ' + s : ', ' + s;
    else ls.push(s);
    S.skills = ls.join('\n'); $('#f-skills').value = S.skills; save(); draw();
  }
});

/** Disable a button while its server call runs, so a double click sends one request. */
async function busy(btn, text, fn) {
  btn.disabled = true;
  msg('#fmsg', text);
  try { await fn(); }
  catch (err) { msg('#fmsg', 'Couldn’t reach the server. ' + (err?.message || 'Check your internet and try again.')); }
  finally { btn.disabled = false; }
}
$('#doParse').onclick = () => {
  const v = $('#raw').value.trim();
  if (!v) { msg('#fmsg', 'Paste your details in the box first.'); return; }
  busy($('#doParse'), 'Reading your text…', async () => {
    const { resume } = await parseText(v, S.jd);
    replace(resume, 'Filled from your text. Check each part below.');
  });
};
$('#genSum').onclick = () => busy($('#genSum'), 'Writing a summary…', async () => {
  const { summary } = await writeSummary(S);
  undoS = clone(S); S.sum = summary; S.sample = false; $('#f-sum').value = S.sum; save(); draw();
  msg('#fmsg', 'Summary written. Edit it so it sounds like you.', true);
});
$('#loadSample').onclick = () => { const n = clone(SAMPLE); n.jd = S.jd; replace(n, 'Sample loaded.'); };
$('#clearAll').onclick = () => { const n = clone(BLANK); n.jd = S.jd; replace(n, 'Cleared.'); };
$('#sampleJd').onclick = () => { S.jd = SAMPLE_JD; $('#jd').value = S.jd; save(); draw(); };
$('#clearJd').onclick = () => { S.jd = ''; $('#jd').value = ''; save(); draw(); };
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
$('#dlPdf').onclick = () => { if (S.tpl === 'pro' && !PAYMENTS_ENABLED) openPro(); else download(S.tpl); };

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
drawKolam($('#heroKolam'));
groups();
draw();
