/** jsPDF's built-in fonts only cover Latin-1, so map common characters and drop the rest. */
export const clean = (s) => String(s || '')
  .replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-')
  .replace(/₹/g, 'Rs. ').replace(/…/g, '...').replace(/[•▪●]/g, '-')
  .replace(/[^\x00-\xFF]/g, '');

