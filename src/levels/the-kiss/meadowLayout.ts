import { Vector3 } from "three";
import { PAINTING_WIDTH } from "../../config/paintingConfig";
import type { HomeView } from "../../scene/cameraRig";
import { PANEL_WIDTH } from "./card";
import type { MeadowElement } from "./elements";

export const UNIT = PAINTING_WIDTH / PANEL_WIDTH;
export function smooth(fraction: number) {
  const t = Math.max(0, Math.min(1, fraction));
  return t * t * (3 - 2 * t);
}

/** Reference pixels in the approved 1280 × 720 composition. */
export function meadowLayout(home: HomeView, height: number) {
  const w = home.width / UNIT,
    h = home.height / UNIT;
  const mid = w / 2,
    side = mid - PANEL_WIDTH / 2;
  const top = (home.height / 2 + home.centerY - height / 2) / UNIT,
    bottom = top + height / UNIT;
  const close = 1 - smooth((side - 48) / 256);
  const hook = Math.min(387, side - 22 + close * 61);
  const boughX = hook - 470,
    boughY = Math.max(-13, top * (0.32 + close * 0.035) - 36);
  const high = 1 - smooth((side - 112) / 232);
  const turf = bottom - 18 + 64 * high;
  const bridgeY = bottom + 29 + high * 25;
  const moonY = top * (0.48 + 0.135 * close);
  const end = mid + 24;
  const rise = (0.17 - 0.1 * high) * Math.min(1, 670 / end);
  function bank(east: boolean) {
    return {
      east,
      x: east ? w - end : end,
      y: turf + (east ? 9 : 0),
      outer: -Math.min(535, end * (east ? 0.79 : 0.7)),
      inner: -Math.min(331, end * (east ? 0.46 : 0.408)),
    };
  }
  const west = bank(false),
    east = bank(true);
  function target(x: number, y: number) {
    if (y >= top && y <= bottom && x > side && x < w - side) x = x < mid ? side - 10 : w - side + 10;
    return new Vector3(
      (Math.max(8, Math.min(w - 8, x)) - mid) * UNIT,
      home.centerY + (h / 2 - Math.max(8, Math.min(h - 8, y))) * UNIT,
      0,
    );
  }
  function onBank(edge: typeof west, x: number, y: number) {
    const dx = Math.cos(rise) * x - Math.sin(rise) * y;
    return target(edge.x + (edge.east ? -dx : dx), edge.y + Math.sin(rise) * x + Math.cos(rise) * y);
  }
  const targets: Record<MeadowElement, Vector3> = {
    moss: onBank(west, west.outer, 47),
    thread: onBank(west, west.outer, 106),
    wildflowers: onBank(west, west.outer, 4),
    ledge: onBank(east, east.outer, 46),
    bells: onBank(west, west.outer + 22, 92),
    bough: target(hook - 23, boughY + 70),
    eastFlowers: onBank(east, east.outer, 8),
    leaves: target(hook + 49, boughY + 16),
    ribbon: onBank(east, east.outer, 115),
    cornflowers: onBank(west, west.inner, 25),
    petals: target(mid + 154, bottom + 16),
    chains: onBank(west, west.inner, 120),
    eastBough: target(w - hook + 21, boughY + 74),
    olives: target(hook - 9, boughY + 71),
    joining: target(mid - 81, bridgeY + 54),
    branch: target(hook + 118, boughY + 48),
    highMeadow: onBank(east, east.inner, 18),
    crown: target(w - hook - 39, boughY + 35),
    wisteria: onBank(east, east.outer + 22, 96),
    lastBranch: target(w - hook - 113, boughY + 52),
    cascade: target(mid - 6 - 49 * (1 - high), bridgeY + 79),
    crescent: target(mid + 97, bridgeY + 75),
  };
  return {
    home,
    w,
    h,
    top,
    bottom,
    mid,
    side,
    hook,
    boughX,
    boughY,
    high,
    close,
    bridgeY,
    moonY,
    end,
    rise,
    west,
    east,
    targets,
  };
}
export type Meadow = ReturnType<typeof meadowLayout>;
