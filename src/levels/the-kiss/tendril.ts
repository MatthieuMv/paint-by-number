/** The lines of Klimt's Tree of Life: an even ribbon that leaves a larger branch, swings once, and winds into a flat spiral. Only geometry, nothing is drawn here. */

export interface Point {
  x: number;
  y: number;
}

/** A branch as a list of points, with its width at each of them. */
export interface Line {
  points: Point[];
  /** Half of the width at each point. */
  halfWidths: number[];
  /** Distance from the root at each point. */
  distances: number[];
  length: number;
}

export interface Spiral {
  center: Point;
  radius: number;
  turns: number;
  /** 1 winds against the clock, -1 with it. */
  sense: 1 | -1;
  /** Radius of the empty middle, as a share of the radius. */
  eye?: number;
  /** Where the line reaches it, in degrees around its center. Without it, the quietest way is found. */
  entry?: number;
  /** How many lines wind into it side by side. */
  lines?: number;
}

export interface TendrilShape {
  start: Point;
  /** Direction of the first step, in degrees: 0 to the right, 90 up. */
  heading: number;
  through?: readonly Point[];
  spiral?: Spiral;
  /** Full width at the root and at the tip. */
  width: readonly [number, number];
}

const STEP = 0.05;
const RADIANS = Math.PI / 180;
const ENTRY_CHOICES = 72;
/** How much longer than the straight way a curve may be drawn, to be round instead of tense. */
const ROUNDNESS = 1.15;
const DEFAULT_EYE = 0.1;
/** Gold against bare ground across the turns of a spiral. */
const GOLD_SHARE = 0.52;
/** Above 1, a ribbon thins early, then stays even, as in the working drawings. */
const THINNING = 1.4;

const distance = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
const direction = (angle: number): Point => ({ x: Math.cos(angle), y: Math.sin(angle) });

/** A smooth curve between two points that leaves and arrives in the given directions. */
function hermite(start: Point, leaving: Point, end: Point, arriving: Point, count: number): Point[] {
  const reach = distance(start, end) * ROUNDNESS;
  return Array.from({ length: count }, (_, index) => {
    const t = index / count;
    const [t2, t3] = [t * t, t * t * t];
    const [a, b, c, d] = [2 * t3 - 3 * t2 + 1, (t3 - 2 * t2 + t) * reach, -2 * t3 + 3 * t2, (t3 - t2) * reach];
    return { x: a * start.x + b * leaving.x + c * end.x + d * arriving.x, y: a * start.y + b * leaving.y + c * end.y + d * arriving.y };
  });
}

function lengthOf(points: readonly Point[]): number {
  return points.reduce((sum, point, index) => (index ? sum + distance(point, points[index - 1]!) : 0), 0);
}

/** How much a line bends in all. The quietest way into a spiral is the one that looks grown. */
function bendingOf(points: readonly Point[]): number {
  let bending = 0;
  for (let index = 2; index < points.length; index++) {
    const [a, b, c] = [points[index - 2]!, points[index - 1]!, points[index]!];
    const turn = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(b.y - a.y, b.x - a.x);
    const angle = Math.atan2(Math.sin(turn), Math.cos(turn));
    bending += (angle * angle) / Math.max(distance(a, b), 1e-3);
  }
  return bending;
}

const spiralPoint = ({ center, radius, eye = DEFAULT_EYE }: Spiral, angle: number, share: number): Point => {
  const reach = radius * (1 - share * (1 - eye));
  return { x: center.x + Math.cos(angle) * reach, y: center.y + Math.sin(angle) * reach };
};

function bestEntry(from: Point, leaving: Point, spiral: Spiral): number {
  let best = 0;
  let lowest = Infinity;
  for (let choice = 0; choice < ENTRY_CHOICES; choice++) {
    const angle = (choice / ENTRY_CHOICES) * 2 * Math.PI;
    const way = hermite(from, leaving, spiralPoint(spiral, angle, 0), direction(angle + (spiral.sense * Math.PI) / 2), 24);
    const crossesSpiral = way.slice(0, -2).some((point) => distance(point, spiral.center) < spiral.radius * 0.97);
    const cost = bendingOf(way) + lengthOf(way) * 0.35 + (crossesSpiral ? 100 : 0);
    if (cost < lowest) [lowest, best] = [cost, angle];
  }
  return best;
}

/** Directions at the points in between, as in a Catmull-Rom curve. */
function wayThrough(start: Point, leaving: Point, through: readonly Point[], end?: { point: Point; arriving: Point }): Point[] {
  const stops = [start, ...through, ...(end ? [end.point] : [])];
  const directions = stops.map((stop, index) => {
    if (index === 0) return leaving;
    if (end && index === stops.length - 1) return end.arriving;
    const [before, after] = [stops[index - 1]!, stops[index + 1] ?? stop];
    const reach = distance(before, after);
    return { x: (after.x - before.x) / reach, y: (after.y - before.y) / reach };
  });
  return stops.slice(1).flatMap((stop, index) => hermite(stops[index]!, directions[index]!, stop, directions[index + 1]!, Math.max(Math.ceil(distance(stops[index]!, stop) / STEP), 4)));
}

export function tendril({ start, heading, through = [], spiral, width }: TendrilShape): Line {
  const leaving = direction(heading * RADIANS);
  let points: Point[];
  let wayLength: number | undefined;
  if (spiral) {
    const last = through.at(-1) ?? start;
    const before = through.at(-2) ?? start;
    const reach = distance(before, last) || 1;
    const lastDirection = through.length ? { x: (last.x - before.x) / reach, y: (last.y - before.y) / reach } : leaving;
    const angle = spiral.entry === undefined ? bestEntry(last, lastDirection, spiral) : spiral.entry * RADIANS;
    const entry = spiralPoint(spiral, angle, 0);
    points = wayThrough(start, leaving, through, { point: entry, arriving: direction(angle + (spiral.sense * Math.PI) / 2) });
    wayLength = lengthOf(points);
    const around = spiral.turns * 2 * Math.PI;
    const count = Math.ceil((around * spiral.radius * 0.55) / STEP);
    for (let index = 0; index <= count; index++) {
      const share = index / count;
      points.push(spiralPoint(spiral, angle + spiral.sense * around * share, share));
    }
  } else {
    points = wayThrough(start, leaving, through);
    points.push(through.at(-1)!);
  }
  if (!spiral || wayLength === undefined) return lineThrough(points, width);
  // Inside a spiral the ribbon is as wide as the gap between two turns.
  const even = (spiral.radius * (1 - (spiral.eye ?? DEFAULT_EYE)) * GOLD_SHARE) / spiral.turns / (spiral.lines ?? 1);
  return lineThrough(points, width, { at: wayLength, width: Math.min(even, width[0]) });
}

/** With a waist, the ribbon has this width at this distance from its root. */
export function lineThrough(points: Point[], [root, tip]: readonly [number, number], waist?: { at: number; width: number }): Line {
  const distances = [0];
  for (let index = 1; index < points.length; index++) distances.push(distances[index - 1]! + distance(points[index]!, points[index - 1]!));
  const length = distances.at(-1)!;
  const halfWidths = distances.map((at) => {
    if (!waist) return (tip + (root - tip) * (1 - at / length) ** THINNING) / 2;
    if (at < waist.at) return (waist.width + (root - waist.width) * (1 - at / waist.at) ** THINNING) / 2;
    return (tip + (waist.width - tip) * (1 - (at - waist.at) / (length - waist.at))) / 2;
  });
  return { points, halfWidths, distances, length };
}

/** Where a branch is, at this share of its length, and where it goes. */
export function pointOn(line: Line, share: number): Point & { heading: number; halfWidth: number } {
  const wanted = share * line.length;
  const index = Math.min(Math.max(line.distances.findIndex((at) => at >= wanted), 1), line.points.length - 1);
  const [before, after] = [line.points[index - 1]!, line.points[index]!];
  return { ...after, heading: Math.atan2(after.y - before.y, after.x - before.x) / RADIANS, halfWidth: line.halfWidths[index]! };
}
