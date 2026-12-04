import { describe, expect, it } from 'vitest';
import { normalizeSite } from './normalize';
import { companyLine } from './project-text';

const company = (about: string) =>
  normalizeSite({ company: { name: 'Co', about }, projects: [] }, 'http://127.0.0.1/').company;

describe('companyLine', () => {
  it('takes the first sentence of the about text', () => {
    expect(companyLine(company('Co makes free tools. It is based in Astana.'), 'Tools')).toBe('Co makes free tools.');
  });

  it('leaves it out when it repeats the headline, is missing or runs too long', () => {
    expect(companyLine(company('Tools.'), 'Tools.')).toBeUndefined();
    expect(companyLine(company(''), 'Tools')).toBeUndefined();
    expect(companyLine(company(`${'word '.repeat(60)}end.`), 'Tools')).toBeUndefined();
  });
});
