import type { PartKind } from '../data/board';
import type { StatusTone } from '../data/status';
import { boxFaces, iso, square, type Point } from './iso';
import { SiteMarkShapes } from './SiteMark';

/** The icons are drawn at this many pixels per grid unit, centred in a 48 by 48 box. */
const { poly, line, flat } = iso(12);

function IconBox({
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

function Letter({ point, letter, size }: { point: Point; letter: string; size: number }) {
  if (!letter) return null;
  return (
    <text class="mark" transform={flat(point)} font-size={size} text-anchor="middle" dominant-baseline="central">
      {letter}
    </text>
  );
}

/** Legs along a chip's two near sides. */
function legs(x: number, y: number, s: number, z: number): string {
  const out: string[] = [];
  for (let n = 0; n < 4; n++) {
    const along = 0.3 + (n * (s - 0.6)) / 3;
    out.push(
      line([
        [x + along, y + s, z + 0.08],
        [x + along, y + s + 0.22, z],
      ]),
      line([
        [x + s, y + along, z + 0.08],
        [x + s + 0.22, y + along, z],
      ]),
    );
  }
  return out.join('');
}

/**
 * A project's emblem: the part that stands for it on the hero's motherboard (data/board.ts), in
 * its status colour, so a card reads "how far along" before a word of it does. Decorative: the
 * name and status are written on the card.
 */
export function PartIcon({ kind, tone, letter }: { kind: PartKind; tone: StatusTone; letter: string }) {
  return (
    <svg
      class="emblem"
      data-kind={kind}
      data-tone={tone}
      viewBox="-24 -10 48 48"
      width="44"
      height="44"
      aria-hidden="true"
    >
      {kind === 'cpu' && (
        <>
          <IconBox x={0} y={0} w={2.3} d={2.3} h={0.16} m="substrate" />
          <IconBox x={0.42} y={0.42} w={1.46} d={1.46} h={0.32} z={0.16} m="lid" />
          <polygon class="sheen" points={poly(square(0.42, 0.42, 1.46, 1.46, 0.48))} />
          <g transform={`${flat([1.15, 1.15, 0.48])} translate(-6 -6) scale(0.375)`}>
            <SiteMarkShapes flat />
          </g>
        </>
      )}
      {kind === 'chip' && (
        <>
          <path class="legs" d={legs(0.15, 0.15, 2, 0)} />
          <IconBox x={0.15} y={0.15} w={2} d={2} h={0.32} z={0.04} m="chip" />
          <Letter point={[1.15, 1.15, 0.36]} letter={letter} size={12} />
        </>
      )}
      {kind === 'draft' && (
        <>
          <polygon class="icon-pads" points={poly(square(0, 0, 2.3, 2.3))} />
          <path class="legs" d={legs(0.15, 0.15, 2, 0)} />
          <IconBox x={0.15} y={0.15} w={2} d={2} h={0.32} z={0.04} m="chip" />
          <Letter point={[1.15, 1.15, 0.36]} letter={letter} size={12} />
        </>
      )}
      {kind === 'ram' && (
        <>
          <IconBox x={0.95} y={-0.2} w={0.22} d={2.7} h={1.7} m="dimm" />
          <polygon
            class="contacts"
            points={poly([
              [1.18, -0.1, 0.28],
              [1.18, 2.4, 0.28],
              [1.18, 2.4, 0.06],
              [1.18, -0.1, 0.06],
            ])}
          />
          <polygon
            class="spreader"
            points={poly([
              [1.18, -0.05, 1.55],
              [1.18, 2.35, 1.55],
              [1.18, 2.35, 0.4],
              [1.18, -0.05, 0.4],
            ])}
          />
          <path
            class="slashes"
            d={[0.35, 1.05, 1.75]
              .map((y) =>
                line([
                  [1.18, y, 0.5],
                  [1.18, y + 0.35, 1.45],
                ]),
              )
              .join('')}
          />
          <IconBox x={0.93} y={-0.12} w={0.26} d={2.54} h={0.18} z={1.7} m="bar" />
        </>
      )}
    </svg>
  );
}
