import { describe, it, expect } from 'vitest';
import { SAMPLE, BLANK } from '../src/state.js';
import { clone } from '../src/utils.js';
import { stepFrom, doneSteps } from '../src/wizard.js';
import { suggest, addSkill } from '../src/suggest.js';

describe('builder steps', () => {
  it('sends saved places from the older builder to the matching step', () => {
    expect(stepFrom('template')).toBe('download');
    expect(stepFrom('experience')).toBe('projects');
    expect(stepFrom('skills')).toBe('skills');
    expect(stepFrom('nope')).toBe(null);
  });
  it('marks only the steps that have something in them', () => {
    expect(Object.values(doneSteps(clone(BLANK))).some(Boolean)).toBe(false);
    expect(Object.values(doneSteps(clone(SAMPLE))).every(Boolean)).toBe(true);
  });
  it('suggests skills for the role and leaves out ones already added', () => {
    const S = clone(BLANK);
    S.p.role = 'Data Analyst'; S.skills = 'excel';
    expect(suggest(S)).toContain('SQL');
    expect(suggest(S)).not.toContain('Excel');
  });
  it('adds a tapped skill without breaking grouped lines', () => {
    expect(addSkill('', 'SQL')).toBe('SQL');
    expect(addSkill('Excel, ', 'SQL')).toBe('Excel, SQL');
    expect(addSkill('Tools: Excel', 'SQL')).toBe('Tools: Excel\nSQL');
  });
});
