import { describe, expect, it } from 'vitest';
import { normalizeSite } from './normalize';
import { MAX_PARTS, MAX_RAM, partKind, planBoard } from './board';

function projects(list: Record<string, unknown>[]) {
  return normalizeSite({ company: { name: 'Co' }, projects: list }, 'http://127.0.0.1/').projects;
}

const ids = (list: { id: string }[]) => list.map((p) => p.id);

describe('planBoard', () => {
  it('seats the featured project that works today as the processor', () => {
    const plan = planBoard(
      projects([
        { id: 'a', name: 'A', status: 'beta', featured: true },
        { id: 'b', name: 'B', status: 'released' },
        { id: 'c', name: 'C', status: 'released', featured: true },
      ]),
    );
    expect(plan.cpu?.id).toBe('c');
    expect(ids(plan.parts)[0]).toBe('c');
  });

  it('without a featured working project takes the most usable one', () => {
    const plan = planBoard(
      projects([
        { id: 'a', name: 'A', status: 'in_development', featured: true },
        { id: 'b', name: 'B', status: 'beta' },
      ]),
    );
    expect(plan.cpu?.id).toBe('b');
  });

  it('stands security projects as memory, by kind in any case, never by name', () => {
    const plan = planBoard(
      projects([
        { id: 'a', name: 'Wall', status: 'released' },
        { id: 'b', name: 'B', status: 'beta', category: ' SECURITY ' },
        { id: 'c', name: 'C', status: 'released', category: 'Security' },
        { id: 'd', name: 'D', status: 'archived', category: 'security' },
      ]),
    );
    expect(ids(plan.ram)).toEqual(['c', 'b']);
    expect(plan.ram).toHaveLength(MAX_RAM);
    expect(ids(plan.parts)).toEqual(['a']);
    expect(plan.more).toBe(1);
  });

  it('draws memory as chips when there is no other project to serve', () => {
    const plan = planBoard(projects([{ id: 'a', name: 'A', status: 'released', category: 'Security' }]));
    expect(plan.ram).toEqual([]);
    expect(plan.cpu?.id).toBe('a');
  });

  it('keeps one of each status on a full board and counts the rest', () => {
    const list = Array.from({ length: 20 }, (_, n) => ({
      id: `p${n}`,
      name: `P${n}`,
      status: ['released', 'beta', 'in_development', 'archived', 'sunset'][n % 5],
    }));
    const plan = planBoard(projects(list));
    expect(plan.parts).toHaveLength(MAX_PARTS);
    expect(new Set(plan.parts.map((p) => p.status)).size).toBe(5);
    expect(plan.more).toBe(20 - MAX_PARTS);
  });

  it('has nothing to draw without projects', () => {
    expect(planBoard([])).toEqual({ cpu: undefined, parts: [], ram: [], more: 0 });
  });
});

describe('partKind', () => {
  it('names the part each project is drawn as', () => {
    const list = projects([
      { id: 'a', name: 'A', status: 'released', featured: true },
      { id: 'b', name: 'B', status: 'beta', category: 'Security' },
      { id: 'c', name: 'C', status: 'in_development' },
      { id: 'd', name: 'D', status: 'archived' },
    ]);
    const plan = planBoard(list);
    expect(list.map((p) => partKind(p, plan))).toEqual(['cpu', 'ram', 'socket', 'chip']);
  });
});
