import type { OrnamentName, Placed } from "./ornaments";
import type { Trees } from "./trees";
import type { Layout, Placer } from "./treePlan";

/** What hangs, sits or is set in the two trees, and what stands in the meadow. Nothing floats, except butterflies. */
export type DecorName =
  | "blocks" | "seal" | "falcon" | "eyes" | "moons"
  | "rings" | "redDisc" | "butterflies" | "ovals" | "garland"
  | "bells" | "roseBush" | "violetBush" | "stars" | "daisies" | "ivy"; // prettier-ignore

/** Ornaments of the meadow stand between its two sheets, so the grass in front hides their feet. Ivy hangs over the edge. */
export const DECOR_SHEETS: Record<DecorName, "trees" | "meadow" | "edge"> = {
  blocks: "trees", seal: "trees", falcon: "trees", eyes: "trees", moons: "trees",
  rings: "trees", redDisc: "trees", butterflies: "trees", ovals: "trees", garland: "trees",
  bells: "meadow", roseBush: "meadow", violetBush: "meadow", stars: "meadow", daisies: "meadow", ivy: "edge",
}; // prettier-ignore

/** Ribbon, share of its length, ornament, width compared to the ribbon, and distance from its middle line in half widths. */
type Inlay = readonly [string, number, OrnamentName, number, number?];
/** x, y of the flower, its width, the height of its foot, and its lean in degrees. */
type Flower = readonly [OrnamentName, number, number, number, number, number?];

interface DecorPlan {
  blocks: readonly Inlay[];
  seal: Inlay;
  eyes: readonly (readonly [string, number, number])[];
  moons: readonly Inlay[];
  rings: readonly Inlay[];
  redDisc: Inlay;
  ovals: readonly (readonly [string, OrnamentName, number])[];
  garland: readonly (readonly [OrnamentName, number, number])[];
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
    blocks: [["hisTrunk", 0.125, "block5", 0.52, -0.3], ["hisTrunk", 0.128, "block2", 0.22, 0.45], ["hisTrunk", 0.158, "block1", 0.42, 0.3], ["hisTrunk", 0.162, "silver1", 0.3, -0.4], ["hisTrunk", 0.19, "block6", 0.62], ["hisTrunk", 0.22, "gold1", 0.5], ["hisTrunk", 0.243, "block4", 0.72], ["hisLow", 0.12, "block3", 0.8], ["hisLow", 0.2, "silver2", 0.8], ["hisLow", 0.27, "block2", 0.8], ["hisBud", 0.12, "block7", 0.8], ["hisBud", 0.24, "block3", 0.9], ["hisTrunk", 0.29, "block2", 0.85], ["hisTrunk", 0.33, "silver1", 1]],
    seal: ["hisTrunk", 0.075, "seal", 0.88],
    eyes: [["hisLow", 0.34, 0.98], ["hisArm", 0.31, 1.0], ["hisCrownLeaf", 0.28, 0.85], ["hisCrownTwig", 0.3, 0.8]],
    moons: [["hisArm", 0.5, "moonBlack", 1.45], ["hisArm", 0.57, "moonWhite", 1.45], ["hisArm", 0.64, "moonBlack", 1.5], ["hisArm", 0.71, "moonWhite", 1.5], ["hisArm", 0.78, "moonBlack", 1.6], ["hisArm", 0.85, "moonWhite", 1.6]],
    rings: [["herTrunk", 0.14, "ring2", 0.36, -0.35], ["herTrunk", 0.155, "ring5", 0.3, 0.4], ["herTrunk", 0.178, "ring3", 0.42, 0.1], ["herTrunk", 0.205, "ring6", 0.5, -0.15], ["herTrunk", 0.235, "ring8", 0.6], ["herTrunk", 0.262, "ring4", 0.6], ["herLow", 0.14, "ring7", 0.95], ["herLow", 0.24, "ring1", 0.95], ["herBud", 0.1, "ring4", 0.95], ["herBud", 0.2, "ring5", 1], ["herCrown", 0.1, "ring1", 0.9], ["herCrown", 0.17, "ring2", 0.95], ["herCrown", 0.24, "ring3", 1], ["herTrunk", 0.32, "ring7", 0.95]],
    redDisc: ["herTrunk", 0.095, "redDisc", 0.8],
    ovals: [["herTrunk", "oval1", 1.25], ["herCrown", "oval2", 1.05], ["herLow", "oval3", 0.85], ["herBud", "oval3", 0.72], ["herCrownTwig", "oval1", 0.8]],
    garland: [["leaf1", 0.3, 0.5], ["leaf2", 0.355, 0.5], ["rose1", 0.41, 0.46], ["leaf3", 0.465, 0.5], ["leaf4", 0.52, 0.5], ["leaf5", 0.575, 0.48], ["rose3", 0.63, 0.46], ["leaf6", 0.685, 0.48], ["leaf2", 0.74, 0.48], ["leaf3", 0.795, 0.46], ["rose2", 0.85, 0.42], ["leaf1", 0.905, 0.44]],
    falcon: ["hisArm", 0.2, 2.5],
    butterflies: [["butterflyBlue", 6.05, 4.55, 0.95, 12], ["butterflyRed", 13.2, 2.95, 0.9, -8], ["butterflyBlack", 9.6, 6.5, 0.95, 10], ["butterflyRed", 6.3, -3.2, 0.7, 24]],
    bells: [["bell1", -7.85, -4.75, 0.9, -7.4], ["bell3", -6.95, -4.35, 1.0, -7.4], ["bell2", -6.05, -5.05, 0.92, -7.5], ["bell5", -8.35, -5.95, 0.86, -7.6], ["bell4", -7.25, -5.95, 0.92, -7.7], ["bell3", -6.15, -6.35, 0.86, -7.7]],
    stars: [["star1", -12.75, -5.0, 1.3, -7.4], ["star2", -11.6, -5.75, 1.2, -7.6], ["star4", -13.35, -6.4, 1.2, -7.7], ["star2", -4.3, -6.1, 1.0, -7.6], ["star4", 4.2, -6.15, 1.0, -7.6]],
    daisies: [["daisy1", 6.2, -5.45, 0.95, -7.5], ["daisy3", 7.1, -6.1, 0.78, -7.6], ["daisy2", 7.75, -5.25, 0.92, -7.5], ["daisy4", 5.75, -6.45, 0.76, -7.7]],
    roseBush: [-11.3, -7.45, 2.4], violetBush: [8.45, -7.45, 1.9],
    ivy: [[9.9, -6.3, 2], [10.35, -5.95, 2.9], [10.75, -5.8, 3.4], [11.1, -5.85, 4], [11.45, -6.0, 3.6], [11.75, -6.3, 2.6]],
  },
  portrait: {
    blocks: [["hisTrunk", 0.095, "block5", 0.5, -0.3], ["hisTrunk", 0.1, "block2", 0.2, 0.45], ["hisTrunk", 0.13, "block6", 0.5, 0.2], ["hisTrunk", 0.16, "block1", 0.5], ["hisTrunk", 0.2, "block4", 0.6], ["hisTrunk", 0.25, "silver1", 0.6], ["hisTrunk", 0.3, "block5", 0.7], ["hisTrunk", 0.35, "block7", 0.7], ["hisTrunk", 0.475, "block2", 0.9], ["hisTrunk", 0.505, "silver2", 0.95], ["hisTrunk", 0.535, "block3", 1.1], ["hisTrunk", 0.575, "gold1", 1], ["hisTrunk", 0.61, "block2", 1]],
    seal: ["hisTrunk", 0.056, "seal", 0.84],
    eyes: [["hisArm", 0.31, 0.78], ["hisCrown", 0.36, 0.62], ["hisLow", 0.3, 0.85], ["hisRoot", 0.3, 0.95]],
    moons: [["hisArm", 0.44, "moonBlack", 1.7], ["hisArm", 0.53, "moonWhite", 1.7], ["hisArm", 0.62, "moonBlack", 1.8], ["hisArm", 0.71, "moonWhite", 1.8], ["hisArm", 0.8, "moonBlack", 1.9]],
    rings: [["herTrunk", 0.095, "ring2", 0.38, -0.35], ["herTrunk", 0.11, "ring5", 0.32, 0.4], ["herTrunk", 0.135, "ring3", 0.45], ["herTrunk", 0.17, "ring6", 0.55], ["herTrunk", 0.22, "ring8", 0.6], ["herTrunk", 0.28, "ring4", 0.6], ["herTrunk", 0.34, "ring7", 0.7], ["herTrunk", 0.5, "ring1", 1], ["herTrunk", 0.535, "ring2", 1.05], ["herTrunk", 0.57, "ring5", 1.1], ["herTrunk", 0.605, "ring3", 1.1]],
    redDisc: ["herTrunk", 0.058, "redDisc", 0.76],
    ovals: [["herTrunk", "oval1", 0.95], ["herCrownTwig", "oval3", 0.48], ["herCrown", "oval3", 0.6], ["herLow", "oval1", 0.7], ["herRoot", "oval2", 0.8]],
    garland: [["leaf2", 0.22, 0.4], ["leaf3", 0.31, 0.4], ["rose1", 0.4, 0.4], ["leaf4", 0.49, 0.42], ["leaf5", 0.58, 0.42], ["rose3", 0.67, 0.38], ["leaf6", 0.76, 0.4], ["leaf1", 0.85, 0.38]],
    falcon: ["hisTrunk", "top", 2.05, 0.8],
    butterflies: [["butterflyBlue", 1.35, 9.75, 0.75, 12], ["butterflyRed", 4.95, 8.05, 0.62, -6], ["butterflyBlack", 2.2, 10.5, 0.62, -10]],
    bells: [["bell1", -2.6, -6.2, 0.84, -8.2], ["bell3", -1.7, -5.95, 0.9, -8.2], ["bell2", -0.85, -6.4, 0.84, -8.3], ["bell5", -2.1, -7.2, 0.8, -8.4], ["bell4", -1.15, -7.3, 0.84, -8.5]],
    stars: [["star1", -4.7, -7.5, 0.95, -9], ["star2", -0.1, -7.2, 0.95, -9], ["star4", 0.75, -6.35, 0.9, -9.2]],
    daisies: [["daisy1", 1.7, -6.05, 0.84, -8.2], ["daisy3", 2.6, -6.35, 0.66, -8.2], ["daisy4", 1.1, -7.15, 0.64, -8.4], ["daisy2", 2.15, -7.0, 0.78, -8.5]],
    roseBush: [0.35, -8.1, 1.6], violetBush: [1.85, -8.25, 1.2],
    ivy: [[4.2, -6.75, 2.2], [4.5, -6.3, 3.2], [4.8, -6.05, 4], [5.1, -6.1, 4.3], [5.4, -6.4, 3.6]],
  },
};

const IVY = { step: 0.34, width: 0.27, threadWidth: 0.05 };
const STEM_WIDTH = 0.075;
/** How deep something sits into the branch that carries it, as a share of its height. */
const SEAT = 0.06;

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
    return [
      { ornament: "stem", x: place.x, y: y - stemHeight / 2, width: STEM_WIDTH, height: stemHeight, angle: lean, start },
      { ornament, x: place.x, y, width: width * fit, angle: lean + (index % 2 ? 5 : -4), start },
    ];
  };

  const [falconRibbon, falconShare, falconHeight, aside = 0] = plan.falcon;
  const perch = falconShare === "top" ? trees.topOf(falconRibbon) : trees.at(falconRibbon, falconShare);
  const falconTall = falconHeight * fit;

  return {
    blocks: plan.blocks.map(inlay),
    seal: [inlay(plan.seal)],
    rings: plan.rings.map(inlay),
    redDisc: [inlay(plan.redDisc)],
    moons: plan.moons.map(inlay).map((moon) => ({ ...moon, angle: 0 })),
    eyes: plan.eyes.map(([ribbon, share, size]) => {
      const { x, y, halfWidth } = trees.at(ribbon, share);
      const height = size * fit * 0.71;
      return { ornament: "eye", x, y: y + halfWidth + height * (0.5 - SEAT), width: size * fit };
    }),
    // Her spirals wind around an eye.
    ovals: plan.ovals.map(([ribbon, ornament, size]) => {
      const { x, y } = trees.at(ribbon, 1);
      return { ornament, x, y, width: size * fit };
    }),
    garland: plan.garland.map(([ornament, share, size]) => {
      const { x, y, halfWidth } = trees.at("herArm", share);
      const height = size * fit;
      return { ornament, x, y: y - halfWidth - height * (0.5 - SEAT), width: height * (ornament.startsWith("rose") ? 1 : 1.02) };
    }),
    falcon: [{ ornament: "falcon", x: perch.x + aside * fit, y: perch.y + falconTall * (falconShare === "top" ? 0.28 : 0.36), width: falconTall * 0.321, isMirrored: true }],
    butterflies: plan.butterflies.map(([ornament, x, y, size, angle]) => ({ ornament, ...point(x, y), width: size * fit, angle, flutters: true })),
    bells: plan.bells.flatMap(flower),
    stars: plan.stars.flatMap(flower),
    daisies: plan.daisies.flatMap(flower),
    roseBush: [{ ornament: "roseBush", x: point(plan.roseBush[0], 0).x, y: plan.roseBush[1] + plan.roseBush[2] * 0.42, width: plan.roseBush[2] }],
    violetBush: [{ ornament: "violetBush", x: point(plan.violetBush[0], 0).x, y: plan.violetBush[1] + plan.violetBush[2] * 0.5, width: plan.violetBush[2] }],
    ivy: plan.ivy.flatMap(([x, top, length], thread) => hangingIvy(point(x, 0).x, top, length, thread / plan.ivy.length)),
  };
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
