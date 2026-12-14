import { Vector3 } from "three";
import { CYPRESS as design, type CypressImage } from "../../config/cypressConfig";
import { PAINTING_WIDTH } from "../../config/paintingConfig";
import type { HomeView } from "../../scene/cameraRig";
import type { Reward } from "./elements";

export const PAPER_WIDTH = design.paperHeight * design.aspect;
export const UNIT = PAINTING_WIDTH / PAPER_WIDTH;
const PAPER_TOP = design.paperCenter - design.paperHeight / 2;
const PAPER_BOTTOM = PAPER_TOP + design.paperHeight;
const LEDGE = PAPER_WIDTH * design.shelfShare;
const OPEN_MARGIN = (design.width - PAPER_WIDTH) / 2;
const CLOSED_MARGIN = PAPER_WIDTH * 0.03 / 0.94;

function smooth(value: number): number {
  const part = Math.max(0, Math.min(1, value));
  return part * part * (3 - 2 * part);
}

export interface Piece {
  image: CypressImage | "glow";
  depth: number;
  x: number;
  y: number;
  height: number;
  width?: number;
  /** Most objects turn about their feet. Lights turn about their centers. */
  pivot?: number;
  angle?: number;
  reward?: Reward;
  crop?: [number, number, number, number];
  tint?: number;
  opacity?: number;
  effect?: "flicker" | "shade";
}

/** Preserve the projected size at home while allowing real parallax with the camera. */
export function project(home: HomeView, x: number, y: number, depth: number): Vector3 {
  const apparentY = (design.paperCenter - y) * UNIT;
  return new Vector3(
    (x * UNIT - home.width / 2) * (1 + depth),
    home.centerY + (apparentY - home.centerY) * (1 + depth),
    -home.distance * depth,
  );
}

/** Compose in reference pixels. Only positions respond to the space around the board. */
export function compose(home: HomeView) {
  const { height, depth, flowerHeight: flower, chairHeight: chair, villageHeight: village } = design;
  const width = home.width / UNIT;
  const middle = width / 2;
  const margin = middle - PAPER_WIDTH / 2;
  const closed = 1 - smooth((margin - CLOSED_MARGIN) / (OPEN_MARGIN - CLOSED_MARGIN));
  const place = (close: number, open: number) => open + closed * (close - open);
  // A short landscape phone also reserves room for its controls. Only lift the
  // village into the sky when there's actually a tall band above the paper.
  const extra = Math.max(0, (home.height / UNIT - height) / 2) * closed;
  const high = smooth(extra / PAPER_TOP);
  const field = design.hedge - high * design.hillRise;
  const skyBand = PAPER_TOP + extra;
  const coilX = Math.min(place(0.36 * width, 0.162 * width), design.width * 0.162);
  const coilY = place(PAPER_TOP * 0.488, height * 0.237) - extra * 0.56;
  const skyY = Math.max(field - design.skyHeight, Math.min(-extra, coilY - design.skyHeight * 0.35));
  const treeBase = 0.831 * height - Math.min(extra * 0.88, 311);
  const treeX = place(44, margin * 0.39);
  const pieces: Piece[] = [];
  const targets = new Map<Reward, Vector3>();
  function target(reward: Reward, x: number, y: number, distance: number) {
    targets.set(reward, project(home, x, y, distance));
  }
  function glow(x: number, y: number, radiusX: number, radiusY: number, distance: number, tint: number, opacity: number, reward?: Reward, effect?: Piece["effect"]) {
    pieces.push({ image: "glow", x, y, width: radiusX * 2, height: radiusY * 2, depth: distance, pivot: 0.5, tint, opacity, reward, effect });
  }
  function object(image: CypressImage, reward: Reward, x: number, y: number, size: number, distance: number, angle = 0) {
    pieces.push({ image, reward, x, y, height: size, depth: distance, angle });
    target(reward, x, y - size * 0.7, distance);
  }
  function light(reward: Reward, x: number, down: number, fraction: number) {
    const size = design.moonHeight * fraction;
    const y = down - extra;
    glow(x, y, size * 0.85, size * 0.85, depth.lights, 0xffde77, 0.68, reward);
    pieces.push({ image: reward === "moon" ? "moon" : "star", x, y, height: size, pivot: 0.5, depth: depth.lights, reward });
    target(reward, x, y, depth.lights);
  }

  light("eveningStar", place(width * 0.612, width * 0.294), place(Math.max(34, skyBand * 0.152), height * 0.054), 0.52);
  light("westStar", place(width * 0.184, width * 0.032), place(skyBand * 0.31, height * 0.47), 0.68);
  light("eastStar", place(width * 0.415, width * 0.764), place(skyBand * 0.48, height * 0.37), 0.42);
  light("constellation", place(width * 0.314, width * 0.205), place(skyBand * 0.745, height * 0.403), 0.36);
  light("constellation", place(width * 0.232, width * 0.234), place(skyBand * 0.675, height * 0.355), 0.23);
  light("highStar", place(width * 0.922, width * 0.951), place(150 + 0.17 * extra, height * 0.35), 0.53);
  light("lastStar", place(width * 0.336, width * 0.686), place(Math.max(24, skyBand * 0.13), height * 0.078), 0.37);
  light("moon", place(width - 76 - high * 48, width * 0.894), place(skyBand * 0.31 + 24, height * 0.196), 1);

  const steeple = place(width - Math.min(92, margin * 0.46) - high * 83, 0.91 * width);
  const villageBase = field + 0.021 * height;
  object("village", "village", steeple - village * 0.65, villageBase, village, depth.land);
  target("village", steeple, villageBase - village * 0.7, depth.land);
  const windowY = villageBase - village * 0.36;
  glow(steeple + 0.01 * village, windowY, village * 0.18, village * 0.23, depth.land, 0xffbd48, 0.9, "steeple");
  target("steeple", steeple, windowY, depth.land);
  const hayX = place(176, margin * 0.81);
  // On a tall phone the sheet hides most of the stack. Catch its first light
  // on the ridge as well, until the taller branches shade it.
  glow(hayX, field - 19, 110, 75, depth.land, 0xffc054, 0.26, "hay", "shade");
  glow(hayX, field + 39, 78, 13, depth.land, 0x020918, 0.9, "hay");
  object("hay", "hay", hayX, field + height * 0.059, height * 0.108, depth.land);
  glow(treeX, treeBase - 21, 223, 70, depth.tree, 0x020918, 0.9, "sapling");
  object("cypress", "sapling", treeX, treeBase, design.treeHeight, depth.tree);
  target("sapling", treeX, treeBase - design.treeHeight * 0.27, depth.tree);
  target("branches", treeX, treeBase - design.treeHeight * 0.48, depth.tree);
  target("crown", treeX, treeBase - design.treeHeight * 0.76, depth.tree);
  target("tip", treeX, treeBase - design.treeHeight * 0.97, depth.tree);

  const seatX = place(width - 38 - high * 25, width - margin * 0.613);
  const seatY = place(736 + Math.min(extra * 0.24, 46), 0.94 * height);
  const near = height + Math.min(146, extra * 0.55);
  object("wheat", "wheat", place(214, margin * 0.35), near - height * 0.06, flower * 0.79, depth.chair, -0.26);
  object("poppies", "poppies", place(width - 174, 0.943 * width), near - height * 0.055 + high * 15, flower * 0.86, depth.chair, 0.13 - high * 0.45);
  object("wheat", "eastWheat", width, near - height * 0.034, flower * 1.1, depth.chair, -0.28);
  glow(seatX, seatY - 7, 107, 26, depth.chair, 0x020918, 0.9, "chair");
  object("chair", "chair", seatX, seatY, chair, depth.chair);
  object("iris", "irises", place(55, margin * 0.672), near + height * 0.012 + place(53, 0) - high * 39, flower * 0.955, depth.flowers, -0.15);

  // The only join is behind the opaque sheet. Clamp, shelf, legs and lamp are rigid.
  const scale = LEDGE / 1060;
  const shelfY = PAPER_BOTTOM - 793 * scale;
  const postY = PAPER_TOP - 178 * scale;
  const feet = shelfY + 1189 * scale;
  const lampHeight = (height - PAPER_BOTTOM) * 0.665;
  const lampX = middle - LEDGE * 0.47;
  const lampY = PAPER_BOTTOM + 48 * scale + lampHeight * 0.58;
  glow(lampX, lampY, lampHeight, lampHeight, depth.stand, 0xffa402, 0.74, undefined, "flicker");
  glow(middle, feet - 5, LEDGE * 0.6, 48, depth.stand, 0x011126, 0.55);
  for (const offset of [-368, 0, 364]) {
    const foot = middle + offset * scale;
    glow(foot + 25, feet, 116, 20, depth.stand, 0x010818, 0.68);
    glow(foot, feet, 43, 9, depth.stand, 0x010819, 0.92);
  }
  function stand(start: number, end: number, origin: number) {
    pieces.push({ image: "stand", x: middle, y: origin + end * scale, height: (end - start) * scale, width: LEDGE, depth: depth.stand, crop: [0, 1 - end / 1199, 1, (end - start) / 1199] });
  }
  stand(0, 400, postY);
  stand(600, 1199, shelfY);
  glow(lampX, lampY, lampHeight * 0.72, lampHeight * 0.75, depth.stand, 0xff9d02, 0.69, undefined, "flicker");
  pieces.push({ image: "lantern", x: lampX, y: lampY, height: lampHeight, depth: depth.stand, pivot: 0.37 });
  glow(lampX, lampY, lampHeight * 0.29, lampHeight * 0.31, depth.stand, 0xffed86, 0.9, undefined, "flicker");

  object("poppies", "path", place(17, margin * 0.235), near + height * 0.005 + high * 134, 0.8 * flower, depth.flowers, -0.3);
  object("iris", "violets", place(130, margin * 0.81), near + height * 0.01 + place(44, 0) - high * 50, flower * 0.765, depth.flowers, 0.33);
  object("wheat", "litWheat", lampX + LEDGE * 0.151, height * 1.038 + extra - high * 58, flower * 0.74, depth.flowers, -0.16 - high * 0.32);
  object("wheat", "straw", seatX + chair * 0.25, height * 1.034 + extra - high * 67, flower * 0.84, depth.flowers, -0.25);
  object("poppies", "redFlowers", seatX - chair * 0.34, near + height * 0.06 + high * 33, flower * 0.785, depth.flowers, 0.24);
  object("wheat", "gust", middle + 0.05 * width - high * 46, height * 1.054 + extra - high * 26, flower * 0.76, depth.flowers, 0.08 + high * 0.28);

  target("gold", middle - width * 0.28, near - 46, depth.land);
  target("blue", middle, -extra + 32, depth.sky);
  target("wind", coilX, coilY, depth.sky);
  target("spiral", coilX, coilY, depth.sky);
  target("moonlight", middle, near - 58, depth.land);
  return { pieces, targets, field, coilX, coilY, skyY, extra };
}
