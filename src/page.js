// Pages with no tools of their own (pricing, FAQ, 404).
import './common.js';
import { payStatus } from './pay.js';

// Pricing page: turn the Pro button into a link once payments are switched on.
const proBuy = document.querySelector('#proBuy');
if (proBuy) payStatus().then((s) => {
  if (!s.enabled || !s.plans.includes('pro')) return;
  const a = Object.assign(document.createElement('a'), { className: 'btn acc', href: '/build/', textContent: 'Get Pro templates' });
  proBuy.replaceWith(a);
  document.querySelector('#payNote').textContent = 'Pro templates are on sale. Pick one in the builder and download it to pay. The Job Hunt Pass is coming soon.';
});
