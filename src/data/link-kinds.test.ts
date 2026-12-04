import { describe, expect, it } from 'vitest';
import { linkKindLabel } from './link-kinds';

describe('linkKindLabel', () => {
  it('names the kinds of the format and nothing else', () => {
    expect(linkKindLabel('github')).toBe('Source code');
    expect(linkKindLabel('newsletter')).toBeUndefined();
    expect(linkKindLabel('constructor')).toBeUndefined();
  });
});
