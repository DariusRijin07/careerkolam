// Pages with no tools of their own (pricing, FAQ, 404).
import './common.js';
import { payStatus } from './pay.js';

// Pricing page: turn each plan's button into a link once that plan is on sale.
const PAID = [['pro', '#proBuy', '/build/', 'Get premium templates'], ['pack', '#packBuy', '/interview/', 'Get 3 AI interviews'], ['pass', '#passBuy', '/practice/', 'Get the Job Hunt Pass']];
if (document.querySelector('#proBuy')) payStatus().then((s) => {
  const on = s.enabled ? PAID.filter(([p]) => s.plans.includes(p)) : [];
  for (const [, id, href, textContent] of on) document.querySelector(id).replaceWith(Object.assign(document.createElement('a'), { className: 'btn acc', href, textContent }));
  if (on.length) document.querySelector('#payNote').textContent = on.length === PAID.length ? 'Pick a plan to see it and pay there.' : 'Plans marked "Coming soon" aren\'t on sale yet.';
});
