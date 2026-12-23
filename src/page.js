// Pages with no tools of their own (pricing, FAQ, 404).
import './common.js';
import { payStatus } from './pay.js';

// Pricing page: turn the Pro button into a link once payments are switched on.
const proBuy = document.querySelector('#proBuy');
if (proBuy) payStatus().then((s) => {
  if (!s.enabled || !s.plans.includes('pro')) return;
  const a = Object.assign(document.createElement('a'), { className: 'btn acc', href: '/build/', textContent: 'Get Pro templates' });
  proBuy.replaceWith(a);
  const pass = s.plans.includes('pass') ? 'Get the Job Hunt Pass on the job practice page.' : 'The Job Hunt Pass is coming soon.';
  const test = s.mode === 'test' ? ' Test mode: no real money is charged.' : '';
  document.querySelector('#payNote').textContent = `Pro templates are on sale. Pick one in the builder and download it to pay. ${pass}${test}`;
});
