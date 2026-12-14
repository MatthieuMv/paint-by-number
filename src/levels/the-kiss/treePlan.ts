import { pointOn, tendril, type Line, type Point, type Spiral } from "./tendril";

/** A branch of one of the two trees: what one finished color gilds at once. "kiss" is the last one, and belongs to both. */
export type BranchName = "hisFirst" | "herFirst" | "hisSecond" | "herSecond" | "hisArm" | "herArm" | "kiss";

/** One ribbon. It starts by itself, or leaves another ribbon that is listed before it. */
interface Ribbon {
  name: string;
  branch: BranchName;
  start?: readonly [number, number];
  /** The ribbon it leaves, how far along it, and by how many degrees it turns away. */
  from?: readonly [parent: string, share: number, turn: number];
  heading?: number;
  through?: readonly (readonly [number, number])[];
  /** x, y, radius, turns, and the way it winds. */
  spiral?: readonly [number, number, number, number, 1 | -1];
  /** For two lines that wind into the same spiral: where this one enters it, in degrees. */
  entry?: number;
  width: readonly [number, number];
}

export interface GrownRibbon {
  name: string;
  branch: BranchName;
  line: Line;
  /** How long after the root of its branch the gold reaches it, in units of length. */
  delay: number;
}

/** Moves the places of a plan to this screen. */
export interface Placer {
  point(x: number, y: number): Point;
  /** Size compared to the plan. */
  fit: number;
}

// Wide: the trunks stand in the meadow on both sides, the crowns lean over the canvas. Its band ends at 5.3 on the sides and 5.45 above.
const LANDSCAPE: readonly Ribbon[] = [
  { name: "hisTrunk", branch: "hisFirst", start: [-9.6, -7.8], heading: 97, through: [[-9.8, -4.2]], spiral: [-8.0, 1.9, 2.05, 3.3, -1], width: [1.75, 0.13] },
  { name: "hisLow", branch: "hisFirst", from: ["hisTrunk", 0.13, 38], spiral: [-12.2, -1.4, 1.3, 2.8, 1], width: [0.62, 0.1] },
  { name: "hisBud", branch: "hisFirst", from: ["hisTrunk", 0.1, -42], spiral: [-7.3, -2.2, 0.95, 2.4, -1], width: [0.42, 0.09] },
  { name: "hisBudLeaf", branch: "hisFirst", from: ["hisBud", 0.16, -35], spiral: [-6.25, -3.9, 0.55, 2, -1], width: [0.2, 0.07] },

  { name: "hisCrown", branch: "hisSecond", from: ["hisTrunk", 0.21, 22], through: [[-11.2, 2.4]], spiral: [-12.5, 4.7, 1.35, 3, 1], width: [0.72, 0.11] },
  { name: "hisCrownTwig", branch: "hisSecond", from: ["hisCrown", 0.2, -20], spiral: [-9.9, 5.8, 0.95, 2.5, -1], width: [0.36, 0.09] },
  { name: "hisCrownLeaf", branch: "hisSecond", from: ["hisCrown", 0.12, 45], spiral: [-13.0, 1.75, 0.85, 2.4, 1], width: [0.3, 0.09] },

  { name: "hisArm", branch: "hisArm", from: ["hisTrunk", 0.34, 14], through: [[-6.9, 5.2], [-4.6, 6.25], [-2.6, 6.05], [-1.15, 6.6]], width: [0.42, 0.15] },
  { name: "hisArmTwig", branch: "hisArm", from: ["hisArm", 0.42, 30], spiral: [-5.2, 7.35, 0.55, 2.1, 1], width: [0.22, 0.07] },

  { name: "herTrunk", branch: "herFirst", start: [9.9, -7.6], heading: 80, through: [[10.2, -4.4], [9.7, -0.6]], spiral: [8.2, 2.9, 1.75, 3, 1], width: [1.6, 0.13] },
  { name: "herLow", branch: "herFirst", from: ["herTrunk", 0.2, 48], spiral: [7.2, -1.5, 1.2, 2.7, 1], width: [0.55, 0.1] },
  { name: "herBud", branch: "herFirst", from: ["herTrunk", 0.12, -45], spiral: [12.4, -3.2, 1.0, 2.5, -1], width: [0.46, 0.1] },
  { name: "herBudLeaf", branch: "herFirst", from: ["herTrunk", 0.13, 42], spiral: [7.35, -4.6, 0.75, 2.3, 1], width: [0.34, 0.08] },

  { name: "herCrown", branch: "herSecond", from: ["herTrunk", 0.28, -32], spiral: [12.3, 1.1, 1.5, 3, -1], width: [0.66, 0.11] },
  { name: "herCrownTwig", branch: "herSecond", from: ["herCrown", 0.14, 34], through: [[10.6, 3.2]], spiral: [11.6, 5.3, 1.15, 2.7, -1], width: [0.36, 0.09] },
  { name: "herCrownLeaf", branch: "herSecond", from: ["herCrownTwig", 0.1, -30], spiral: [13.25, 3.7, 0.6, 2.1, -1], width: [0.22, 0.07] },

  { name: "herArm", branch: "herArm", from: ["herTrunk", 0.36, -26], through: [[8.6, 5.35], [5.9, 6.4], [3.1, 6.1], [1.15, 5.95]], width: [0.42, 0.15] },
  { name: "herArmTwig", branch: "herArm", from: ["herArm", 0.5, -32], spiral: [4.3, 7.35, 0.6, 2.2, -1], width: [0.22, 0.07] },

  { name: "hisKiss", branch: "kiss", from: ["hisArm", 1, 0], spiral: [0, 6.36, 0.78, 1.6, -1], entry: 118, width: [0.15, 0.07] },
  { name: "herKiss", branch: "kiss", from: ["herArm", 1, 0], spiral: [0, 6.36, 0.78, 1.6, -1], entry: -62, width: [0.15, 0.07] },
]; // prettier-ignore

// Phone: nothing fits beside the canvas, so the trunks pass outside the picture and lean in above it. They show at the title and at the end.
const PORTRAIT: readonly Ribbon[] = [
  { name: "hisTrunk", branch: "hisFirst", start: [-3.7, -8.3], heading: 112, through: [[-6.25, -3.2], [-6.5, 1], [-6.0, 5.4]], spiral: [-3.3, 7.75, 1.45, 3.1, -1], width: [1.35, 0.11] },
  { name: "hisLow", branch: "hisFirst", from: ["hisTrunk", 0.37, 35], spiral: [-8.4, 4.4, 1.1, 2.5, 1], width: [0.4, 0.09] },
  { name: "hisRoot", branch: "hisFirst", from: ["hisTrunk", 0.2, 20], spiral: [-8.7, -1.9, 1.2, 2.6, 1], width: [0.5, 0.09] },

  { name: "hisCrown", branch: "hisSecond", from: ["hisTrunk", 0.44, 18], through: [[-5.3, 8.2], [-4.2, 9.5], [-2.6, 9.95]], spiral: [-0.95, 9.4, 0.68, 2.4, -1], width: [0.36, 0.08] },
  { name: "hisCrownTwig", branch: "hisSecond", from: ["hisCrown", 0.2, 40], spiral: [-7.4, 8.9, 0.95, 2.4, 1], width: [0.3, 0.08] },

  { name: "hisArm", branch: "hisArm", from: ["hisTrunk", 0.43, -35], through: [[-4.3, 5.8], [-2.5, 5.95], [-1.2, 7.3]], width: [0.34, 0.13] },

  { name: "herTrunk", branch: "herFirst", start: [3.3, -8.4], heading: 66, through: [[6.2, -3], [6.5, 1], [6.1, 5.4]], spiral: [3.15, 8.2, 1.3, 2.9, 1], width: [1.35, 0.11] },
  { name: "herLow", branch: "herFirst", from: ["herTrunk", 0.36, -35], spiral: [8.3, 3.4, 1.0, 2.5, -1], width: [0.4, 0.09] },
  { name: "herRoot", branch: "herFirst", from: ["herTrunk", 0.22, -20], spiral: [8.6, -1.4, 1.1, 2.6, -1], width: [0.5, 0.09] },

  { name: "herCrown", branch: "herSecond", from: ["herTrunk", 0.47, -16], through: [[5.75, 9.0]], spiral: [6.9, 10.9, 0.95, 2.4, -1], width: [0.36, 0.08] },
  { name: "herCrownTwig", branch: "herSecond", from: ["herCrown", 0.2, 30], through: [[4.5, 9.75], [3.1, 10.05]], spiral: [1.5, 9.6, 0.64, 2.3, 1], width: [0.3, 0.08] },

  { name: "herArm", branch: "herArm", from: ["herTrunk", 0.45, 30], through: [[4.6, 6.15], [2.9, 6.25], [1.15, 6.75]], width: [0.34, 0.13] },

  { name: "hisKiss", branch: "kiss", from: ["hisArm", 1, 0], spiral: [0, 7.15, 0.92, 1.7, -1], entry: 130, width: [0.13, 0.07] },
  { name: "herKiss", branch: "kiss", from: ["herArm", 1, 0], spiral: [0, 7.15, 0.92, 1.7, -1], entry: -50, width: [0.13, 0.07] },
]; // prettier-ignore

/** Where the two trees touch. */
export const KISS_POINT = { landscape: [0, 6.36], portrait: [0, 7.15] } as const;

export type Layout = "portrait" | "landscape";
const PLANS: Record<Layout, readonly Ribbon[]> = { portrait: PORTRAIT, landscape: LANDSCAPE };

/** Both trees, with every ribbon in its place on this screen. */
export function growTrees(layout: Layout, { point, fit }: Placer): GrownRibbon[] {
  const grown = new Map<string, GrownRibbon>();
  for (const { name, branch, start, from, heading = 90, through = [], spiral, entry, width } of PLANS[layout]) {
    const parent = from && grown.get(from[0])!;
    const root = from ? pointOn(parent!.line, from[1]) : { ...point(...start!), heading, halfWidth: Infinity };
    const line = tendril({
      start: root,
      heading: from ? root.heading + from[2] : heading,
      through: through.map(([x, y]) => point(x, y)),
      spiral: spiral && { ...spiralAt(spiral, { point, fit }), ...(entry === undefined ? {} : { entry, lines: 2 }) },
      width: [Math.min(width[0] * fit, root.halfWidth * 2), width[1] * fit],
    });
    const delay = parent && parent.branch === branch ? parent.delay + from![1] * parent.line.length : 0;
    grown.set(name, { name, branch, line, delay });
  }
  return [...grown.values()];
}

function spiralAt([x, y, radius, turns, sense]: NonNullable<Ribbon["spiral"]>, { point, fit }: Placer): Spiral {
  return { center: point(x, y), radius: radius * fit, turns, sense };
}
