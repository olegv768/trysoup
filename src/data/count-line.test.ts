import { describe, expect, it } from 'vitest';
import { countLine } from './count-line';
import { normalizeSite } from './normalize';

const projects = (...statuses: string[]) =>
  normalizeSite(
    { company: { name: 'X' }, projects: statuses.map((status, i) => ({ id: `p${i}`, name: `P${i}`, status })) },
    'http://127.0.0.1/site.json',
  ).projects;

describe('countLine', () => {
  it('counts every status in the words of the sections', () => {
    expect(countLine(projects('released', 'beta', 'beta', 'in_development'))).toBe(
      'has 4 projects: 1 ready to use today, 2 to try in beta and 1 still being built.',
    );
    expect(countLine(projects('released', 'beta', 'archived', 'sunset'))).toBe(
      'has 4 projects: 1 ready to use today, 1 to try in beta, 1 with another status and 1 no longer developed.',
    );
  });

  it('says so when there is no project at all', () => {
    expect(countLine(projects())).toBe('has no projects listed yet.');
  });

  it('reads well when every project shares one status', () => {
    expect(countLine(projects('released'))).toBe('has 1 project, ready to use today.');
    expect(countLine(projects('beta', 'beta'))).toBe('has 2 projects, all to try in beta.');
  });
});
