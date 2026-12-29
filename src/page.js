// Pages with no tools of their own (pricing, FAQ, 404).
import './common.js';
import { payStatus } from './pay.js';

// Pricing page: turn the Pro and pass buttons into links once payments are switched on.
const proBuy = document.querySelector('#proBuy');
if (proBuy) payStatus().then((s) => {
  if (!s.enabled) return;
  const pass = s.plans.includes('pass');
  if (pass) document.querySelector('#passBuy').replaceWith(Object.assign(document.createElement('a'), { className: 'btn acc', href: '/practice/', textContent: 'Get the Job Hunt Pass' }));
  if (!s.plans.includes('pro')) return;
  const a = Object.assign(document.createElement('a'), { className: 'btn acc', href: '/build/', textContent: 'Get Pro templates' });
  proBuy.replaceWith(a);
  document.querySelector('#payNote').textContent = 'Pro templates are on sale. Pick one in the builder and download it to pay.' + (pass ? '' : ' The Job Hunt Pass is coming soon.');
});
