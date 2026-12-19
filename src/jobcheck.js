import { SK, has } from './skills.js';
import { plain } from './resume.js';
import { reEsc } from './utils.js';

const NICE = /plus|preferred|good to have|nice to have|bonus|added advantage|desirable|optional|advantageous/i;
const STOP = new Set('this that with will your from have about their they them what which when were been more into such also only other than then each some must able work working team teams role roles candidate candidates company job jobs year years good strong knowledge skills skill experience required requirements responsibilities responsibility apply hiring looking opportunity based using including across within ensure provide support make well like should would could new least over under per day days week month months time full part join us we our you are and the for any all can etc preferred desired understanding ability excellent great basic handle related field degree graduate graduates freshers fresher salary location office shift immediate joiners joining'.split(' '));
const CITIES = ['Chennai', 'Bengaluru', 'Bangalore', 'Coimbatore', 'Hyderabad', 'Pune', 'Mumbai', 'Delhi', 'Noida', 'Gurugram', 'Gurgaon', 'Kolkata', 'Kochi', 'Madurai', 'Trichy', 'Salem', 'Tirunelveli', 'Vellore', 'Hosur', 'Remote', 'Hybrid'];
const KNOWN = new Set(SK.flatMap((x) => x.slice(1)));

/**
 * Compare a resume against a job post.
 * Skills on lines that say "plus", "preferred", "good to have" etc. are nice-to-haves;
 * everything else is a must-have and counts double in the score.
 * Also checks marks / CGPA cut-offs, batch year, location, experience and degrees.
 */
export function analyseJob(S, m) {
  const jd = (S.jd || '').trim();
  if (!jd) return { empty: true };
  const R = plain(m), jl = jd.split(/\n+/);

  const found = SK.filter((s) => has(jd, s)).map((s) => {
    const ls = jl.filter((l) => has(l, s));
    return { name: s[0], nice: ls.length > 0 && ls.every((l) => NICE.test(l)), in: has(R, s) };
  });
  const w = (x) => (x.nice ? 1 : 2);
  const tot = found.reduce((a, x) => a + w(x), 0);
  const got = found.filter((x) => x.in).reduce((a, x) => a + w(x), 0);
  const pct = tot ? Math.round((got / tot) * 100) : 0;
  const mustMiss = found.filter((x) => !x.in && !x.nice);
  const niceMiss = found.filter((x) => !x.in && x.nice);
  const hit = found.filter((x) => x.in);
  const verdict = !found.length ? 'No known skills found in this post'
    : pct >= 75 ? 'Strong match, apply'
    : pct >= 50 ? 'Good match, close the gaps first'
    : 'Weak match for now';

  const notes = []; // [ok:boolean, text]
  const yr = jd.match(/(\d{1,2})\s*(?:\+|plus)?\s*(?:(?:-|–|to)\s*(\d{1,2}))?\s*\+?\s*(?:years?|yrs?)/i);
  const fresher = /fresher|entry[\s-]?level|graduate trainee|0\s*(?:-|–|to)\s*1\s*(?:years?|yrs?)|no experience/i.test(jd);
  if (fresher) notes.push([true, 'The post is open to freshers.']);
  else if (yr && +yr[1] >= 2) notes.push([false, `It asks for ${yr[1]}${yr[2] ? ' to ' + yr[2] : '+'} years of experience. Apply if your internships come close, and say so in your summary.`]);

  // Marks and CGPA cut-offs
  const pc = jd.match(/(?:minimum|min\.?|at least|above|of)\s*(\d{2})\s*%|(\d{2})\s*%\s*(?:and above|or above|throughout|aggregate|minimum|in all)/i);
  const cg = jd.match(/(?:cgpa|gpa)\s*(?:of\s*)?(?:>=|≥|above|minimum|min\.?|of at least|at least)?\s*(\d(?:\.\d{1,2})?)|(\d(?:\.\d{1,2})?)\s*(?:cgpa|gpa)\s*(?:and above|or above|minimum)/i);
  const myPc = S.edu.map((e) => (e.score || '').match(/(\d{2}(?:\.\d+)?)\s*%/)).filter(Boolean).map((x) => +x[1]);
  const myCg = S.edu.map((e) => (e.score || '').match(/(\d(?:\.\d{1,2})?)\s*(?:cgpa|gpa|\/\s*10)|(?:cgpa|gpa)\s*[:-]?\s*(\d(?:\.\d{1,2})?)/i)).filter(Boolean).map((x) => +(x[1] || x[2]));
  if (pc) {
    const need = +(pc[1] || pc[2]);
    if (myPc.length) { const low = Math.min(...myPc); notes.push([low >= need, `It asks for ${need}% or above. Your lowest mark on the resume is ${low}%.`]); }
    else notes.push([false, `It asks for ${need}% or above. Add your marks under Education.`]);
  }
  if (cg) {
    const need = +(cg[1] || cg[2]);
    if (need <= 10) {
      if (myCg.length) { const mine = Math.min(...myCg); notes.push([mine >= need, `It asks for a CGPA of ${need} or above. Yours is ${mine}.`]); }
      else notes.push([false, `It asks for a CGPA of ${need} or above. Add your CGPA under Education.`]);
    }
  }

  // Batch / year of passing
  const by = [...new Set(jl.filter((l) => /batch|pass(?:ed)?[\s-]*outs?|passing out|year of passing|\byop\b/i.test(l)).flatMap((l) => l.match(/20\d{2}/g) || []))];
  if (by.length) {
    const deg = S.edu.find((e) => /b\.?\s?tech|b\.?\s?e\b|bachelor|b\.?\s?sc|bca|b\.?\s?com|mba|mca|m\.?\s?tech|degree|diploma/i.test(e.deg)) || S.edu[0] || {};
    const ys = (deg.yr || '').match(/20\d{2}/g);
    const mine = ys ? ys.at(-1) : '';
    notes.push([!!mine && by.includes(mine), `It's for the ${by.join(', ')} batch.${mine ? ` You graduate in ${mine}.` : ' Add your graduation year.'}`]);
  }

  // Location
  const cities = CITIES.filter((c) => new RegExp('\\b' + c + '\\b', 'i').test(jd));
  if (cities.length) {
    const mine = S.p.city.trim();
    const same = !!mine && cities.some((c) => c.toLowerCase() === mine.toLowerCase() || /remote/i.test(c));
    notes.push([same, `Location in the post: ${cities.join(', ')}.${same ? '' : mine ? ' Your resume says ' + mine + '.' : ' Add your city to the resume.'}`]);
  }

  const dg = jd.match(/\b(b\.?\s?e|b\.?\s?tech|b\.?\s?sc|b\.?\s?com|bca|mca|mba|m\.?\s?tech|any graduate|bachelor'?s?)\b/gi);
  if (dg) notes.push([true, `Degrees it mentions: ${[...new Set(dg.map((x) => x.toUpperCase().replace(/\s/g, '')))].join(', ')}.`]);

  // Job title
  const tm = jd.match(/(?:job title|position|role|designation)\s*[:-]\s*([^\n]{3,60})/i);
  let title = tm ? tm[1] : jl.map((l) => l.trim()).find(Boolean) || '';
  title = title.replace(/\s*[([].*$/, '').replace(/\s+[-–|]\s+.*$/, '').trim();
  if (title.split(/\s+/).length > 7 || /[.!?]$/.test(title)) title = '';

  // Words the post repeats that the resume never uses
  const cnt = {};
  for (const t of jd.toLowerCase().match(/[a-z][a-z+#.]{3,}/g) || []) {
    const k = t.replace(/\.$/, '');
    if (STOP.has(k) || KNOWN.has(k)) continue;
    cnt[k] = (cnt[k] || 0) + 1;
  }
  const repeated = Object.entries(cnt)
    .filter(([k, c]) => c >= 2 && !new RegExp('\\b' + reEsc(k) + '\\b', 'i').test(R))
    .sort((a, b) => b[1] - a[1]).slice(0, 6);

  return { empty: false, pct, verdict, found, mustMiss, niceMiss, hit, notes, title, repeated };
}
