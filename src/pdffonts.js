// Loads the premium templates' fonts in the browser before a PDF is made.
// If a font can't be fetched, the PDF still works in the built-in fonts.
import { loadPremiumFonts } from './premium.js';
import { isPremium } from './premiumMeta.js';

const URLS = import.meta.glob('./fonts/*.ttf', { query: '?url', import: 'default', eager: true });
const read = async (name) => {
  const r = await fetch(URLS[`./fonts/${name}.ttf`]);
  if (!r.ok) throw new Error('font ' + name);
  return r.arrayBuffer();
};

/** Get the fonts for a template ready. Never throws. */
export async function prepFonts(id) {
  if (!isPremium(id)) return;
  try { await loadPremiumFonts(id, read); } catch { /* fall back to built-in fonts */ }
}
