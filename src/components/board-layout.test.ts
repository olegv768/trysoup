import { describe, expect, it } from 'vitest';
import { normalizeSite } from '../data/normalize';
import { partKind, planBoard } from '../data/board';
import { clip, goingIn, layOut, POWER_AT, rise, route, shorten } from './board-layout';

function projects(list: Record<string, unknown>[]) {
  return normalizeSite({ company: { name: 'Co' }, projects: list }, 'http://127.0.0.1/').projects;
}

const soup = projects([
  { id: 'cli', name: 'CLI', status: 'released', featured: true, category: 'Developer tool' },
  { id: 'layers', name: 'Layers', status: 'beta', parent: 'cli' },
  { id: 'zero', name: 'Zero', status: 'in_development' },
  { id: 'wall', name: 'Wall', status: 'beta', category: 'Security' },
]);

describe('layOut', () => {
  const board = layOut(soup)!;

  it('draws memory, the processor, then the chips', () => {
    expect(board.placed.map((p) => [p.project.id, p.kind])).toEqual([
      ['wall', 'ram'],
      ['cli', 'cpu'],
      ['layers', 'chip'],
      ['zero', 'draft'],
    ]);
  });

  it('seats the parts front to back and the memory last, so none waits over one already in', () => {
    const order = [...board.placed].sort((a, b) => a.k - b.k).map((p) => p.project.id);
    expect(order).toEqual(['layers', 'zero', 'cli', 'wall']);
  });

  it('draws each project as the part the catalogue shows for it', () => {
    const plan = planBoard(soup);
    for (const p of board.placed) expect(p.kind).toBe(partKind(p.project, plan));
  });

  it('gives each part a share of the scroll of its own, all before the board powers on', () => {
    const windows = [...board.placed].sort((a, b) => a.k - b.k);
    windows.forEach((p, i) => {
      const next = windows[i + 1];
      if (next) expect(p.a + p.d).toBeLessThanOrEqual(next.a + 1e-9);
    });
    const last = windows.at(-1)!;
    expect(last.a + last.d).toBeLessThanOrEqual(POWER_AT);
  });

  it('names one part at a time while they go in, and none before or after', () => {
    expect(goingIn(0, board.placed)).toBe(-1);
    for (const p of board.placed) expect(goingIn(p.a + p.d / 2, board.placed)).toBe(p.k);
    expect(goingIn(POWER_AT, board.placed)).toBe(-1);
  });

  it('has a callout for every part and counts the projects not drawn', () => {
    expect(board.callouts).toHaveLength(board.placed.length);
    expect(board.more).toBe(0);
    const many = layOut(
      projects(Array.from({ length: 12 }, (_, n) => ({ id: `p${n}`, name: `P${n}`, status: 'beta' }))),
    )!;
    expect(many.placed.length + many.more).toBe(12);
  });

  it('has nothing to draw without projects', () => {
    expect(layOut([])).toBeNull();
  });
});

describe('rise', () => {
  const board = layOut(soup)!;

  it('brings a part all the way down by the end of its share', () => {
    const chip = board.placed.find((p) => p.kind === 'chip')!;
    expect(rise(0, chip)).toBe(1);
    expect(rise(chip.a + chip.d, chip)).toBeCloseTo(0);
  });

  it('seats a chip still being built like any other', () => {
    const draft = board.placed.find((p) => p.kind === 'draft')!;
    expect(rise(1, draft)).toBeCloseTo(0);
  });
});

describe('route', () => {
  it('runs straight, then at 45 degrees', () => {
    const [, bend, end] = route(0, 0, 5, 2);
    expect(bend).toEqual([3, 0]);
    expect(Math.abs(end![0] - bend![0])).toBe(Math.abs(end![1] - bend![1]));
  });
});

describe('callout text', () => {
  it('shortens a long name with an ellipsis and keeps a short one', () => {
    expect(shorten('Short')).toBe('Short');
    expect([...shorten('x'.repeat(60))]).toHaveLength(24);
  });

  it('cuts a long caption at a word and keeps a short one whole', () => {
    expect(clip('One line.')).toBe('One line.');
    const long = clip(`${'word '.repeat(60)}end`)!;
    expect(long.endsWith('…')).toBe(true);
    expect(long).not.toMatch(/ …$/);
    expect([...long].length).toBeLessThanOrEqual(151);
  });
});
