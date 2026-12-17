import { Vector3 } from "three";
import { PAINTING_WIDTH } from "../../config/paintingConfig";
import type { HomeView } from "../../scene/cameraRig";
import { PANEL_WIDTH } from "./card";
import type { Cue } from "./elements";

export const UNIT = PAINTING_WIDTH / PANEL_WIDTH;
function smooth(t: number) {
  t = Math.max(0, Math.min(1, t));
  return t * t * (3 - 2 * t);
}

/** Keep the 1280 × 720 study's scale relative to the panel, including both jaws of the lift. */
export function loggiaLayout(home: HomeView, paintingHeight: number) {
  const w = home.width / UNIT,
    h = home.height / UNIT,
    mid = w / 2;
  const top = (home.height / 2 + home.centerY - paintingHeight / 2) / UNIT;
  const bottom = top + paintingHeight / UNIT,
    back = bottom + 47;
  const side = mid - PANEL_WIDTH / 2;
  const near = 1 - smooth((side - 95) / 165);
  const mix = (phone: number, wide: number) => wide + (phone - wide) * near;
  // Lift the crossing into the open air before moving the banks inwards.
  const up = 1 - smooth((side - 198) / 74);
  const crossing = top + 321 - up * 422;
  const river = mid + Math.min(342, Math.max(93, mid - 130));
  const road = mid - Math.min(404, Math.max(102, mid - 128));
  const lip = bottom + 146 + 78 * (1 - smooth((side - 174) / 115));
  const column = mix(-34, 17),
    base = back + 49 - 20 * near;
  const forward = 1 - smooth((side - 174) / 100);
  const scroll = mid + mix(87, Math.min(237, mid - 99)),
    scrollY = bottom + 105 + forward * 95;
  const herb = mix(mid - 104, Math.min(211, mid - 254)),
    herbY = bottom + 92 + forward * 102;
  const project = (x: number, y: number, depth = 0, out = new Vector3()) =>
    out.set((x - mid) * UNIT * (1 + depth), home.centerY + (h / 2 - y) * UNIT * (1 + depth), -home.distance * depth);
  // A stroke can continue behind the sitter. Bring the flying colour to its visible edge.
  function target(x: number, y: number) {
    if (y >= top && y <= bottom && x > side && x < w - side) x = x < mid ? side - 12 : w - side + 12;
    return project(Math.max(8, Math.min(w - 8, x)), Math.max(12, Math.min(h - 12, y)));
  }
  const targets: Record<Cue, Vector3> = {
    ridge: target(road + 64, crossing - 250),
    spring: target(river - 14, crossing - 107),
    pool: target(river, crossing - 36),
    bluff: target(road - 72, crossing - 212),
    fields: target(road + 121, crossing - 180),
    highRoad: target(road - 35, crossing - 117),
    hillside: target(road + 95, crossing - 79),
    lowerRoad: target(road - 42, crossing - 19),
    bank: target(river + 114, crossing - 81),
    bend: target(river + 5, crossing + 62),
    woods: target(road - 115, back - 91),
    scroll: target(scroll + 18, scrollY - 26),
    slope: target(road + 88, crossing + 117),
    leftBase: target(column + 58, base - 52),
    leftColumn: target(column + 51, top + 112),
    stem: target(herb - 43, herbY - 19),
    needles: target(herb, herbY - 27),
    crags: target(river + 108, crossing - 48),
    eastBank: target(w - column - 58, base - 52),
    rightColumn: target(w - column - 51, top + 112),
    piers: target(river - 35, crossing - 3),
    flowers: target(herb + 61, herbY - 17),
    bridge: target(river, crossing - 23),
  };
  return {
    w,
    h,
    mid,
    top,
    bottom,
    back,
    up,
    crossing,
    river,
    road,
    lip,
    column,
    base,
    scroll,
    scrollY,
    herb,
    herbY,
    project,
    targets,
  };
}
export type Loggia = ReturnType<typeof loggiaLayout>;
