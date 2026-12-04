import { boxFaces, iso, square, type Point } from './iso';
import { SiteMarkShapes } from './SiteMark';

/**
 * The parts of the hero's motherboard, drawn in isometric SVG. Each comes in two pieces: what is
 * fixed to the board (a socket, solder pads, a slot) and what is seated in it (the processor,
 * a chip, a memory stick), so the seated piece can float above its place before it goes in.
 * Colours are materials named by class (platform.css); status colour comes from data-tone.
 */

/** Pixels per grid unit. */
const UNIT = 34;
/** Sides of the processor package and of a chip, in grid units. */
export const CPU_SIDE = 1.9;
export const CHIP_SIDE = 1.25;
/** A memory stick: thickness, height above its slot, and the slot's width and height. */
const STICK_T = 0.1;
export const STICK_H = 1.15;
export const SLOT_W = 0.32;
const SLOT_H = 0.18;

export const { at, poly, line, flat } = iso(UNIT);

/** A box in one material: its two visible sides and its top. */
export function Box({
  x,
  y,
  w,
  d,
  h,
  z = 0,
  m,
}: {
  x: number;
  y: number;
  w: number;
  d: number;
  h: number;
  z?: number;
  m: string;
}) {
  const face = boxFaces(x, y, w, d, h, z);
  return (
    <g class={`m-${m}`}>
      <polygon class="face-left" points={poly(face.left)} />
      <polygon class="face-right" points={poly(face.right)} />
      <polygon class="face-top" points={poly(face.top)} />
    </g>
  );
}

/** A letter printed flat on a face at `point`. */
function Mark({ point, letter, size }: { point: Point; letter: string; size: number }) {
  if (!letter) return null;
  return (
    <text class="mark" transform={flat(point)} font-size={size} text-anchor="middle" dominant-baseline="central">
      {letter}
    </text>
  );
}

/** A small round hole or dot on a face, as a polygon. */
function disc(cx: number, cy: number, r: number, z: number): Point[] {
  return Array.from({ length: 14 }, (_, n) => {
    const a = (n / 14) * Math.PI * 2;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, z] as Point;
  });
}

/* ---- The processor ---- */

/** The socket on the board: a raised frame round a field of pins, and its lever. */
export function CpuSocket({ x, y }: { x: number; y: number }) {
  const s = CPU_SIDE;
  const o = 0.2;
  const outer = square(x - o, y - o, s + 2 * o, s + 2 * o, 0.06);
  const inner = square(x - 0.02, y - 0.02, s + 0.04, s + 0.04, 0.06);
  const face = boxFaces(x - o, y - o, s + 2 * o, s + 2 * o, 0.06);
  return (
    <g class="socket">
      <polygon class="pins" points={poly(square(x, y, s, s))} />
      <g class="m-frame">
        <polygon class="face-left" points={poly(face.left)} />
        <polygon class="face-right" points={poly(face.right)} />
        <path class="face-top" fill-rule="evenodd" d={`M${poly(outer)}ZM${poly(inner)}Z`} />
      </g>
      <path
        class="lever"
        d={line([
          [x - o - 0.12, y + s + o + 0.14, 0.1],
          [x + s + o, y + s + o + 0.14, 0.1],
          [x + s + o + 0.12, y + s + o - 0.2, 0.1],
        ])}
      />
    </g>
  );
}

/** The processor itself: a package with a metal lid carrying the site's mark, as in the header. */
export function Cpu({ x, y }: { x: number; y: number }) {
  const s = CPU_SIDE;
  const inset = 0.26;
  const lid = square(x + inset, y + inset, s - 2 * inset, s - 2 * inset, 0.31);
  return (
    <>
      <Box x={x} y={y} w={s} d={s} h={0.07} z={0.04} m="substrate" />
      <polygon
        class="pin-one"
        points={poly([
          [x + 0.08, y + 0.08, 0.11],
          [x + 0.26, y + 0.08, 0.11],
          [x + 0.08, y + 0.26, 0.11],
        ])}
      />
      <Box x={x + inset} y={y + inset} w={s - 2 * inset} d={s - 2 * inset} h={0.2} z={0.11} m="lid" />
      <polygon class="sheen" points={poly(lid)} />
      <g class="cpu-logo" transform={`${flat([x + s / 2, y + s / 2, 0.31])} translate(-15 -15) scale(0.94)`}>
        <SiteMarkShapes flat />
      </g>
    </>
  );
}

/* ---- Chips ---- */

/** Solder pads on the board round a chip's place, and its outline in the board's white print. */
export function Pads({ x, y }: { x: number; y: number }) {
  const s = CHIP_SIDE;
  const count = 6;
  const pads: string[] = [];
  for (let n = 0; n < count; n++) {
    const along = 0.18 + (n * (s - 0.36)) / (count - 1);
    pads.push(
      line([
        [x + along, y - 0.16, 0],
        [x + along, y - 0.04, 0],
      ]),
      line([
        [x + along, y + s + 0.04, 0],
        [x + along, y + s + 0.16, 0],
      ]),
      line([
        [x - 0.16, y + along, 0],
        [x - 0.04, y + along, 0],
      ]),
      line([
        [x + s + 0.04, y + along, 0],
        [x + s + 0.16, y + along, 0],
      ]),
    );
  }
  return (
    <g class="footprint">
      <polygon class="silk" points={poly(square(x - 0.28, y - 0.28, s + 0.56, s + 0.56))} />
      <path class="pads" d={pads.join('')} />
    </g>
  );
}

/** A chip: a black package with legs along its sides, its initial and the dot by pin one. */
export function Chip({ x, y, letter }: { x: number; y: number; letter: string }) {
  const s = CHIP_SIDE;
  const legs: string[] = [];
  for (let n = 0; n < 6; n++) {
    const along = 0.18 + (n * (s - 0.36)) / 5;
    legs.push(
      line([
        [x + along, y + s, 0.06],
        [x + along, y + s + 0.13, 0.02],
      ]),
      line([
        [x + s, y + along, 0.06],
        [x + s + 0.13, y + along, 0.02],
      ]),
    );
  }
  return (
    <>
      <Box x={x} y={y} w={s} d={s} h={0.16} z={0.03} m="chip" />
      <path class="legs" d={legs.join('')} />
      <polygon class="sheen sheen--chip" points={poly(square(x, y, s, s, 0.19))} />
      <polygon class="pin-dot" points={poly(disc(x + 0.22, y + 0.22, 0.07, 0.19))} />
      <Mark point={[x + s / 2, y + s / 2, 0.19]} letter={letter} size={19} />
    </>
  );
}

/* ---- Memory ---- */

/** The back of a memory slot: its top with the groove, and the latch at its far end. */
export function SlotBack({ x, y0, y1 }: { x: number; y0: number; y1: number }) {
  return (
    <g class="slot">
      <Box x={x} y={y0 - 0.12} w={SLOT_W} d={y1 - y0 + 0.24} h={SLOT_H} m="slot" />
      <polygon class="groove" points={poly(square(x + (SLOT_W - STICK_T) / 2, y0, STICK_T, y1 - y0, SLOT_H))} />
    </g>
  );
}

/** The front of a slot, drawn over the stick so it holds the stick's foot. */
export function SlotFront({ x, y0, y1 }: { x: number; y0: number; y1: number }) {
  const face = boxFaces(x, y0 - 0.12, SLOT_W, y1 - y0 + 0.24, SLOT_H);
  return (
    <g class="m-slot">
      <polygon class="face-left" points={poly(face.left)} />
      <polygon class="face-right" points={poly(face.right)} />
    </g>
  );
}

/** A latch at one end of a slot: open while the stick floats, closed once it is in. */
export function Latch({ x, y, end }: { x: number; y: number; end: 'near' | 'far' }) {
  return (
    <g class="latch" data-end={end}>
      <Box x={x + 0.02} y={y} w={SLOT_W - 0.04} d={0.14} h={0.34} m="latch" />
    </g>
  );
}

/** A memory stick: a board with gold contacts, under a heat spreader cut with the slash of a
    logo, and a light bar along its top in the project's status colour. */
export function Stick({ x, y0, y1 }: { x: number; y0: number; y1: number }) {
  const cx = x + (SLOT_W - STICK_T) / 2;
  const face = cx + STICK_T + 0.01;
  const len = y1 - y0;
  const slashes: string[] = [];
  for (let y = y0 + 0.5; y < y1 - 0.2; y += 0.55) {
    slashes.push(
      line([
        [face, y, 0.36],
        [face, y + 0.32, STICK_H - 0.18],
      ]),
    );
  }
  return (
    <>
      <Box x={cx} y={y0} w={STICK_T} d={len} h={STICK_H} z={0.04} m="dimm" />
      <polygon
        class="contacts"
        points={poly([
          [face, y0 + 0.05, 0.2],
          [face, y1 - 0.05, 0.2],
          [face, y1 - 0.05, 0.05],
          [face, y0 + 0.05, 0.05],
        ])}
      />
      <polygon
        class="spreader"
        points={poly([
          [face, y0 + 0.08, STICK_H - 0.1],
          [face, y1 - 0.08, STICK_H - 0.1],
          [face, y1 - 0.08, 0.28],
          [face, y0 + 0.08, 0.28],
        ])}
      />
      <path class="slashes" d={slashes.join('')} />
      <Box x={cx - 0.01} y={y0 + 0.06} w={STICK_T + 0.02} d={len - 0.12} h={0.1} z={STICK_H + 0.04} m="bar" />
      <path
        class="bar-sweep"
        pathLength={100}
        d={line([
          [cx + STICK_T + 0.01, y0 + 0.08, STICK_H + 0.12],
          [cx + STICK_T + 0.01, y1 - 0.08, STICK_H + 0.12],
        ])}
      />
    </>
  );
}

/* ---- The board ---- */

/** A status light on the board, beside a part. */
export function Led({ x, y }: { x: number; y: number }) {
  return <Box x={x} y={y} w={0.16} d={0.26} h={0.06} m="led" />;
}

/** Mounting holes in the board's corners. */
export function Holes({ w, d }: { w: number; d: number }) {
  return (
    <g class="holes">
      {(
        [
          [0.32, 0.32],
          [w - 0.32, 0.32],
          [0.32, d - 0.32],
          [w - 0.32, d - 0.32],
        ] as [number, number][]
      ).map(([hx, hy]) => (
        <polygon key={`${hx}-${hy}`} points={poly(disc(hx, hy, 0.13, 0))} />
      ))}
    </g>
  );
}
