/**
 * A pixel-art bowl of soup, drawn as a die-cut sticker for the footer. Decoration only.
 * Each letter of the sprite is one pixel; the colours live in finish.css (.px-*).
 *   s steam · k spoon · c cream rim · y soup · g herb · o carrot · r bowl · h highlight · d shadow
 */
const SPRITE = [
  '..................',
  '.....s....s.......',
  '......s....s......',
  '.....s....s....k..',
  '......s....s..k...',
  '.............k....',
  '..ccccccccccckcc..',
  '.cyyygyyyyoyykygc.',
  '.rcccccccccccccccr',
  '.rrrrrrrrrrrrrrrr.',
  '..rrhrrrrrrrrrrr..',
  '..rrhrrrrrrrrrrr..',
  '...rrrrrrrrrrrr...',
  '....dddddddddd....',
  '.....dddddddd.....',
  '..................',
];

const NAMES: Record<string, string> = {
  s: 'steam',
  k: 'spoon',
  c: 'cream',
  y: 'soup',
  g: 'herb',
  o: 'carrot',
  r: 'bowl',
  h: 'shine',
  d: 'base',
};

export function PixelSoup() {
  return (
    <svg
      class="pixel-soup"
      viewBox={`0 0 ${SPRITE[0]!.length} ${SPRITE.length}`}
      shape-rendering="crispEdges"
      aria-hidden="true"
    >
      {SPRITE.flatMap((row, y) =>
        [...row].map((pixel, x) =>
          NAMES[pixel] ? (
            <rect
              key={`${x}-${y}`}
              class={`px-${NAMES[pixel]}`}
              x={x}
              y={y}
              width="1"
              height="1"
              style={pixel === 's' ? { '--x': String(x) } : undefined}
            />
          ) : null,
        ),
      )}
    </svg>
  );
}
