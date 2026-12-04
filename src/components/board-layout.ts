import type { Project } from '../data/types';
import { statusInfo, type StatusTone } from '../data/status';
import { partKind, planBoard, type PartKind } from '../data/board';
import { at, CHIP_SIDE, CPU_SIDE, line, SLOT_W, STICK_H } from './BoardParts';

/*
 * Where everything on the hero's motherboard goes, worked out from the data (which part each
 * project is: data/board.ts), and how the scroll scene plays: when each part goes in, which one is
 * named, where the callouts' leaders run. Pure functions; ProjectPlatform draws the result.
 */

const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** Distance between the centres of two parts, in grid units. */
const PITCH = 2.7;
/** The first memory slot's distance from the board's input edge, and between two slots. */
const SLOT_X = 0.45;
const SLOT_STEP = 0.62;
/** How high a part floats above its place before it is seated, in pixels. */
export const LIFT: Record<PartKind, number> = { ram: 150, cpu: 120, chip: 88, draft: 88 };
/** Height of each part's top face once seated, where its callout points. */
const TOP: Record<PartKind, number> = { ram: STICK_H + 0.14, cpu: 0.31, chip: 0.19, draft: 0.19 };
/** Longest name and status line a callout shows before it is shortened (the status is set smaller);
    the full text is in the catalogue below. */
const LABEL_CHARS = 24;
export const STATUS_CHARS = 32;
/** Longest line under the board about the project going in. */
const CAPTION_CHARS = 150;
/** Room for a callout beside the board, and the least distance between two of them, in pixels. */
const LABEL_WIDTH = 260;
const LABEL_GAP = 46;
/** Share of the scroll scene in which the parts go in, and the point where the board powers on. */
const INSERT_FROM = 0.03;
const INSERT_SPAN = 0.88;
export const POWER_AT = 0.93;

export interface Placed {
  project: Project;
  tone: StatusTone;
  kind: PartKind;
  /** Place in the order the parts go in: front to back, the memory last. */
  k: number;
  /** Where its piece stands (x, y) and the centre of its place (cx, cy). */
  x: number;
  y: number;
  cx: number;
  cy: number;
  /** For memory: the far and near ends of the stick. */
  y0: number;
  y1: number;
  /** When it goes in: from scene progress `a`, over `d`. */
  a: number;
  d: number;
}

export interface Trace {
  key: string;
  tone: StatusTone;
  lines: string[];
  /** The middle line carries pulses while the board runs, when the part it feeds works today. */
  pulse: boolean;
}

/** A path between two places on the board the way a board routes it: straight, then at 45°. */
export function route(ax: number, ay: number, bx: number, by: number): [number, number][] {
  const dx = bx - ax;
  const dy = by - ay;
  if (Math.abs(dx) >= Math.abs(dy)) {
    return [
      [ax, ay],
      [bx - Math.sign(dx) * Math.abs(dy), ay],
      [bx, by],
    ];
  }
  return [
    [ax, ay],
    [ax, by - Math.sign(dy) * Math.abs(dx)],
    [bx, by],
  ];
}

/** A bus of parallel lines along a route, `gap` apart. */
function bus(points: [number, number][], count: number, gap: number): string[] {
  const alongX = points[0]![0] !== points[1]![0];
  return Array.from({ length: count }, (_, n) => {
    const off = (n - (count - 1) / 2) * gap;
    return line(points.map(([x, y]) => (alongX ? [x, y + off, 0] : [x + off, y, 0])));
  });
}

/** The caption's line about a project, kept to a couple of lines (cut at a word when there is
    one late enough); its card has the whole text. */
export function clip(text: string | undefined): string | undefined {
  const chars = text ? [...text] : [];
  if (!text || chars.length <= CAPTION_CHARS) return text;
  const cut = chars.slice(0, CAPTION_CHARS).join('');
  const space = cut.lastIndexOf(' ');
  return `${cut.slice(0, space > CAPTION_CHARS * 0.66 ? space : cut.length).trimEnd()}…`;
}

/** A callout's line, shortened with an ellipsis past `limit` characters. */
export function shorten(text: string, limit = LABEL_CHARS): string {
  const chars = [...text];
  return chars.length > limit ? `${chars.slice(0, limit - 1).join('')}…` : text;
}

/** Everything the board needs, from the data: what goes where, the traces and the callouts. */
export function layOut(projects: Project[]) {
  const plan = planBoard(projects);
  if (plan.parts.length === 0) return null;
  const sticks = plan.ram.length;
  const n = plan.parts.length;
  // Beside memory the chips stand in a squarer block, so the slots run the length of a real edge.
  const cols = Math.min(3, sticks ? Math.ceil(Math.sqrt(n)) : n);
  const rows = Math.ceil(n / cols);
  const deckD = rows * PITCH + 0.2;
  const startX = sticks ? SLOT_X + sticks * SLOT_STEP + 0.75 : 0.6;
  const deckW = startX - 0.6 + cols * PITCH + 0.2;

  // Where each part stands: the memory in its slots along the input edge, the rest in a grid.
  const spots: Omit<Placed, 'k' | 'a' | 'd'>[] = [
    ...plan.ram.map((project, i) => ({
      project,
      tone: statusInfo(project.status).tone,
      kind: 'ram' as const,
      x: SLOT_X + i * SLOT_STEP,
      y: 0.45,
      cx: SLOT_X + i * SLOT_STEP + SLOT_W / 2,
      cy: deckD / 2,
      y0: 0.45,
      y1: deckD - 0.45,
    })),
    ...plan.parts.map((project, j) => {
      const kind = partKind(project, plan);
      const side = kind === 'cpu' ? CPU_SIDE : CHIP_SIDE;
      const cx = startX + (j % cols) * PITCH + 0.8;
      const cy = 0.6 + Math.floor(j / cols) * PITCH + 0.8;
      return {
        project,
        tone: statusInfo(project.status).tone,
        kind,
        x: cx - side / 2,
        y: cy - side / 2,
        cx,
        cy,
        y0: 0,
        y1: 0,
      };
    }),
  ];

  // The order they go in: front to back, the memory last. On screen a part waiting above its place
  // hangs over the places behind it (and a stick stands behind the chips beside it), so a part that
  // waits is never drawn over one already in. One after another, each with a share of the scroll of
  // its own, so each project's caption stays up for all of it.
  const depth = (p: (typeof spots)[number]) => p.cx + p.cy;
  const order = [...spots].sort((p, q) => Number(p.kind === 'ram') - Number(q.kind === 'ram') || depth(q) - depth(p));
  const d = INSERT_SPAN / spots.length;
  const placed: Placed[] = spots.map((spot) => {
    const k = order.indexOf(spot);
    return { ...spot, k, a: INSERT_FROM + k * d, d };
  });
  const cpu = placed.find((p) => p.kind === 'cpu')!;
  const byId = new Map(placed.map((p) => [p.project.id, p]));
  const works = (tone: StatusTone) => tone === 'ready' || tone === 'beta';

  // Every chip is wired to its parent when that is on the board, else to the processor; every
  // memory stick to the processor by a wider bus.
  const traces: Trace[] = placed.flatMap((p): Trace[] => {
    if (p.kind === 'cpu') return [];
    if (p.kind === 'ram') {
      const from = p.cx + SLOT_W / 2;
      const lines = bus(
        [
          [from, cpu.cy],
          [cpu.cx, cpu.cy],
        ],
        3,
        0.15,
      );
      return [{ key: p.project.id, tone: p.tone, pulse: works(p.tone), lines }];
    }
    const parent = p.project.parent ? byId.get(p.project.parent) : undefined;
    const source = parent && parent.kind !== 'ram' && parent !== p ? parent : cpu;
    const lines = bus(route(source.cx, source.cy, p.cx, p.cy), 2, 0.17);
    return [{ key: p.project.id, tone: p.tone, pulse: works(p.tone), lines }];
  });

  // The board's outline on screen.
  const corners = [at([0, deckD, -0.2]), at([deckW, 0, -0.2]), at([0, 0, 0]), at([deckW, deckD, -0.2])];
  const left = Math.min(...corners.map(([x]) => x));
  const right = Math.max(...corners.map(([x]) => x));

  // Callouts stand in two columns beside the board, like the legend of a technical drawing:
  // each part's label goes to its own side, top to bottom, never closer than one label apart.
  const middle = (left + right) / 2;
  // A callout points at the back corner of a part's top, clear of the mark printed in its middle.
  const anchors = placed.map((p) => {
    const off = p.kind === 'ram' ? 0 : p.kind === 'cpu' ? 0.5 : 0.38;
    return { p, point: at([p.cx + off, p.cy - off, TOP[p.kind]]) };
  });
  const callouts = (['left', 'right'] as const).flatMap((side) => {
    const own = anchors
      .filter(({ point }) => (side === 'left') === point[0] < middle - 1)
      .sort((a, b) => a.point[1] - b.point[1]);
    let previous = -Infinity;
    return own.map(({ p, point }) => {
      previous = Math.max(point[1] - 8, previous + LABEL_GAP);
      return { p, point, side, y: previous, x: side === 'left' ? left - 28 : right + 28 };
    });
  });

  // The picture's frame: the board, the parts as high as they float, and the callouts beside it.
  // Where the callouts are hidden (a phone, a tablet) the board alone fills it; where nothing
  // moves the parts stand in their places.
  const frame = ({ labels, floating }: { labels: boolean; floating: boolean }) => {
    const ys = [
      ...corners.map(([, y]) => y),
      ...anchors.map(({ p, point }) => point[1] - (floating ? LIFT[p.kind] : 0) - 30),
      ...(labels ? callouts.map(({ y }) => y) : []),
    ];
    const top = Math.min(...ys) - (labels ? 30 : 20);
    const bottom = Math.max(...ys) + (labels ? 40 : 30);
    const side = labels ? LABEL_WIDTH : 24;
    return { x: left - side, y: top, w: right - left + 2 * side, h: bottom - top };
  };
  return { placed, traces, callouts, deckW, deckD, frame, more: plan.more };
}

/** How far a part still floats above its place at scene progress `s`: 1 up high, 0 seated
    (the same easing as platform.css). */
export function rise(s: number, p: Placed): number {
  const t = clamp((s - p.a) / p.d);
  return (1 - t) * (1 - t);
}

export type Board = NonNullable<ReturnType<typeof layOut>>;
export type Callout = Board['callouts'][number];

/** A callout's leader: from the part, wherever it floats, to the elbow and along under the name. */
export function leader({ point, side, x, y }: Callout, dy: number): string {
  const elbow = x + (side === 'left' ? 16 : -16);
  return `M${point[0].toFixed(1)} ${(point[1] + dy).toFixed(1)}L${elbow.toFixed(1)} ${y.toFixed(1)}H${x.toFixed(1)}`;
}

/** Which part is going in at scene progress `s`, or -1 before the first and after the last. */
export function goingIn(s: number, placed: Placed[]): number {
  return placed.find((p) => p.a <= s && s < p.a + p.d)?.k ?? -1;
}

/**
 * How far the scene has played, 0 to 1. Where the board is pinned (platform.css) that is how far
 * the page has scrolled past the pin; elsewhere, how far the board has crossed the screen.
 */
export function sceneProgress(scene: HTMLElement, stage: HTMLElement): number {
  const box = scene.getBoundingClientRect();
  const travel = scene.offsetHeight - stage.offsetHeight;
  if (travel > 1) return clamp(((parseFloat(getComputedStyle(stage).top) || 0) - box.top) / travel);
  const view = window.innerHeight;
  return clamp((view * 0.45 - box.top) / (view * 0.5 + box.height * 0.3));
}
