import type { OrnamentName, Placed } from "./ornaments";
import type { Trees } from "./trees";
import type { Layout, Placer } from "./treePlan";

/** What hangs, sits or is set in the two trees, and what stands in the meadow. Nothing floats, except butterflies. */
export type DecorName =
  | "blocks" | "falcon" | "moons"
  | "rings" | "butterflies" | "ovals" | "garland"
  | "bells" | "roseBush" | "violetBush" | "stars" | "daisies" | "ivy"; // prettier-ignore

/** Flowers stand between the two sheets of the meadow, so the grass in front hides their feet. The bushes grow in front of it, and ivy hangs over its edge. */
export const DECOR_SHEETS: Record<DecorName, "trees" | "meadow" | "front"> = {
  blocks: "trees", falcon: "trees", moons: "trees",
  rings: "trees", butterflies: "trees", ovals: "trees", garland: "trees",
  bells: "meadow", roseBush: "front", violetBush: "front", stars: "meadow", daisies: "meadow", ivy: "front",
}; // prettier-ignore

/** Ribbon, share of its length, ornament, width compared to the ribbon, and distance from its middle line in half widths. */
type Inlay = readonly [string, number, OrnamentName, number, number?];
/** x, y of the flower, its width, the height of its foot, and its lean in degrees. */
type Flower = readonly [OrnamentName, number, number, number, number, number?];

interface DecorPlan {
  blocks: readonly Inlay[];
  seal: Inlay;
  moons: readonly Inlay[];
  rings: readonly Inlay[];
  redDisc: Inlay;
  ovals: readonly (readonly [string, OrnamentName, number])[];
  /** Her arm bears leaves on both sides, in small groups, and white roses set between the groups. Share of its length, and size. */
  leaves: readonly (readonly [number, number])[];
  roses: readonly Inlay[];
  /** Ribbon, share of its length or its highest place, height, and how far aside. */
  falcon: readonly [string, number | "top", number, number?];
  butterflies: readonly (readonly [OrnamentName, number, number, number, number])[];
  bells: readonly Flower[];
  stars: readonly Flower[];
  daisies: readonly Flower[];
  roseBush: readonly [number, number, number];
  violetBush: readonly [number, number, number];
  /** x of each thread, its top, its length. */
  ivy: readonly (readonly [number, number, number])[];
}

// prettier-ignore
const PLANS: Record<Layout, DecorPlan> = {
  landscape: {
    blocks: [["hisTrunk", 0.125, "block5", 0.52, -0.3], ["hisTrunk", 0.128, "block2", 0.22, 0.45], ["hisTrunk", 0.158, "block1", 0.42, 0.3], ["hisTrunk", 0.162, "silver1", 0.3, -0.4], ["hisTrunk", 0.195, "eye", 0.86], ["hisTrunk", 0.22, "gold1", 0.5], ["hisTrunk", 0.243, "block4", 0.72], ["hisLow", 0.12, "block3", 0.8], ["hisLow", 0.2, "silver2", 0.8], ["hisLow", 0.27, "block2", 0.8], ["hisBud", 0.12, "block7", 0.8], ["hisBud", 0.24, "block3", 0.9], ["hisTrunk", 0.29, "block2", 0.85], ["hisTrunk", 0.37, "eye", 1]],
    seal: ["hisTrunk", 0.075, "seal", 0.88],
    moons: [["hisArm", 0.5, "moonBlack", 1.45], ["hisArm", 0.57, "moonWhite", 1.45], ["hisArm", 0.64, "moonBlack", 1.5], ["hisArm", 0.71, "moonWhite", 1.5], ["hisArm", 0.78, "moonBlack", 1.6], ["hisArm", 0.85, "moonWhite", 1.6]],
    rings: [["herTrunk", 0.14, "ring2", 0.36, -0.35], ["herTrunk", 0.155, "ring5", 0.3, 0.4], ["herTrunk", 0.178, "ring3", 0.42, 0.1], ["herTrunk", 0.205, "ring6", 0.5, -0.15], ["herTrunk", 0.235, "ring8", 0.6], ["herTrunk", 0.262, "ring4", 0.6], ["herLow", 0.14, "ring7", 0.95], ["herLow", 0.24, "ring1", 0.95], ["herBud", 0.1, "ring4", 0.95], ["herBud", 0.2, "ring5", 1], ["herTrunk", 0.32, "ring7", 0.95], ["herTrunk", 0.365, "ring1", 1], ["herTrunk", 0.405, "ring2", 1], ["herTrunk", 0.445, "ring3", 1]],
    redDisc: ["herTrunk", 0.095, "redDisc", 0.8],
    ovals: [["herTrunk", "oval1", 1.25], ["herCrown", "oval2", 1.05], ["herLow", "oval3", 0.85], ["herBud", "oval3", 0.72], ["herCrownTwig", "oval1", 0.8]],
    leaves: [[0.36, 0.5], [0.385, 0.46], [0.41, 0.44], [0.5, 0.56], [0.527, 0.52], [0.554, 0.46], [0.64, 0.5], [0.665, 0.46], [0.69, 0.4], [0.78, 0.4], [0.805, 0.36], [0.89, 0.32]],
    roses: [["herArm", 0.455, "rose1", 1.7], ["herArm", 0.6, "rose3", 1.75], ["herArm", 0.735, "rose2", 1.7], ["herArm", 0.85, "rose1", 1.7]],
    falcon: ["hisTrunk", "top", 2.3, 0.35],
    butterflies: [["butterflyBlue", 6.05, 4.55, 0.95, 12], ["butterflyRed", 10.2, 6.3, 1.15, 14], ["butterflyRed", 6.25, -3.0, 0.95, -18]],
    bells: [["bell1", -7.85, -4.75, 0.9, -8.3], ["bell3", -6.95, -4.35, 1.0, -8.3], ["bell2", -6.05, -5.05, 0.92, -8.4], ["bell5", -8.35, -5.95, 0.86, -8.5], ["bell4", -7.25, -5.95, 0.92, -8.6], ["bell3", -6.15, -6.35, 0.86, -8.6]],
    stars: [["star1", -12.75, -5.0, 1.3, -8.3], ["star2", -11.6, -5.75, 1.2, -8.5], ["star4", -13.35, -6.4, 1.2, -8.6], ["star2", -4.3, -6.1, 1.0, -8.5], ["star4", 4.2, -6.15, 1.0, -8.5]],
    daisies: [["daisy1", 6.2, -5.3, 1.15, -8.4], ["daisy3", 7.1, -6.2, 0.62, -8.5], ["daisy2", 7.75, -5.25, 0.92, -8.4], ["daisy4", 5.75, -6.45, 0.6, -8.6]],
    roseBush: [-12.0, -7.95, 2.5], violetBush: [7.9, -8.2, 2.0],
    ivy: [[9.9, -6.3, 2], [10.35, -5.95, 2.9], [10.75, -5.8, 3.4], [11.1, -5.85, 4], [11.45, -6.0, 3.6], [11.75, -6.3, 2.6]],
  },
  portrait: {
    blocks: [["hisTrunk", 0.095, "block5", 0.5, -0.3], ["hisTrunk", 0.1, "block2", 0.2, 0.45], ["hisTrunk", 0.13, "block6", 0.5, 0.2], ["hisTrunk", 0.16, "block1", 0.5], ["hisTrunk", 0.2, "eye", 0.86], ["hisTrunk", 0.25, "silver1", 0.6], ["hisTrunk", 0.3, "block5", 0.7], ["hisTrunk", 0.35, "block7", 0.7], ["hisTrunk", 0.475, "block2", 0.9], ["hisTrunk", 0.505, "silver2", 0.95], ["hisTrunk", 0.535, "block3", 1.1], ["hisTrunk", 0.575, "gold1", 1], ["hisTrunk", 0.61, "block2", 1], ["hisTrunk", 0.4, "eye", 0.95]],
    seal: ["hisTrunk", 0.056, "seal", 0.84],
    moons: [["hisArm", 0.44, "moonBlack", 2.4], ["hisArm", 0.53, "moonWhite", 2.4], ["hisArm", 0.62, "moonBlack", 2.4], ["hisArm", 0.71, "moonWhite", 2.4], ["hisArm", 0.8, "moonBlack", 2.4]],
    rings: [["herTrunk", 0.095, "ring2", 0.38, -0.35], ["herTrunk", 0.11, "ring5", 0.32, 0.4], ["herTrunk", 0.135, "ring3", 0.45], ["herTrunk", 0.17, "ring6", 0.55], ["herTrunk", 0.22, "ring8", 0.6], ["herTrunk", 0.28, "ring4", 0.6], ["herTrunk", 0.34, "ring7", 0.7], ["herTrunk", 0.5, "ring1", 1.5], ["herTrunk", 0.535, "ring2", 1.5], ["herTrunk", 0.57, "ring5", 1.5], ["herTrunk", 0.605, "ring3", 1.5]],
    redDisc: ["herTrunk", 0.058, "redDisc", 0.76],
    ovals: [["herTrunk", "oval1", 1.2], ["herCrownTwig", "oval3", 0.72], ["herCrown", "oval3", 0.6], ["herLow", "oval1", 0.7], ["herRoot", "oval2", 0.8]],
    leaves: [[0.3, 0.5], [0.35, 0.46], [0.4, 0.42], [0.55, 0.5], [0.6, 0.46], [0.65, 0.4], [0.8, 0.36], [0.85, 0.32]],
    roses: [["herArm", 0.475, "rose1", 1.9], ["herArm", 0.725, "rose3", 1.9]],
    falcon: ["hisTrunk", "top", 2.05, 0.8],
    butterflies: [["butterflyBlue", 0.15, 8.5, 1.0, 12], ["butterflyRed", 4.45, 8.85, 1.3, -14]],
    bells: [["bell1", -2.6, -6.2, 0.84, -9.1], ["bell3", -1.7, -5.95, 0.9, -9.1], ["bell2", -0.85, -6.4, 0.84, -9.2], ["bell5", -2.1, -7.2, 0.8, -9.3], ["bell4", -1.15, -7.3, 0.84, -9.4]],
    stars: [["star1", -4.7, -7.5, 0.95, -9.9], ["star2", -0.1, -7.2, 0.95, -9.9], ["star4", 0.75, -6.35, 0.9, -10.1]],
    daisies: [["daisy1", 1.7, -6.05, 0.98, -9.1], ["daisy3", 2.65, -6.45, 0.52, -9.1], ["daisy4", 1.1, -7.15, 0.54, -9.3], ["daisy2", 2.15, -7.0, 0.78, -9.4]],
    roseBush: [-2.9, -9.2, 2.5], violetBush: [2.5, -9.5, 1.9],
    ivy: [[4.35, -7.55, 1.7], [4.6, -7.35, 2.4], [4.85, -7.2, 3.1], [5.1, -7.1, 3.4], [5.35, -7.25, 2.8]],
  },
};

const IVY = { step: 0.34, width: 0.27, threadWidth: 0.05 };
const STEM_WIDTH = 0.075;
const STEM_LEAF = 0.34;

export function decorate(layout: Layout, trees: Trees, { point, fit }: Placer): Record<DecorName, Placed[]> {
  const plan = PLANS[layout];

  /** Set into a ribbon like a stone, and turned with it. */
  const inlay = ([ribbon, share, ornament, size, offset = 0]: Inlay): Placed => {
    const { x, y, heading, halfWidth } = trees.at(ribbon, share);
    const across = ((heading + 90) * Math.PI) / 180;
    return { ornament, x: x + Math.cos(across) * offset * halfWidth, y: y + Math.sin(across) * offset * halfWidth, width: halfWidth * 2 * size, angle: heading - 90 };
  };
  const flower = ([ornament, x, y, width, foot, lean = 0]: Flower, index: number, all: readonly Flower[]): Placed[] => {
    const place = point(x, y);
    const start = index / all.length;
    const stemHeight = y - foot;
    const side = index % 2 ? 1 : -1;
    return [
      { ornament: "stem", x: place.x, y: y - stemHeight / 2, width: STEM_WIDTH, height: stemHeight, angle: lean, start },
      { ornament: "leaf4", x: place.x + side * STEM_LEAF * 0.42, y: y - width * 0.5 - STEM_LEAF * 0.9, width: STEM_LEAF, angle: side * 128, start },
      { ornament, x: place.x, y, width: width * fit, angle: lean + (index % 2 ? 5 : -4), start },
    ];
  };

  const [falconRibbon, falconShare, falconHeight, aside = 0] = plan.falcon;
  const perch = falconShare === "top" ? trees.topOf(falconRibbon) : trees.at(falconRibbon, falconShare);
  const falconTall = falconHeight * fit;

  return {
    blocks: [plan.seal, ...plan.blocks].map(inlay),
    rings: [plan.redDisc, ...plan.rings].map(inlay),
    moons: plan.moons.map(inlay).map((moon) => ({ ...moon, angle: 0 })),
    // Her spirals wind around an eye.
    ovals: plan.ovals.map(([ribbon, ornament, size]) => {
      const { x, y } = trees.at(ribbon, 1);
      return { ornament, x, y, width: size * fit };
    }),
    garland: [...plan.leaves.flatMap(([share, size], index) => leafPair(trees.at("herArm", share), size * fit, index)), ...plan.roses.map(inlay)],
    falcon: [{ ornament: "falcon", x: perch.x + aside * fit, y: perch.y + falconTall * (falconShare === "top" ? 0.28 : 0.36), width: falconTall * 0.321, isMirrored: true }],
    butterflies: plan.butterflies.map(([ornament, x, y, size, angle]) => ({ ornament, ...point(x, y), width: size * fit, angle, flutters: true })),
    bells: plan.bells.flatMap(flower),
    stars: plan.stars.flatMap(flower),
    daisies: plan.daisies.flatMap(flower),
    roseBush: [{ ornament: "roseBush", x: point(plan.roseBush[0], 0).x, y: plan.roseBush[1] + plan.roseBush[2] * 0.42, width: plan.roseBush[2], isRooted: true }],
    violetBush: [{ ornament: "violetBush", x: point(plan.violetBush[0], 0).x, y: plan.violetBush[1] + plan.violetBush[2] * 0.5, width: plan.violetBush[2], isRooted: true }],
    ivy: plan.ivy.flatMap(([x, top, length], thread) => hangingIvy(point(x, 0).x, top, length, thread / plan.ivy.length)),
  };
}

const LEAVES = ["leaf1", "leaf3", "leaf2", "leaf5", "leaf4", "leaf6"] as const;
/** Degrees between a leaf and its branch. */
const LEAF_LEAN = 26;
/** They are slimmer than in the drawing of the rosebush: side by side on a branch, wide triangles would look like flags. */
const LEAF_WIDTH = 0.56;

/** One leaf on each side, both turned toward the tip of the branch, like the green triangles on the dress of the painting. */
function leafPair({ x, y, heading, halfWidth }: ReturnType<Trees["at"]>, size: number, index: number): Placed[] {
  return [1, -1].map((side) => {
    const across = ((heading + 90 * side) * Math.PI) / 180;
    const away = halfWidth + size * 0.2;
    // The point of the triangle looks down in its picture.
    return { ornament: LEAVES[(index * 2 + (side > 0 ? 0 : 1)) % LEAVES.length]!, x: x + Math.cos(across) * away, y: y + Math.sin(across) * away, width: size * LEAF_WIDTH, height: size, angle: heading + LEAF_LEAN * side + 90 };
  });
}

/** Small gold triangles on a thread, like the ones that fall over the feet of the woman in the painting. */
function hangingIvy(x: number, top: number, length: number, start: number): Placed[] {
  const count = Math.round(length / IVY.step);
  const swing = (y: number): number => x + 0.07 * Math.sin(y * 1.9 + x * 5);
  return Array.from({ length: count }, (_, index): Placed[] => {
    const y = top - index * IVY.step;
    const when = start * 0.4 + (index / count) * 0.6;
    const side = index % 2 ? 1 : -1;
    const lean = (Math.atan2(swing(y - IVY.step) - swing(y), IVY.step) * 180) / Math.PI;
    return [
      { ornament: "gold1", x: (swing(y) + swing(y - IVY.step)) / 2, y: y - IVY.step / 2, width: IVY.threadWidth, height: IVY.step * 1.04, angle: lean, start: when },
      { ornament: "goldTriangle", x: swing(y) + side * 0.12, y: y - 0.12, width: IVY.width, angle: side * 14, start: when },
    ];
  }).flat();
}

/** The ribbons that carry each kind of ornament: all of them must be there before it. */
export function carriersOf(layout: Layout): Partial<Record<DecorName, string[]>> {
  const { blocks, seal, moons, rings, redDisc, ovals, roses, falcon } = PLANS[layout];
  const names = (places: readonly (readonly [string, ...unknown[]])[]): string[] => places.map(([ribbon]) => ribbon);
  return { blocks: names([seal, ...blocks]), moons: names(moons), rings: names([redDisc, ...rings]), ovals: names(ovals), garland: names(roses), falcon: [falcon[0]] };
}
