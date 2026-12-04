import { describe, expect, it } from 'vitest';
import { initial } from './initial';

describe('initial', () => {
  it('takes the first letter in capitals', () => {
    expect(initial('Soup')).toBe('S');
    expect(initial('layer streaming')).toBe('L');
    expect(initial('éclair')).toBe('É');
  });

  it('skips spaces, quotes and symbols in front', () => {
    expect(initial('  «Acme» Labs')).toBe('A');
    expect(initial('👩‍💻 Lab')).toBe('L');
    expect(initial('#1 tool')).toBe('1');
  });

  it('keeps a letter with a combining mark whole', () => {
    expect(initial('école')).toBe('É');
  });

  it('works in any script', () => {
    expect(initial('東京ラボ')).toBe('東');
    expect(initial('שלום עולם')).toBe('ש');
    expect(initial('Ωmega')).toBe('Ω');
  });

  it('leaves a letter that would turn into two as written', () => {
    expect(initial('ßeta')).toBe('ß');
  });

  it('falls back to the first character when there is no letter', () => {
    expect(initial('👩‍💻')).toBe('👩‍💻');
    expect(initial('')).toBe('');
  });
});
