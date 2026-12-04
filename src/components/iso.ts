/** A point on the board: x runs down-right, y down-left, z straight up, in grid units. */
export type Point = [number, number, number];

const COS30 = Math.cos(Math.PI / 6);

/** Isometric projection at `unit` pixels per grid unit, and SVG strings drawn with it. */
export function iso(unit: number) {
  const at = ([x, y, z]: Point): [number, number] => [(x - y) * COS30 * unit, (x + y) * 0.5 * unit - z * unit];
  const xy = (point: Point) =>
    at(point)
      .map((n) => n.toFixed(1))
      .join(',');
  /** The `points` of a polygon. */
  const poly = (points: Point[]) => points.map(xy).join(' ');
  /** The `d` of an open line through the points. */
  const line = (points: Point[]) => points.map((point, i) => `${i ? 'L' : 'M'}${xy(point)}`).join('');
  /** A transform that lays text flat on a horizontal face at `point`, reading along x. */
  const flat = (point: Point) => {
    const [X, Y] = at(point);
    return `matrix(${COS30.toFixed(3)} 0.5 ${(-COS30).toFixed(3)} 0.5 ${X.toFixed(1)} ${Y.toFixed(1)})`;
  };
  return { at, poly, line, flat };
}

/** The three faces a box shows: `w` along x, `d` along y, `h` tall, standing at height `z`. */
export function boxFaces(x: number, y: number, w: number, d: number, h: number, z = 0) {
  const top = z + h;
  return {
    left: [
      [x, y + d, top],
      [x + w, y + d, top],
      [x + w, y + d, z],
      [x, y + d, z],
    ] as Point[],
    right: [
      [x + w, y, top],
      [x + w, y + d, top],
      [x + w, y + d, z],
      [x + w, y, z],
    ] as Point[],
    top: [
      [x, y, top],
      [x + w, y, top],
      [x + w, y + d, top],
      [x, y + d, top],
    ] as Point[],
  };
}

/** A flat square on a horizontal face, for footprints and glows. */
export function square(x: number, y: number, w: number, d: number, z = 0): Point[] {
  return [
    [x, y, z],
    [x + w, y, z],
    [x + w, y + d, z],
    [x, y + d, z],
  ];
}
