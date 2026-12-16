import { Vector3 } from "three";
import { PAINTING_WIDTH } from "../../config/paintingConfig";
import type { HomeView } from "../../scene/cameraRig";
import { PANEL_WIDTH } from "./card";
import type { VintageElement } from "./elements";

export const UNIT = PAINTING_WIDTH / PANEL_WIDTH;
type Point = readonly [x: number, y: number];
const targetLift: Partial<Record<VintageElement, number>> = { vine: 255, ewer: 120, wicker: 55, harvest: 110, leaves: 70, tendril: 92 };

/** All coordinates are in the approved study's reference pixels, measured from the top left. */
export function vintageLayout(home: HomeView, height: number) {
  const width = home.width / UNIT;
  const h = home.height / UNIT;
  const mid = width / 2;
  const left = mid - PANEL_WIDTH / 2;
  const right = mid + PANEL_WIDTH / 2;
  const top = (home.height / 2 + home.centerY - height / 2) / UNIT;
  const bottom = top + height / UNIT;
  const space = Math.min(1, Math.max(0, (left - 35) / 255));
  const wide = space * space * (3 - 2 * space);
  const mix = (phone: number, desktop: number) => phone + wide * (desktop - phone);
  const horizon = top + mix(-256, 197);
  const tower = mix(mid - 80, 218);
  const table = bottom + 94;
  const stem = mix(left - 53, mid - 470);
  const corner = mix(right + 1, mid + 473);
  const basket: Point = [mix(left - 17, mid - 354), table + mix(74, 5)];
  const jug: Point = [mix(right + 22, mid + 366), table + mix(85, 1)];
  const spill = table + mix(73, 28);
  const points: Record<VintageElement, Point> = {
    valley: [tower, horizon + 48],
    vine: [stem, table + 5],
    leaves: [stem + 36, table - 444],
    cypresses: [tower + 42, horizon],
    lowerLeaves: [stem + 35, table - 247],
    firstBunch: [stem + mix(39, 73), table - mix(449, 347) + 14],
    clouds: [tower - 66, horizon - 101],
    spray: [stem + mix(102, 142), table - mix(554, 499)],
    wicker: basket,
    basketLeaf: [basket[0] + 95, basket[1] + 9],
    secondBunch: [stem + mix(104, 133), table - mix(531, 430) + 15],
    fields: [mix(mid + 63, mid + 412), horizon + 122],
    harvest: basket,
    firstSpill: [mid - 49, spill + 19],
    crown: [stem + mix(162, 234), table - mix(622, 551)],
    ewer: jug,
    mist: [mix(mid + 136, mid + 396), horizon + 35],
    tendril: [corner, table - 492],
    lastBunch: [corner + 17, table - 408],
    lastSpill: [mid + 70, spill + 2],
    fallingLeaf: [jug[0] - 64, jug[1] + 34],
    distantSwallow: [mix(mid + 82, mid + 384), top + mix(-281, 120)],
    swallow: [mix(mid + 41, mid + 343), top + mix(-244, 156)],
  };

  // Sparks land on the visible part of a cropped object, never behind the portrait.
  function destination(name: VintageElement) {
    const [center, base] = points[name];
    const lift = targetLift[name] ?? 0;
    const y = Math.max(10, Math.min(h - 10, base - lift));
    let x = center;
    if (y >= top && y <= bottom && x > left && x < right) x = x < mid ? left - 12 : right + 12;
    x = Math.max(8, Math.min(width - 8, x));
    return new Vector3((x - mid) * UNIT, home.centerY + (h / 2 - y) * UNIT, 0);
  }
  return { home, width, h, mid, top, bottom, table, horizon, tower, points, destination };
}
export type Vintage = ReturnType<typeof vintageLayout>;
