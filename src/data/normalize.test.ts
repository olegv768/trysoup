import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { normalizeSite, paragraphs, text } from './normalize';

const BASE = 'http://127.0.0.1:8000/site.json';
const fixture = (name: string): unknown => JSON.parse(readFileSync(`fixtures/${name}`, 'utf8'));

describe('text', () => {
  it('treats missing, null, empty and blank the same', () => {
    for (const value of [undefined, null, '', '   ', [], {}]) expect(text(value)).toBeUndefined();
  });

  it('turns numbers into text', () => {
    expect(text(23)).toBe('23');
    expect(text(Number.NaN)).toBeUndefined();
  });
});

describe('paragraphs', () => {
  it('splits on empty lines only', () => {
    expect(paragraphs('One\nstill one\n\nTwo\r\n\r\nThree')).toEqual(['One\nstill one', 'Two', 'Three']);
  });
});

describe('normalizeSite', () => {
  it('requires a company name', () => {
    expect(() => normalizeSite({ company: {} }, BASE)).toThrow();
    expect(() => normalizeSite(null, BASE)).toThrow();
  });

  it('skips projects without id or name and keeps the first of duplicate ids', () => {
    const site = normalizeSite(
      {
        company: { name: 'X' },
        projects: [
          { id: 'a', name: 'First', status: 'beta' },
          { id: 'a', name: 'Second', status: 'beta' },
          { id: 'b', status: 'beta' },
          { name: 'No id', status: 'beta' },
          'not an object',
        ],
      },
      BASE,
    );
    expect(site.projects.map((p) => p.name)).toEqual(['First']);
  });

  it('survives fields of the wrong type', () => {
    const site = normalizeSite(
      {
        company: { name: 'X', links: 'oops', contact: 5 },
        projects: [{ id: 'a', name: 'A', status: 7, tags: 'one', features: [null, {}], highlights: [{ value: 3 }] }],
      },
      BASE,
    );
    const [project] = site.projects;
    expect(site.company.links).toEqual([]);
    expect(project?.status).toBe('7');
    expect(project?.tags).toEqual([]);
    expect(project?.features).toEqual([]);
    expect(project?.highlights).toEqual([{ value: '3', label: undefined }]);
  });

  it('keeps text given as a list and statuses named like Object members', () => {
    const site = normalizeSite(
      {
        company: { name: 'X', about: ['One', 'Two\n\nThree'], contact: { email: 'a@b.c' } },
        projects: [
          { id: 'a', name: 'A', status: 'constructor', description: ['First', null, 'Second'] },
          { id: 'b', name: 'B', status: 'released' },
        ],
      },
      BASE,
    );
    expect(site.company.about).toEqual(['One', 'Two', 'Three']);
    expect(site.company.email).toEqual({ address: 'a@b.c', href: 'mailto:a@b.c' });
    expect(site.projects.map((p) => p.id)).toEqual(['b', 'a']);
    expect(site.projects[1]?.description).toEqual(['First', 'Second']);
  });

  it('handles the real data', () => {
    const site = normalizeSite(fixture('site.json'), BASE);
    expect(site.company.name).toBe('Soup');
    expect(site.company.about).toHaveLength(2);
    expect(site.projects).toHaveLength(4);
    expect(site.projects[0]?.status).toBe('released');
    const wall = site.projects.find((p) => p.id === 'soup-wall');
    expect(wall?.image).toEqual({ url: 'http://127.0.0.1:8000/images/soup-wall-mark.svg', local: true });
  });

  it('handles the stress data', () => {
    const site = normalizeSite(fixture('site.stress.json'), BASE);
    const byId = new Map(site.projects.map((p) => [p.id, p]));

    const nulls = byId.get('acme-nulls');
    expect(nulls).toMatchObject({ tags: [], links: [], highlights: [], features: [], featured: false });
    expect(nulls?.summary).toBeUndefined();

    const html = byId.get('acme-html');
    expect(html?.name).toBe('<b>Not bold</b> & <i>not italic</i>');
    expect(html?.links).toEqual([{ kind: 'site', label: 'javascript link', href: undefined }]);

    expect(byId.get('acme-bare')?.summary).toBeUndefined();
    expect(byId.get('acme-status')?.status).toBe('sunset_2027');
    expect(byId.get('acme-orphan')?.parent).toBe('no-such-project');
    expect(site.projects.at(-1)?.status).toBe('archived');
  });

  it('drops a parent that is the project itself', () => {
    const site = normalizeSite(
      {
        company: { name: 'A' },
        projects: [
          { id: 'self', name: 'Self', status: 'beta', parent: 'self' },
          { id: 'padded', name: 'Padded', status: 'beta', parent: ' padded ' },
          { id: 'child', name: 'Child', status: 'beta', parent: 'self' },
        ],
      },
      BASE,
    );
    const byId = new Map(site.projects.map((project) => [project.id, project]));
    expect(byId.get('self')?.parent).toBeUndefined();
    expect(byId.get('padded')?.parent).toBeUndefined();
    expect(byId.get('child')?.parent).toBe('self');
  });

  it('never leaves null or undefined as text', () => {
    const json = JSON.stringify(normalizeSite(fixture('site.stress.json'), BASE));
    expect(json).not.toMatch(/"(null|undefined)"/);
  });
});
