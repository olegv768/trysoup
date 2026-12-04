import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Project } from '../data/types';
import { GROUP_ORDER, statusGroup, statusInfo } from '../data/status';
import { initial } from '../data/initial';
import { introLine } from '../data/project-text';
import { square } from './iso';
import {
  Box,
  Chip,
  Cpu,
  CpuSocket,
  Holes,
  Latch,
  Led,
  line,
  Pads,
  poly,
  SLOT_W,
  SlotBack,
  SlotFront,
  Stick,
} from './BoardParts';
import {
  clip,
  goingIn,
  layOut,
  leader,
  LIFT,
  POWER_AT,
  rise,
  sceneProgress,
  shorten,
  STATUS_CHARS,
  type Placed,
} from './board-layout';
import { StatusMark } from './StatusMark';

/** Where the callouts beside the board do not fit (platform.css hides them) the frame drops their
    room; where nothing moves, the room the parts float in. */
const NARROW = '(max-width: 60rem)';
const STILL = '(prefers-reduced-motion: reduce)';

function useMedia(query: string): boolean {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const list = window.matchMedia(query);
    const change = () => setMatches(list.matches);
    list.addEventListener('change', change);
    return () => list.removeEventListener('change', change);
  }, [query]);
  return matches;
}

/**
 * The hero's picture, drawn from the data: the projects are the parts of one motherboard (which
 * part is decided in data/board.ts). On load the parts drop in and float above their places; as
 * the page scrolls the board is pinned, the parts go in one by one, each project named under the
 * board as it does, and then the board powers on: traces light up, status lights come on, pulses
 * run to the projects that work today. Decoration: the same facts are in the catalogue below, so
 * the picture is hidden from assistive technology. Under reduced motion it stands built and still.
 */
export function ProjectPlatform({ projects }: { projects: Project[] }) {
  const scene = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const [onScreen, setOnScreen] = useState(true);
  const [active, setActive] = useState(-1);
  const [power, setPower] = useState(false);
  const board = useMemo(() => layOut(projects), [projects]);
  const narrow = useMedia(NARROW);
  const still = useMedia(STILL);

  // The board keeps moving (pulses, lights) only while it is on screen and not paused: anything
  // that moves by itself for longer than five seconds needs a way to stop it (WCAG 2.2.2).
  useEffect(() => {
    const element = stage.current;
    if (!element || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(Boolean(entry?.isIntersecting)));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // The scene follows the scroll: one number, --s, that the parts read in CSS, plus which part is
  // going in and whether the board is on. Set before the first paint, so nothing jumps.
  useLayoutEffect(() => {
    const sceneElement = scene.current;
    const stageElement = stage.current;
    if (!sceneElement || !stageElement || !board) return;
    const reduced = window.matchMedia(STILL);
    let frame = 0;
    const update = () => {
      frame = 0;
      const s = reduced.matches ? 1 : sceneProgress(sceneElement, stageElement);
      stageElement.style.setProperty('--s', s.toFixed(4));
      // The callouts' leaders follow their parts down (a path's shape is not a CSS property everywhere).
      stageElement.querySelectorAll<SVGGElement>('.callout').forEach((group) => {
        const callout = board.callouts.find((c) => String(c.p.k) === group.dataset.k);
        if (!callout) return;
        const dy = -rise(s, callout.p) * LIFT[callout.p.kind];
        group.querySelector('.callout__line')?.setAttribute('d', leader(callout, dy));
        group.querySelector('.callout__dot')?.setAttribute('cy', (callout.point[1] + dy).toFixed(1));
      });
      setActive(reduced.matches ? -1 : goingIn(s, board.placed));
      setPower(s >= POWER_AT);
    };
    const request = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    reduced.addEventListener('change', request);
    return () => {
      window.removeEventListener('scroll', request);
      window.removeEventListener('resize', request);
      reduced.removeEventListener('change', request);
      cancelAnimationFrame(frame);
    };
  }, [board]);

  // The board leans a little toward the pointer, as if the visitor were walking round it.
  // Only with a mouse, only while it moves, never under reduced motion; CSS eases it (platform.css).
  const moving = !paused && onScreen;
  useEffect(() => {
    const svg = stage.current?.querySelector<SVGSVGElement>('.platform__svg');
    const fine = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
    if (!svg || !moving || !fine.matches) return;
    let frame = 0;
    const lean = (event: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        svg.style.setProperty('--lean-x', ((event.clientX / window.innerWidth) * 2 - 1).toFixed(3));
        svg.style.setProperty('--lean-y', ((event.clientY / window.innerHeight) * 2 - 1).toFixed(3));
      });
    };
    window.addEventListener('pointermove', lean, { passive: true });
    return () => {
      window.removeEventListener('pointermove', lean);
      cancelAnimationFrame(frame);
      svg.style.removeProperty('--lean-x');
      svg.style.removeProperty('--lean-y');
    };
  }, [moving]);

  if (!board) return null;
  const { placed, traces, callouts, deckW, deckD, more } = board;
  const current = placed.find((p) => p.k === active);
  const intro = current && clip(introLine(current.project));
  const timing = (p: Placed) => ({
    '--a': p.a.toFixed(3),
    '--d': p.d.toFixed(3),
    '--lift': String(LIFT[p.kind]),
    '--k': String(p.k),
  });
  const on = (p: Placed) => (p.k === active ? '' : undefined);
  // Back to front, so nearer parts are drawn over farther ones.
  const depthOrder = [...placed].sort((a, b) => a.cx + a.cy - (b.cx + b.cy));
  const tones = GROUP_ORDER.filter((tone) => placed.some((p) => p.tone === tone));
  const frame = board.frame({ labels: !narrow, floating: !still });
  const view = [frame.x, frame.y, frame.w, frame.h].map((n) => n.toFixed(0)).join(' ');

  return (
    <div ref={scene} class="platform-scene">
      <div ref={stage} class="platform-wrap">
        <div
          class="platform"
          aria-hidden="true"
          data-motion={paused || !onScreen ? 'paused' : 'on'}
          data-power={power ? '' : undefined}
          data-focus={current ? '' : undefined}
        >
          <svg class="platform__svg" viewBox={view} role="presentation">
            <defs>
              {/* Light from the top left across metal, and a glow for light running along a line. */}
              <linearGradient id="platform-metal" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stop-color="white" stop-opacity="0.55" />
                <stop offset="0.45" stop-color="white" stop-opacity="0.05" />
                <stop offset="0.7" stop-color="white" stop-opacity="0.18" />
                <stop offset="1" stop-color="white" stop-opacity="0" />
              </linearGradient>
              {/* Light falling on the board from the top left, as in a studio shot. */}
              <radialGradient id="platform-board-light" cx="0.3" cy="0.15" r="0.9">
                <stop offset="0" stop-color="white" stop-opacity="0.14" />
                <stop offset="0.6" stop-color="white" stop-opacity="0.03" />
                <stop offset="1" stop-color="white" stop-opacity="0" />
              </radialGradient>
              <filter id="platform-soft" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="8" />
              </filter>
              <filter id="platform-glow" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="2.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              {/* The pins in a socket: a field of dots laid flat on the board. */}
              <pattern
                id="platform-pins"
                width="5"
                height="5"
                patternUnits="userSpaceOnUse"
                patternTransform="matrix(0.866 0.5 -0.866 0.5 0 0)"
              >
                <circle cx="2.5" cy="2.5" r="1" class="pin" />
              </pattern>
            </defs>

            <g class="platform__float">
              {/* The board: its edge, its top, the holes it is screwed down by. */}
              <g class="board">
                <Box x={0} y={0} w={deckW} d={deckD} h={0.2} z={-0.2} m="pcb" />
                <polygon class="board__light" points={poly(square(0, 0, deckW, deckD))} />
                <path
                  class="board__edge"
                  d={line([
                    [0, deckD, 0],
                    [deckW, deckD, 0],
                    [deckW, 0, 0],
                  ])}
                />
                <Holes w={deckW} d={deckD} />
              </g>

              {/* Copper traces between the parts; lit ones draw over them when the board powers on. */}
              {traces.map((t, i) => (
                <g key={`trace-${t.key}`} class="trace" data-tone={t.tone} style={{ '--k': String(i) }}>
                  {t.lines.map((d, n) => (
                    <path key={n} class="trace__line" d={d} />
                  ))}
                  {t.lines.map((d, n) => (
                    <path key={`lit-${n}`} class="trace__lit" d={d} pathLength={100} />
                  ))}
                  {t.pulse && (
                    <path class="trace__pulse" d={t.lines[Math.floor(t.lines.length / 2)]} pathLength={100} />
                  )}
                </g>
              ))}

              {/* What is fixed to the board at each place, the glow a working part casts on it, its light. */}
              {placed.map((p) => (
                <g key={`place-${p.project.id}`} class="place" data-tone={p.tone} data-kind={p.kind}>
                  {p.kind === 'cpu' && <CpuSocket x={p.x} y={p.y} />}
                  {(p.kind === 'chip' || p.kind === 'draft') && <Pads x={p.x} y={p.y} />}
                  {p.kind === 'ram' && <SlotBack x={p.x} y0={p.y0} y1={p.y1} />}
                  {p.kind === 'ram' && (
                    <g class="latch-move" data-end="far" style={timing(p)}>
                      <Latch x={p.x} y={p.y0 - 0.26} end="far" />
                    </g>
                  )}
                  {p.kind !== 'ram' && (
                    <polygon class="underglow" points={poly(square(p.cx - 1.05, p.cy - 1.05, 2.1, 2.1))} />
                  )}
                  <Led
                    x={p.kind === 'ram' ? p.x + SLOT_W + 0.12 : p.cx + 1.1}
                    y={p.kind === 'ram' ? p.y1 - 0.1 : p.cy + 0.45}
                  />
                </g>
              ))}

              {/* The soft shadow each part casts, wider as it comes down. */}
              {placed.map((p) => (
                <polygon
                  key={`shadow-${p.project.id}`}
                  class="part-shadow"
                  data-kind={p.kind}
                  style={timing(p)}
                  points={poly(
                    p.kind === 'ram'
                      ? square(p.x, p.y0, SLOT_W, p.y1 - p.y0)
                      : square(p.cx - 0.8, p.cy - 0.7, 1.7, 1.7),
                  )}
                />
              ))}

              {/* The parts, each floating above its place until the scroll brings it in. */}
              {depthOrder.map((p) => (
                <g
                  key={p.project.id}
                  class="part"
                  data-kind={p.kind}
                  data-tone={p.tone}
                  data-on={on(p)}
                  style={timing(p)}
                >
                  <g class="part__in">
                    <g class="part__bob">
                      {p.kind === 'cpu' && <Cpu x={p.x} y={p.y} />}
                      {(p.kind === 'chip' || p.kind === 'draft') && (
                        <Chip x={p.x} y={p.y} letter={initial(p.project.name)} />
                      )}
                      {p.kind === 'ram' && <Stick x={p.x} y0={p.y0} y1={p.y1} />}
                    </g>
                  </g>
                </g>
              ))}

              {/* The fronts of the memory slots hold the sticks' feet, and their near latches. */}
              {placed
                .filter((p) => p.kind === 'ram')
                .map((p) => (
                  <g key={`front-${p.project.id}`} class="place" data-tone={p.tone}>
                    <SlotFront x={p.x} y0={p.y0} y1={p.y1} />
                    <g class="latch-move" data-end="near" style={timing(p)}>
                      <Latch x={p.x} y={p.y1 + 0.12} end="near" />
                    </g>
                  </g>
                ))}

              {callouts.map((callout) => {
                const { p, point, side, x, y } = callout;
                const left = side === 'left';
                const info = statusInfo(p.project.status);
                return (
                  <g
                    key={`label-${p.project.id}`}
                    class="callout"
                    data-tone={p.tone}
                    data-on={on(p)}
                    data-k={p.k}
                    style={{ '--k': String(p.k) }}
                  >
                    <path class="callout__line" d={leader(callout, 0)} />
                    <circle class="callout__dot" cx={point[0]} cy={point[1]} r="2.5" />
                    <text class="callout__name" x={x + (left ? -6 : 6)} y={y - 3} text-anchor={left ? 'end' : 'start'}>
                      {shorten(p.project.name)}
                    </text>
                    <text
                      class="callout__status"
                      x={x + (left ? -6 : 6)}
                      y={y + 14}
                      text-anchor={left ? 'end' : 'start'}
                    >
                      {shorten(p.project.category ? `${info.label}, ${p.project.category}` : info.label, STATUS_CHARS)}
                    </text>
                  </g>
                );
              })}
            </g>
          </svg>
        </div>
        {/* What the picture means, in interface words: one part per project, its light its status. */}
        <p class="platform__key" aria-hidden="true">
          <span class="platform__key-wide">Each part of the board is one project.</span>
          <span class="platform__key-narrow">
            The projects above, as parts of one board; the light shows the status.
          </span>{' '}
          {tones.map((tone) => (
            <span key={tone} class="platform__key-tone" data-tone={tone}>
              {statusGroup(tone).filter}
            </span>
          ))}
          {more > 0 && <span class="platform__key-more">{`+${more} more in the catalogue below`}</span>}
        </p>
        {/* The project going in, named under the board while it does. The same words are on its card. */}
        <div class="platform__caption" aria-hidden="true">
          {current && (
            <p key={current.project.id} class="caption">
              <span class="caption__head">
                <StatusMark status={current.project.status} />
                <span dir="auto" class="caption__name">
                  {current.project.name}
                </span>
              </span>
              {intro && (
                <span dir="auto" class="caption__line">
                  {intro}
                </span>
              )}
            </p>
          )}
        </div>
        <button type="button" class="platform__pause" aria-pressed={paused} onClick={() => setPaused(!paused)}>
          {paused ? 'Play the motion' : 'Pause the motion'}
        </button>
      </div>
      {/* The length of scroll the scene plays over while the board stays pinned (platform.css). */}
      <div class="platform-scene__run" style={{ '--parts': String(placed.length) }} />
    </div>
  );
}
