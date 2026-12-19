export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const clone = (o) => JSON.parse(JSON.stringify(o));
/** Non-empty trimmed lines. */
export const lines = (t) => String(t || '').split(/\n+/).map((s) => s.trim()).filter(Boolean);
/** Lines with any leading bullet character removed. */
export const bl = (t) => lines(t).map((l) => l.replace(/^[•\-*–·]\s*/, '')).filter(Boolean);
export const wc = (t) => String(t || '').trim().split(/\s+/).filter(Boolean).length;
export const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
