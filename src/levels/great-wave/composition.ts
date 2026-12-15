import { Vector3 } from "three";
import { PAINTING_WIDTH } from "../../config/paintingConfig";
import type { HomeView } from "../../scene/cameraRig";
import { PAPER_WIDTH } from "./card";
import type { Reward } from "./elements";

export const IMAGES = [
  "bay", "beam", "deck", "clip", "child", "server", "tray", "cup", "rail", "curtain", "pine", "cape", "fuji", "sail", "plovers",
] as const;
export type ImageName = (typeof IMAGES)[number];

export const UNIT = PAINTING_WIDTH / PAPER_WIDTH;
const DEPTH = { air: 1.8, mountain: 1.25, cape: 0.84, boat: 0.55, pine: 0.32, rail: 0.09, floor: 0.04, timber: 0.008 };

export interface Piece {
  image: ImageName | "shadow" | "cord";
  x: number;
  y: number;
  height: number;
  depth: number;
  width?: number;
  repeat?: number;
  angle?: number;
  reward?: Reward;
  fromX?: number;
  fromY?: number;
  pivot?: number;
  alpha?: number;
}

/** Reference pixels measured from the top left. Compensate for perspective at the home camera. */
export function project(home: HomeView, x: number, y: number, depth: number): Vector3 {
  return new Vector3(
    (x * UNIT - home.width / 2) * (1 + depth),
    home.centerY + (home.height / 2 - y * UNIT) * (1 + depth),
    -home.distance * depth,
  );
}

function smooth(start: number, end: number, value: number) {
  const part = Math.max(0, Math.min(1, (value - start) / (end - start)));
  return part * part * (3 - 2 * part);
}

export function compose(home: HomeView, paintingHeight: number) {
  const w = home.width / UNIT, h = home.height / UNIT;
  const middle = (home.height / 2 + home.centerY) / UNIT;
  const top = middle - paintingHeight / (2 * UNIT);
  const bottom = 2 * middle - top;
  const side = (w - PAPER_WIDTH) / 2;
  const tucked = 1 - smooth(95, 197, side);
  const below = tucked * smooth(115, 270, h - bottom);
  const above = tucked * smooth(110, 255, top);
  const openFloor = bottom + 120 + Math.min(42, (h - bottom - 150) * 0.25);
  const lowFloor = bottom + 352 + Math.max(0, h - bottom - 440) * 0.18;
  // Lower the visitors past the weight before drawing their faces inwards.
  const feet = openFloor + Math.min(1, below * 2.2) * (lowFloor - openFloor);
  const edge = Math.min(side - 99, side * 0.65);
  const child = edge + smooth(0.45, 1, below) * (w * 0.215 - edge);
  const serverEdge = Math.min(side - 144, side * 0.52);
  const server = w - serverEdge + smooth(0.45, 1, below) * (serverEdge - w * 0.215);
  const floor = feet - 74, tray = server - 194, tea = feet - 15;
  const horizon = top + 208 - above * (208 + Math.max(72, top * 0.37));
  const mountain = w - Math.min(200, Math.max(109, side * 0.55)) - smooth(0.5, 1, above) * (w * 0.31 - 109);
  const sky = Math.max(113, horizon - 125);
  const birds = Math.min(w - 76, mountain + 87 - above * 35);
  const sail = Math.min(w - 43, mountain + 101), boatY = horizon + 47 + above * 17;
  const curtain = 18 - 24 * tucked + 117.5;
  const pieces: Piece[] = [];
  const targets = new Map<Reward, Vector3>();
  function aim(name: Reward, x: number, y: number, depth: number) {
    targets.set(name, project(home, x, y, depth));
  }
  function add(image: Piece["image"], x: number, y: number, height: number, depth: number, extra: Partial<Piece> = {}) {
    pieces.push({ image, x, y, height, depth, ...extra });
    if (extra.reward) aim(extra.reward, x, y - height * (0.65 - (extra.pivot ?? 0)), depth);
  }
  const { air, cape, boat, pine, rail, timber } = DEPTH;
  // Overscan keeps the ends of the beams and the floor outside the title camera.
  add("bay", w / 2, horizon, h * 4, air, { width: w * 3, pivot: 0.5 });
  aim("water", sail, horizon + 38, air);
  aim("sky", birds, sky, air);
  add("fuji", mountain, horizon + 2, 88, DEPTH.mountain, { reward: "fuji", fromY: 23, alpha: 0.84 });
  add("cape", 124, horizon + 119, 150, cape, { reward: "cape", fromX: -46 });
  add("pine", 137, horizon + 16, 155, pine, { reward: "pine", fromX: -70 });
  add("sail", sail, boatY, 41, boat, { reward: "sail", fromX: -66 });
  add("sail", sail - 109, boatY - 16, 23, boat, { reward: "flotilla", fromX: -73 });
  add("sail", sail - 62, boatY - 14, 27, boat, { reward: "flotilla", fromX: -50 });
  add("plovers", birds, sky, 44, boat, { reward: "plovers", fromX: -115 });
  add("plovers", birds - 116, sky + 15, 27, boat, { reward: "bow", fromX: -90, angle: 0.33 });
  add("rail", w / 2, floor + 3, 137, rail, { width: w * 3, repeat: 137, reward: "rail", fromY: 40 });
  aim("rail", 55, floor - 120, rail);
  add("deck", w / 2, floor, h * 2, DEPTH.floor, { width: w * 3, repeat: 178, pivot: 1 });
  add("beam", 14, floor + 10, 32, timber, { width: (floor + 10) * 2, repeat: 32, angle: Math.PI / 2, pivot: 0.5 });
  add("beam", w / 2, 44, h, timber, { width: w * 3, repeat: 45 });
  add("curtain", curtain, 41, 198, timber, { reward: "curtain", pivot: 1 });
  aim("rod", curtain, 45, timber);
  aim("breeze", curtain - 60, 170, timber);
  add("shadow", child - 7, feet - 7, 16, DEPTH.floor, { width: 170, pivot: 0.5, reward: "child", fromX: -97 });
  add("child", child, feet, 310, DEPTH.floor, { reward: "child", fromX: -97 });
  aim("lean", child + 52, feet - 254, DEPTH.floor);
  add("shadow", server + 9, feet - 5, 22, DEPTH.floor, { width: 302, pivot: 0.5, reward: "server", fromX: 128 });
  add("server", server, feet, 315, DEPTH.floor, { reward: "server", fromX: 128 });
  aim("look", server - 40, feet - 253, DEPTH.floor);
  add("shadow", tray, tea - 7, 26, DEPTH.floor, { width: 156, pivot: 0.5, reward: "tray", fromX: 48 });
  add("tray", tray, tea, 54, DEPTH.floor, { reward: "tray", fromX: 48 });
  add("cup", tray + 9, tea - 37, 32, DEPTH.floor, { reward: "tea", fromY: -22 });
  add("cup", tray - 32, tea - 24, 32, DEPTH.floor, { reward: "tea", fromY: -18 });
  add("cup", tray + 24, tea - 18, 32, DEPTH.floor, { reward: "bowl", fromY: -22 });
  add("beam", w / 2, bottom + 18, 19, 0, { width: PAPER_WIDTH + 18 });
  for (const x of [side + 67, w - side - 67]) {
    add("cord", x, top - 19, top - 33, 0, { width: 3.2 });
    for (const y of [15, 41, top - 25]) add("cord", x, y, 7, 0, { width: 7, pivot: 0.5 });
    add("clip", x, top + 7, 40, -0.0001);
  }
  return { pieces, targets, horizon };
}
