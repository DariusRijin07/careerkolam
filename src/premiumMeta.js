// Names and notes of the premium templates. Kept apart from src/premium.js so pages can
// list them without loading jsPDF.
export const PREMIUM = {
  spotlight: { name: 'Spotlight', photo: true, note: 'A gradient hero with your photo and a QR code, then your best numbers as big stat cards. One column, ATS-safe.' },
  dashboard: { name: 'Dashboard', photo: true, note: 'A dark profile panel with your photo, a CGPA gauge, skills and a QR code. Projects sit in cards. ATS reads the main column first.' },
  bento: { name: 'Bento', photo: true, note: 'Every section in its own soft card, short ones side by side, like a product page. Clickable links.' },
  vertical: { name: 'Vertical', photo: true, note: 'Your name runs up a coral-to-gold band beside your photo. Bold and memorable, with a QR code.' },
  infographic: { name: 'Infographic', photo: false, note: 'An at-a-glance row: CGPA gauge, projects, internships and certificates, then icon headings and a timeline.' },
  terminal: { name: 'Terminal', photo: false, note: 'Your resume as a code editor window, with code-style headings and skill tags. Made for tech and IT roles.' },
  midnight: { name: 'Midnight', photo: true, note: 'Night mode: a dark page with gold details and a QR code. Stands out on a phone, email or WhatsApp.' },
  consultant: { name: 'Consultant', photo: false, note: 'Section names in a left margin and a Key results box up top, like a consulting CV. Crimson and calm.' },
  rangoli: { name: 'Rangoli', photo: false, note: 'A kolam border down the page, pill headings, skill chips and a QR code. Festive but professional.' },
  ivory: { name: 'Ivory', photo: false, note: 'Ivory paper, a centred serif name with a gold flourish, short sections side by side. Quiet luxury.' },
};
export const PREMIUM_IDS = Object.keys(PREMIUM);
export const isPremium = (id) => Object.hasOwn(PREMIUM, id);
