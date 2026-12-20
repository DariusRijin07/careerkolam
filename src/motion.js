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
