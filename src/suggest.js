// Skill suggestions on the Skills step, picked from the role the person typed.
import { skillList } from './resume.js';

const SETS = [
  [/data|analyst|analytics|\bbi\b|machine|\bai\b|\bml\b/i, ['Excel', 'SQL', 'Python', 'Power BI', 'Tableau', 'Pandas', 'NumPy', 'Statistics', 'Data cleaning', 'Google Sheets']],
  [/hr\b|human|recruit|talent/i, ['Recruitment', 'Screening', 'Onboarding', 'Payroll', 'MS Excel', 'MS Word', 'LinkedIn', 'Naukri', 'Interview scheduling', 'Google Sheets']],
  [/account|financ|bank|audit|tax|commerce/i, ['Tally', 'MS Excel', 'GST', 'Accounting', 'Bookkeeping', 'Taxation', 'Bank reconciliation', 'Payroll', 'Google Sheets']],
  [/market|sales|seo|content|social/i, ['SEO', 'Canva', 'Google Analytics', 'Content writing', 'Social media', 'Email marketing', 'MS Excel', 'CRM', 'Market research']],
  [/design|\bui\b|\bux\b|graphic/i, ['Figma', 'Photoshop', 'Illustrator', 'Canva', 'Wireframing', 'Prototyping', 'Typography', 'HTML', 'CSS']],
  [/mechanical|civil|cad|electrical|production|site engineer/i, ['AutoCAD', 'SolidWorks', 'CATIA', 'ANSYS', 'MATLAB', 'MS Excel', 'Quality control', 'Project planning']],
  [/software|develop|program|web|full.?stack|front|back|java|python|test|cloud|devops|engineer/i, ['Java', 'Python', 'JavaScript', 'HTML', 'CSS', 'React', 'Node.js', 'SQL', 'Git', 'MongoDB', 'C++']],
];
const ANY = ['MS Excel', 'MS Word', 'PowerPoint', 'Google Sheets', 'Canva', 'Typing', 'Data entry', 'Email writing', 'Customer support', 'SQL', 'Python'];

/** Up to ten skills for the role that aren't on the resume yet. */
export function suggest(S) {
  const set = SETS.find(([re]) => re.test(S.p.role))?.[1] || ANY;
  const have = new Set(skillList(S).map((s) => s.toLowerCase()));
  return set.filter((s) => !have.has(s.toLowerCase())).slice(0, 10);
}

/** Add a skill to the skills text: on the first line with no "Group:" label, or on a new line. */
export function addSkill(text, skill) {
  const L = String(text || '').split('\n').filter((l) => l.trim());
  const i = L.findIndex((l) => !/^[^:]{2,30}:\s*.+$/.test(l));
  if (i < 0) L.push(skill);
  else L[i] = L[i].replace(/[\s,;]+$/, '') + ', ' + skill;
  return L.join('\n');
}
