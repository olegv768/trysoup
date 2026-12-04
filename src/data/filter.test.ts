import { describe, expect, it } from 'vitest';
import { filterProjects, fold, NO_FILTER } from './filter';
import { normalizeSite } from './normalize';

const site = normalizeSite(
  {
    company: { name: 'X' },
    projects: [
      { id: 'a', name: 'Café Tool', status: 'released', category: 'Desktop app', tags: ['Local AI'] },
      { id: 'b', name: 'Wall', status: 'beta', summary: 'Protects agents', category: 'Security' },
      { id: 'c', name: 'Zero', status: 'in_development', audience: 'Anyone with files' },
      { id: 'd', name: 'Odd', status: 'sunset_2027' },
    ],
  },
  'http://127.0.0.1/site.json',
);
const ids = (filter: Partial<typeof NO_FILTER>) =>
  filterProjects(site.projects, { ...NO_FILTER, ...filter }).map((p) => p.id);

describe('filterProjects', () => {
  it('shows everything without a filter', () => {
    expect(ids({})).toHaveLength(4);
  });

  it('searches names, text, tags and audience, ignoring case and accents', () => {
    expect(ids({ query: 'cafe' })).toEqual(['a']);
    expect(ids({ query: 'local ai' })).toEqual(['a']);
    expect(ids({ query: 'PROTECTS' })).toEqual(['b']);
    expect(ids({ query: 'files anyone' })).toEqual(['c']);
    expect(ids({ query: 'nothing like this' })).toEqual([]);
  });

  it('filters by status group and category', () => {
    expect(ids({ tone: 'ready' })).toEqual(['a']);
    expect(ids({ tone: 'other' })).toEqual(['d']);
    expect(ids({ category: 'Security' })).toEqual(['b']);
    expect(ids({ tone: 'beta', category: 'Desktop app' })).toEqual([]);
  });

  it('filters by a tag, ignoring case', () => {
    expect(ids({ tag: 'local ai' })).toEqual(['a']);
    expect(ids({ tag: 'missing' })).toEqual([]);
  });

  it('finds a project by its status words', () => {
    expect(ids({ query: 'ready to use' })).toEqual(['a']);
    expect(ids({ query: 'sunset' })).toEqual(['d']);
  });
});

describe('fold', () => {
  it('drops accents and case', () => {
    expect(fold('Ёлка Café')).toBe('елка cafe');
  });
});
