import { describe, expect, it } from 'vitest';
import { parseHash, projectHref } from './router';

describe('parseHash', () => {
  it.each([
    ['', { name: 'home' }],
    ['#/', { name: 'home' }],
    ['#/projects/soup-cli', { name: 'project', id: 'soup-cli' }],
    ['#/projects/soup-cli/', { name: 'project', id: 'soup-cli' }],
    ['#/projects/', { name: 'home' }],
    ['#/projects/%E0%A4%A', { name: 'home' }],
    ['#/somewhere-else', { name: 'home' }],
  ])('%j', (hash, route) => {
    expect(parseHash(hash)).toEqual(route);
  });

  it('round-trips ids through projectHref', () => {
    expect(parseHash(projectHref('a b/c'))).toEqual({ name: 'project', id: 'a b/c' });
  });
});
