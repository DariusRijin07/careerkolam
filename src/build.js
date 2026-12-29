// Resume builder page: form, live preview, resume health, PDF and the Kolam Pro dialog.
// The job post itself is checked on /job-match/; both pages share the saved resume.
import './common.js';
import { esc, clone } from './utils.js';
import { BLANK, SAMPLE, load, save as persist } from './state.js';
import { model, plain, health } from './resume.js';
import { parse } from './parse.js';
import { genSum } from './summary.js';
import { PRO_PRICE_INR, STORAGE_KEY } from './config.js';
import { payStatus, buy, restore, unlocked } from './pay.js';
import { $, dotLi, tipLi, msg as show, onOtherTabSave } from './ui.js';
import { TEMPLATES, arrange, isPaid, showsPhoto, ON_LINE } from './templates.js';
import { postBox } from './postbox.js';
import { startWizard, go } from './wizard.js';
import { suggest, addSkill } from './suggest.js';
import { isPremium } from './premiumMeta.js';
import { showPdf } from './pdfview.js';
// jsPDF and the premium fonts load only when needed
const pdfMod = async (tpl) => {
  const [p, f] = await Promise.all([import('./pdf.js'), import('./pdffonts.js')]);
  if (tpl) await f.prepFonts(tpl);
  return p;
};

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
const fld = (k, l, t = 'text', ph = '', cls = '', auto = 'off') =>
  `<div class="${cls}"><label for="${fid(k)}">${l}</label><input id="${fid(k)}" data-k="${k}" type="${t}" autocomplete="${auto}" value="${esc(get(k))}" placeholder="${esc(ph)}"></div>`;
const ta = (k, l, ph = '', r = 3) =>
  `<div class="full"><label for="${fid(k)}">${l}</label><textarea id="${fid(k)}" data-k="${k}" rows="${r}" placeholder="${esc(ph)}">${esc(get(k))}</textarea></div>`;
const rmB = (k) => `<button class="btn ghost rm" type="button" data-rm="${k}">Remove</button>`;

/* Education, project and internship entries fold to one line, so only the one being edited is open. */
const blank = (e) => !Object.values(e).some((v) => String(v || '').trim());
const TITLES = {
  edu: (e) => [e.deg || e.col || 'Your degree', e.score],
  proj: (e) => [e.t || 'Your project', e.tech],
  exp: (e) => [e.t || e.org || 'Your internship', e.t ? e.org : ''],
};
const titleHtml = (k, e) => { const [t, more] = TITLES[k](e); return `<b>${esc(t)}</b>${more ? `<small>${esc(more)}</small>` : ''}`; };
function entries(k, body, open) {
  if (open == null) open = S[k].length === 1 ? 0 : S[k].findIndex(blank);
  return S[k].map((e, i) => `<details class="fold ent" name="${k}" data-ent="${k}.${i}"${i === open ? ' open' : ''}><summary><span class="et">${titleHtml(k, e)}</span></summary><div class="fin"><div class="g2">${body(i)}</div>${k === 'exp' || S[k].length > 1 || !blank(e) ? rmB(`${k}.${i}`) : ''}</div></details>`).join('');
}

/** Draw the form. `open` = { edu: 1 } opens that entry; the rest stay folded. */
function groups(open = {}) {
  $('#fBasic').innerHTML = [
    ['name', 'Full name', 'text', '', '', 'name'], ['role', 'Job you want', 'text', 'Data Analyst', '', 'organization-title'],
    ['phone', 'Phone', 'tel', '', '', 'tel'], ['email', 'Email', 'email', '', '', 'email'],
    ['city', 'City', 'text', 'Chennai', '', 'address-level2'], ['link', 'LinkedIn (optional)', 'url', 'linkedin.com/in/…', '', 'off'],
  ].map(([k, ...rest]) => fld('p.' + k, ...rest)).join('');
  $('#fWeb').innerHTML = fld('p.web', 'GitHub or portfolio link', 'url', 'github.com/you');
  $('#fEdu').innerHTML = entries('edu', (i) => fld(`edu.${i}.deg`, 'Degree or class', 'text', 'B.Tech, AI and Data Science', 'full') + fld(`edu.${i}.col`, 'College or school', 'text', '', 'full') + fld(`edu.${i}.yr`, 'Years', 'text', '2022 – 2026', 'half') + fld(`edu.${i}.score`, 'CGPA or %', 'text', 'CGPA 8.4', 'half'), open.edu);
  $('#fProj').innerHTML = entries('proj', (i) => fld(`proj.${i}.t`, 'Project name', 'text', 'Sales dashboard') + fld(`proj.${i}.tech`, 'Tools used', 'text', 'Python, SQL') + ta(`proj.${i}.b`, 'What you did and what came of it, one point per line', 'Built a dashboard from 12,000 rows of sales data', 3) + fld(`proj.${i}.l`, 'Link (optional)', 'url', 'github.com/you/project', 'full'), open.proj);
  // Internships stay out of the way until someone asks for one.
  const showExp = open.exp != null || S.exp.some((e) => !blank(e));
  $('#fExp').innerHTML = showExp ? entries('exp', (i) => fld(`exp.${i}.t`, 'Role', 'text', 'Data Analytics Intern') + fld(`exp.${i}.org`, 'Company') + fld(`exp.${i}.dur`, 'Dates', 'text', 'Jun – Jul 2025', 'full') + ta(`exp.${i}.b`, 'What you did and what came of it, one point per line', '', 3), open.exp) : '';
  $('#expHint').hidden = showExp;
  for (const k of ['sum', 'skills', 'cert', 'ach', 'lang', 'course', 'int']) $('#' + fid(k)).value = S[k] || '';
  // Optional parts that already have something in them start open.
  for (const k of ['cert', 'ach', 'lang', 'course', 'int']) $('#' + fid(k)).closest('details').open = !!S[k];
  $('#moreYou').open = !!(S.p.web || S.photo);
  document.querySelectorAll('[data-deg]').forEach((b) => { b.hidden = S.edu.some((e) => e.deg.toLowerCase().startsWith(b.dataset.deg.toLowerCase()) && !/^\w/.test(e.deg.slice(b.dataset.deg.length))); });
  drawSug();
}
function drawSug() {
  const list = suggest(S);
  $('#sugBox').hidden = !list.length;
  $('#sug').innerHTML = list.map((x) => `<button type="button" data-skill="${esc(x)}">${esc(x)}</button>`).join('');
}

/* ---------- preview ---------- */
/** Resume HTML for a template. Same order as the PDF: header, main column, then side column. */
function resumeHtml(m, tpl) {
  const secs = (list) => list.map((s) => `<section${tpl === 'timeline' && ON_LINE.has(s.t) ? ' class="tl"' : ''}><h4>${esc(s.t)}</h4>` + s.items.map((it) =>
    `<div class="it">${it.h ? `<div class="ht"><b>${esc(it.h)}</b>${it.r ? `<span>${esc(it.r)}</span>` : ''}</div>` : ''}${it.sub ? `<div class="sb">${esc(it.sub)}</div>` : ''}${it.text ? `<p>${it.lab ? `<b>${esc(it.lab)}:</b> ` : ''}${esc(it.text)}</p>` : ''}${it.b?.length ? `<ul>${it.b.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div>`).join('') + '</section>').join('');
  const nm = m.name || 'Your name';
  let nameHtml = esc(nm);
  if (tpl === 'editorial') {
    const parts = nm.trim().split(/\s+/);
    if (parts.length > 1) nameHtml = `${esc(parts.slice(0, -1).join(' '))} <em>${esc(parts.at(-1))}</em>`;
  }
  const pic = m.photo && showsPhoto(tpl) ? `<img class="ph" src="${esc(m.photo)}" alt="">` : '';
  const contact = m.contact.map(esc).join(' · ') || '<span class="empty">Email · Phone · City · LinkedIn</span>';
  const role = m.role ? `<div class="rr">${esc(m.role)}</div>` : '';
  if (tpl === 'navy') {
    const { main, side } = arrange(m, tpl);
    const cl = m.contact.length ? m.contact.map((c) => `<p>${esc(c)}</p>`).join('') : '<p class="empty">Email, phone, city, LinkedIn</p>';
    const body = m.secs.length ? secs(main) : '<p class="empty" style="margin-top:20px">Your sections appear here as you fill the form.</p>';
    return `<div class="cols"><div class="mainc"><header><h3 class="rn">${nameHtml}</h3>${role}</header>${body}</div><aside class="sidec">${pic}<section><h4>Contact</h4>${cl}</section>${secs(side)}</aside></div>`;
  }
  const head = `<header>${pic}<div class="hd"><h3 class="rn">${nameHtml}</h3>${role}<div class="rc">${contact}</div></div></header>`;
  if (!m.secs.length) return head + '<p class="empty" style="margin-top:20px">Your sections appear here as you fill the form.</p>';
  const { main, side } = arrange(m, tpl);
  return head + (side.length ? `<div class="cols"><div class="mainc">${secs(main)}</div><aside class="sidec">${secs(side)}</aside></div>` : secs(main));
}

/* Premium templates preview as the real PDF (drawn by pdf.js), a moment after typing stops. */
let pvTimer = 0, thTimer = 0, pvRun = 0;
function premiumPreview(m) {
  clearTimeout(pvTimer);
  const run = ++pvRun, tpl = S.tpl;
  pvTimer = setTimeout(async () => {
    const box = document.createElement('div');
    const { makePdf } = await pdfMod(tpl);
    showPdf(box, makePdf(m, { template: tpl }), { width: $('#paper').clientWidth })
      .then(() => { if (run === pvRun && S.tpl === tpl) $('#paper').replaceChildren(...box.children); })
      .catch((e) => { console.error(e); if (run === pvRun) $('#paper').innerHTML = '<p class="empty" style="padding:20px">The preview could not be drawn. Your PDF download still works.</p>'; });
  }, $('#paper').querySelector('canvas') ? 250 : 0);
}
const onDownload = () => $('#wiz').dataset.step === 'download';
function premiumThumbs(m) {
  clearTimeout(thTimer);
  thTimer = setTimeout(async () => {
    if (!onDownload() || $('.tgrid').dataset.kind !== 'premium') return;
    const { makePdf } = await pdfMod();
    for (const t of TEMPLATES.filter((x) => isPremium(x.id))) {
      const mini = document.querySelector(`[data-tpl="${t.id}"] .mini .paper`);
      if (!mini) continue;
      await (await import('./pdffonts.js')).prepFonts(t.id);
      try { await showPdf(mini, makePdf(m, { template: t.id }), { pages: 1, width: 180 }); } catch { /* keep the old one */ }
    }
  }, 700);
}

function preview(m) {
  const paper = $('#paper');
  if (isPremium(S.tpl)) {
    if (!paper.classList.contains('pdfv')) { paper.className = 'paper pdfv'; paper.innerHTML = '<p class="empty" style="padding:20px">Drawing your PDF…</p>'; }
    premiumPreview(m);
  } else {
    pvRun++;
    paper.className = 'paper t-' + S.tpl;
    paper.innerHTML = resumeHtml(m, S.tpl);
  }
  thumbs(m);
}

/** Template thumbnails show the person's own resume. Only drawn while they're on screen. */
function thumbs(m) {
  if (!onDownload()) return;
  for (const t of TEMPLATES) {
    const mini = document.querySelector(`[data-tpl="${t.id}"] .mini .paper`);
    if (mini && !isPremium(t.id)) mini.innerHTML = resumeHtml(m, t.id);
  }
  premiumThumbs(m);
}

function drawHealth(m) {
  const { score, items, tips } = health(S, m);
  $('#hScore').textContent = score;
  $('#hList').innerHTML = items.map((x) => dotLi(x.ok, x.text)).join('');
  $('#hTipsBox').hidden = !tips.length;
  $('#hTips').innerHTML = tips.map(tipLi).join('');
}

function draw() {
  const m = model(S);
  preview(m); drawHealth(m);
  $('#sampleBar').hidden = !S.sample || $('#wiz').dataset.step === 'start';
  const mine = !S.sample && m.secs.length + m.contact.length + m.name.length > 0;
  $('#wContinue').hidden = !mine; $('#clearAll').hidden = !mine; $('#wNew').hidden = mine; $('#loadSample').hidden = mine;
  const gaps = [['name', 'your name'], ['phone', 'a phone number'], ['email', 'an email']].filter(([k]) => !S.p[k].trim()).map(([, l]) => l);
  $('#missing').hidden = !gaps.length;
  $('#missing').innerHTML = gaps.length ? `Still missing: ${gaps.join(', ')}. <button class="btn ghost" type="button" data-step="basics">Add now</button>` : '';
  const pro = isPaid(S.tpl) && !unlocked('pro');
  $('#proNote').hidden = !pro;
  document.querySelectorAll('[data-tpl]').forEach((b) => { b.setAttribute('aria-checked', String(b.dataset.tpl === S.tpl)); b.tabIndex = b.dataset.tpl === S.tpl ? 0 : -1; });
  const tp = TEMPLATES.find((t) => t.id === S.tpl);
  $('#tplNote').textContent = tp.note + (S.photo && !tp.photo ? ' This template leaves your photo out.' : '');
  $('#phRm').hidden = !S.photo;
  $('#phMsg').textContent = S.photo ? `Photo added. It shows in ${TEMPLATES.filter((t) => t.photo).map((t) => t.name).join(', ')}.` : '';
  $('#dlPdf').textContent = pro ? `Download ${tp.name}` : 'Download PDF';
}

const undo = () => { if (undoS) { S = undoS; undoS = null; groups(); draw(); save(); } };
const msg = (id, text, withUndo) => show(id, text, withUndo ? undo : null);
function replace(next, text, withUndo = true) { undoS = clone(S); S = next; groups(); draw(); save(); msg('#fmsg', text, withUndo); }

/* ---------- events ---------- */
document.addEventListener('input', (e) => {
  const k = e.target.dataset?.k;
  if (!k) return;
  set(k, e.target.value);
  S.sample = false;
  save(); draw();
  if (k === 'skills' || k === 'p.role') drawSug();
  const ent = e.target.closest('[data-ent]');
  if (ent) { const [g, i] = ent.dataset.ent.split('.'); ent.querySelector('.et').innerHTML = titleHtml(g, S[g][i]); }
});

document.addEventListener('click', (e) => {
  const t = e.target.closest('button');
  if (!t) return;
  if (t.dataset.add) {
    const k = t.dataset.add;
    // An entry that's still empty is used before a new one is made.
    if (!S[k].length || !blank(S[k].at(-1))) S[k].push(clone(BLANK[k][0]));
    const i = S[k].length - 1;
    if (t.dataset.deg) S[k][i].deg = t.dataset.deg;
    S.sample = false;
    groups({ [k]: i }); draw(); save();
    document.querySelector(`[data-k="${k}.${i}.${t.dataset.deg ? 'col' : Object.keys(BLANK[k][0])[0]}"]`)?.focus();
    return;
  }
  if (t.dataset.skill) {
    S.skills = addSkill(S.skills, t.dataset.skill); S.sample = false;
    $('#f-skills').value = S.skills; save(); draw(); drawSug();
    $('#sug button')?.focus({ preventScroll: true });
    return;
  }
  if (t.dataset.kind) { showKind(t.dataset.kind); return; }
  if ('new' in t.dataset) { startNew(); return; }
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

/** A new resume starts empty, so nobody has to delete the sample first. */
function startNew() {
  const n = clone(BLANK);
  n.jd = S.jd; n.tpl = S.tpl;
  replace(n, '', false);
  go('basics');
  $('#f-p-name').focus({ preventScroll: true });
}
postBox($('#raw'), { kind: 'resume' });
$('#wContinue').onclick = () => go('basics');
$('#wPaste').onclick = () => {
  const open = $('#gPaste').hidden;
  $('#gPaste').hidden = !open;
  $('#wPaste').setAttribute('aria-expanded', String(open));
  if (open) $('#gPaste').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
};
$('#doParse').onclick = () => {
  const v = $('#raw').value.trim();
  if (!v) { $('#raw').focus(); return; }
  const n = parse(v, S.jd); n.photo = S.photo; n.tpl = S.tpl;
  replace(n, 'Filled from your text. Press Next to check each part.');
  go('basics', { keepMsg: true });
};
$('#genSum').onclick = () => { undoS = clone(S); S.sum = genSum(S); S.sample = false; $('#f-sum').value = S.sum; save(); draw(); msg('#fmsg', 'Summary written. Edit it so it sounds like you.', true); };
$('#loadSample').onclick = () => { const n = clone(SAMPLE); n.jd = S.jd; replace(n, '', false); go('download'); };
$('#clearAll').onclick = () => {
  const n = clone(BLANK); n.jd = S.jd;
  replace(n, 'Cleared.');
  go('basics', { keepMsg: true });
};
$('#copyTxt').onclick = async () => {
  try { await navigator.clipboard.writeText(plain(model(S))); msg('#pmsg', 'Resume text copied. Paste it into job portal forms.'); }
  catch { msg('#pmsg', 'Copying is blocked here. Select the text in the preview instead.'); }
};
$('#printIt').onclick = () => window.print();
$('#shareLink').onclick = async () => {
  const url = 'https://careerkolam.pages.dev/';
  if (navigator.share) { try { await navigator.share({ title: 'CareerKolam', text: 'Free ATS resume builder for freshers', url }); return; } catch (e) { if (e?.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); msg('#pmsg', 'Link copied. Send it to a friend.'); }
  catch { msg('#pmsg', 'Copying is blocked here. The link is careerkolam.pages.dev'); }
};

/* ---------- optional photo: cropped square, shrunk, kept in this browser only ---------- */
$('#phIn').addEventListener('change', (e) => {
  const f = e.target.files?.[0];
  e.target.value = '';
  if (!f) return;
  if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { show('#phMsg', 'Use a JPG, PNG or WebP photo.'); return; }
  const img = new Image();
  const url = URL.createObjectURL(f);
  img.onload = () => {
    const n = 320, c = document.createElement('canvas');
    c.width = c.height = n;
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    // Square crop from the centre, nudged up a little so faces stay in frame.
    const sx = (img.naturalWidth - side) / 2, sy = Math.max(0, (img.naturalHeight - side) * 0.3);
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, n, n);
    g.drawImage(img, sx, sy, side, side, 0, 0, n, n);
    URL.revokeObjectURL(url);
    S.photo = c.toDataURL('image/jpeg', 0.85);
    save(); draw();
  };
  img.onerror = () => { URL.revokeObjectURL(url); show('#phMsg', 'That photo could not be opened. Try another one.'); };
  img.src = url;
});
$('#phRm').onclick = () => { S.photo = ''; save(); draw(); };

/* ---------- Pro templates: Razorpay when set up, preview otherwise ---------- */
const dlg = $('#proDlg');
let pay = { enabled: false, plans: [] };
const canBuy = () => pay.enabled && pay.plans.includes('pro');
const openPro = () => { dlg.hidden = false; $('#proMsg').textContent = ''; $('#proClose').focus(); };
const closePro = () => { dlg.hidden = true; $('#dlPdf').focus(); };
function drawPay() {
  $('#proPay').disabled = !canBuy();
  $('#proPay').textContent = canBuy() ? `Pay ₹${PRO_PRICE_INR} with UPI or card` : `Pay ₹${PRO_PRICE_INR} · Coming soon`;
  $('#proPrev').textContent = canBuy() ? 'One payment unlocks all 10 premium templates in this browser. Razorpay sends a receipt with your payment ID, which unlocks them on another device.' : 'Preview only. Payments are not switched on yet, so nothing is charged.';
  $('#proRestore').hidden = !canBuy();
}
payStatus().then((s) => { pay = s; drawPay(); });
drawPay();
$('#proClose').onclick = closePro;
dlg.addEventListener('click', (e) => { if (e.target === dlg) closePro(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !dlg.hidden) closePro(); });
$('#proFree').onclick = () => { dlg.hidden = true; download('classic'); };
$('#proPay').onclick = async () => {
  const b = $('#proPay');
  b.disabled = true; $('#proMsg').textContent = 'Opening the payment window…';
  try {
    await buy('pro', S.p);
    dlg.hidden = true; draw();
    msg('#pmsg', 'Thank you. Pro templates are unlocked in this browser.');
    download(S.tpl);
  } catch (e) {
    $('#proMsg').textContent = e?.closed ? 'Payment window closed. Nothing was charged.' : e.message;
  } finally { drawPay(); }
};
$('#proRestoreGo').onclick = async () => {
  const id = $('#proPid').value;
  $('#proMsg').textContent = 'Checking your payment…';
  try { await restore(id); dlg.hidden = true; draw(); msg('#pmsg', 'Pro templates unlocked again in this browser.'); }
  catch (e) { $('#proMsg').textContent = e.message; }
};
$('#dlPdf').onclick = () => { if (isPaid(S.tpl) && !unlocked('pro')) openPro(); else download(S.tpl); };

async function download(template) {
  const m = model(S);
  msg('#pmsg', 'Making your PDF…');
  try {
    const { makePdf, fileName } = await pdfMod(template);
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
/** Show the free or the premium templates. */
function showKind(kind) {
  $('.tgrid').dataset.kind = kind;
  document.querySelectorAll('.seg button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.kind === kind)));
  fitMini();
  premiumThumbs(model(S));
  const b = $('.tgrid [aria-checked="true"]');
  $('.tgrid').scrollLeft = b?.offsetWidth ? b.offsetLeft - $('.tgrid').offsetLeft - 8 : 0;
}
for (const t of TEMPLATES) $(`[data-tpl="${t.id}"]`).classList.add(isPremium(t.id) ? 'k-premium' : 'k-free');

/* Scale the paper and the thumbnails to their boxes. */
const fitMini = () => document.querySelectorAll('.mini').forEach((x) => { if (x.clientWidth) x.style.setProperty('--k', x.clientWidth / 520); });
new ResizeObserver(fitMini).observe($('.tgrid'));
const wrap = $('.paperwrap');
new ResizeObserver(() => { if (wrap.clientWidth) wrap.style.setProperty('--z', (wrap.clientWidth / 640).toFixed(4)); }).observe(wrap);

addEventListener('wizardstep', (e) => {
  draw();
  if (e.detail === 'download') showKind(isPremium(S.tpl) ? 'premium' : 'free');
});
// A premium preview is drawn to the paper's width, so draw it again once the sheet is open.
addEventListener('previewopen', () => preview(model(S)));
startWizard({ fresh: S.sample });

/* Template picker: arrow keys move between templates, like a radio group. */
$('.tgrid').addEventListener('keydown', (e) => {
  const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (!d) return;
  e.preventDefault();
  const bs = [...document.querySelectorAll('.tgrid [data-tpl]')].filter((b) => b.offsetWidth);
  const next = bs[(bs.indexOf(document.activeElement) + d + bs.length) % bs.length];
  next.focus(); next.click();
});
