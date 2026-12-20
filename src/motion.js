// Page motion: sections rise in as they scroll into view, the nav gains a shadow once the
// page scrolls, and the hero resume tilts gently with the pointer. Nothing moves for
// visitors who ask their system for reduced motion, and nothing is hidden without JavaScript.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const nav = document.querySelector('nav');
const onScroll = () => nav?.classList.toggle('scrolled', scrollY > 8);
addEventListener('scroll', onScroll, { passive: true }); onScroll();

if (!calm && 'IntersectionObserver' in window) {
  const SEL = 'main h2, main .sub, main .card, main .tc, .faq details, .feat';
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in'); io.unobserve(e.target);
  }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  const seen = new Map();
  for (const el of document.querySelectorAll(SEL)) {
    if (el.closest('.paper, .dlg, .tgrid, .prep')) continue;
    // Only hide what starts below the fold, so nothing on screen flashes away and back.
    if (el.getBoundingClientRect().top < innerHeight * 0.92) continue;
    const i = seen.get(el.parentElement) || 0; seen.set(el.parentElement, i + 1);
    el.style.setProperty('--d', Math.min(i, 5) * 0.08 + 's');
    el.classList.add('reveal'); io.observe(el);
  }
}

// Hero: tilt the resume mock toward the pointer, and let the cards float at their own pace.
const mock = document.querySelector('.mock');
if (mock && !calm && matchMedia('(pointer: fine)').matches) {
  let raf = 0, tx = 0, ty = 0;
  const hero = mock.closest('.hero');
  hero.addEventListener('pointermove', (e) => {
    const r = mock.getBoundingClientRect();
    tx = ((e.clientX - r.left) / r.width - 0.5) * 2; ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
    if (!raf) raf = requestAnimationFrame(() => { raf = 0; mock.style.setProperty('--rx', (-ty * 5).toFixed(2) + 'deg'); mock.style.setProperty('--ry', (tx * 7).toFixed(2) + 'deg'); mock.style.setProperty('--px', tx.toFixed(3)); mock.style.setProperty('--py', ty.toFixed(3)); });
  });
  hero.addEventListener('pointerleave', () => { for (const [k, v] of [['--rx', '0deg'], ['--ry', '0deg'], ['--px', '0'], ['--py', '0']]) mock.style.setProperty(k, v); });
}

/* ---------- scroll-driven scenes (Apple-style), only while a scene is on screen ---------- */
// Each [data-scroll] element gets --p from 0 to 1 as it moves through the screen. The story
// scene also gets data-step 0..3. One rAF per frame, transforms and opacity only.
const scenes = [...document.querySelectorAll('[data-scroll]')];
if (scenes.length && !calm && 'IntersectionObserver' in window) {
  document.documentElement.classList.add('motion');
  const live = new Set();
  let raf = 0;
  const frame = () => {
    raf = 0;
    const vh = innerHeight;
    for (const el of live) {
      const r = el.getBoundingClientRect();
      const story = el.classList.contains('story');
      // Story: 0 when its top reaches the top of the screen, 1 when its bottom does.
      // Others: 0 when they enter at the bottom, 1 when their middle reaches 40% from the top.
      const p = story ? -r.top / Math.max(1, r.height - vh) : (vh - r.top) / (vh * 0.6 + r.height * 0.5);
      const c = Math.max(0, Math.min(1, p));
      el.style.setProperty('--p', c.toFixed(4));
      if (story) el.dataset.step = String(Math.min(3, Math.floor(c * 4)));
      if (el.classList.contains('statement')) {
        const ws = el._words ||= [...el.querySelectorAll('.w')];
        const lit = Math.round(c * ws.length * 1.15);
        ws.forEach((w, i) => w.classList.toggle('on', i < lit));
      }
    }
  };
  const ask = () => { if (!raf) raf = requestAnimationFrame(frame); };
  const io = new IntersectionObserver((es) => { for (const e of es) (e.isIntersecting ? live.add(e.target) : live.delete(e.target)); ask(); }, { rootMargin: '20% 0px' });
  for (const el of scenes) {
    if (el.classList.contains('statement')) {
      const p = el.querySelector('.words');
      p.innerHTML = p.textContent.trim().split(/\s+/).map((w) => `<span class="w">${w.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</span>`).join(' ');
    }
    io.observe(el);
  }
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask, { passive: true });
}

/* ---------- headline words rise in one after another ---------- */
const h1 = document.querySelector('.hero h1');
if (h1 && !calm) {
  let i = 0;
  const wrap = (n) => {
    for (const c of [...n.childNodes]) {
      if (c.nodeType === 3) {
        const f = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach((t) => {
          if (!t) return;
          if (/^\s+$/.test(t)) { f.append(t); return; }
          const s = document.createElement('span'); s.className = 'hw'; s.style.setProperty('--i', i++); s.textContent = t; f.append(s);
        });
        c.replaceWith(f);
      } else if (c.nodeType === 1) wrap(c);
    }
  };
  wrap(h1);
  h1.classList.add('split');
}

/* ---------- numbers count up when they come into view ---------- */
const nums = document.querySelectorAll('.num[data-to]');
if (nums.length && !calm && 'IntersectionObserver' in window) {
  const io2 = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    io2.unobserve(e.target);
    const el = e.target, to = +el.dataset.to, t0 = performance.now(), d = 1100;
    if (!to) return;
    const step = (t) => { const k = Math.min(1, (t - t0) / d), ease = 1 - (1 - k) ** 3; el.textContent = String(Math.round(to * ease)); if (k < 1) requestAnimationFrame(step); };
    el.textContent = '0'; requestAnimationFrame(step);
  }), { threshold: 0.6 });
  nums.forEach((n) => io2.observe(n));
}

/* ---------- the hero kolam drifts a little slower than the page ---------- */
const hk = document.querySelector('.hero .kolam');
if (hk && !calm) {
  let r2 = 0;
  addEventListener('scroll', () => { if (!r2) r2 = requestAnimationFrame(() => { r2 = 0; if (scrollY < innerHeight * 1.2) hk.style.translate = `0 ${(scrollY * 0.18).toFixed(1)}px`; }); }, { passive: true });
}
