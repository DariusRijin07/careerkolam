const NS = 'http://www.w3.org/2000/svg';

/**
 * Draw a pulli kolam: a 7x7 grid of dots with rounded diamonds looping
 * around every other dot, framed by a circle. Purely decorative.
 */
export function drawKolam(svg, { n = 7, gap = 44, off = 22 } = {}) {
  if (!svg) return;
  const size = off * 2 + gap * (n - 1);
  svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
  const add = (tag, attrs) => {
    const el = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    svg.append(el);
  };
  const s = gap * 1.24, h = s / 2;
  let k = 0; // order of drawing, for the draw-on animation
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const cx = off + i * gap, cy = off + j * gap;
      add('circle', { cx, cy, r: 2.6, class: 'kd', style: `--i:${i + j}` });
      if ((i + j) % 2 === 0) add('rect', { x: cx - h, y: cy - h, width: s, height: s, rx: 18.5, transform: `rotate(45 ${cx} ${cy})`, class: 'kl', pathLength: 1, style: `--i:${k++}` });
    }
  }
  add('circle', { cx: size / 2, cy: size / 2, r: size / 2 - 9.2, class: 'kl ring0', pathLength: 1, style: `--i:${k}` });
}
