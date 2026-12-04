import type { Project } from './types';
import { GROUP_ORDER, statusInfo } from './status';

/**
 * The hero draws the projects as the parts of one motherboard. Which part a project becomes is
 * read from its data, never from its name, so any company's site.json builds a board:
 * - the processor: the project the company features, if it works today, else the most usable one;
 * - memory sticks: projects whose kind is security (in any case), standing in their slots;
 * - a see-through chip: a project still being built, in its place but not finished;
 * - a chip: any other project.
 */
export type PartKind = 'cpu' | 'ram' | 'chip' | 'draft';

/** At most this many parts stand on the board besides the memory; the rest are counted under it. */
export const MAX_PARTS = 6;
/** At most this many memory sticks. */
export const MAX_RAM = 2;

/** The kind of project that stands as memory, compared without regard to case. */
const RAM_KIND = 'security';

export interface BoardPlan {
  /** The processor, first of `parts`; absent only when there is no project at all. */
  cpu?: Project;
  /** Everything seated on the board but the memory: the processor first, then by status. */
  parts: Project[];
  ram: Project[];
  /** Projects not drawn on the board. */
  more: number;
}

const byRank = (a: Project, b: Project) => statusInfo(a.status).rank - statusInfo(b.status).rank;

// normalize.ts has already trimmed the kind.
const isRam = (p: Project) => p.category?.toLowerCase() === RAM_KIND;

/**
 * Which projects stand on the board: one of each status in turn (most usable first), so a long
 * list still shows every kind of status there is.
 */
function pickParts(projects: Project[], limit: number): Project[] {
  const groups = GROUP_ORDER.map((tone) => projects.filter((p) => statusInfo(p.status).tone === tone));
  const picked: Project[] = [];
  for (let round = 0; picked.length < Math.min(limit, projects.length); round++) {
    for (const group of groups) if (group[round] && picked.length < limit) picked.push(group[round]!);
  }
  return picked.sort(byRank);
}

/** The processor: a featured project that works today, else the most usable project. */
function pickCpu(projects: Project[]): Project | undefined {
  const sorted = [...projects].sort(byRank);
  return sorted.find((p) => p.featured && statusInfo(p.status).tone === 'ready') ?? sorted[0];
}

export function planBoard(projects: Project[]): BoardPlan {
  // Memory serves a processor: when every project is of that kind, they all stand as chips.
  const others = projects.filter((p) => !isRam(p));
  const memory = others.length > 0;
  const ram = memory ? projects.filter(isRam).sort(byRank).slice(0, MAX_RAM) : [];
  const pool = memory ? others : projects;
  const cpu = pickCpu(pool);
  const parts = cpu
    ? [
        cpu,
        ...pickParts(
          pool.filter((p) => p !== cpu),
          MAX_PARTS - 1,
        ),
      ]
    : [];
  return { cpu, parts, ram, more: projects.length - parts.length - ram.length };
}

/** The part a project is drawn as, on the board and beside its name in the catalogue. */
export function partKind(project: Project, plan: BoardPlan): PartKind {
  if (project === plan.cpu) return 'cpu';
  if (isRam(project) && plan.ram.length > 0) return 'ram';
  return statusInfo(project.status).tone === 'building' ? 'draft' : 'chip';
}
