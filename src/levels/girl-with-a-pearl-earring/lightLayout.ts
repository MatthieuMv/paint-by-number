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

/** Reference pixels in the approved 1280 × 720 view. Keep the shelf fixed to the bottom of the painting. */
export function lightLayout(home: HomeView, paintingHeight: number) {
  const w = home.width / UNIT,
    h = home.height / UNIT;
  const mid = w / 2,
    side = mid - PANEL_WIDTH / 2;
  const top = (home.height / 2 + home.centerY - paintingHeight / 2) / UNIT;
  const bottom = top + paintingHeight / UNIT;
  const narrow = 1 - smooth((side - 88) / 100);
  const mix = (near: number, far: number) => far + (near - far) * narrow;
  const ledge = bottom + 1,
    sill = mix(top + 108, bottom - 117);
  const pearls = mix(w * 0.536, mid);
  const jug = mix(Math.min(70, pearls - 185), Math.max(27, Math.min(side - 95, side * 0.47)));
  const foot = mix(bottom + 237, bottom + 44);
  // Clear the velvet, then move the brushes past the strand before drawing it up.
  const hem = bottom + 186 - 114 * smooth((side - 86) / 52);
  const brushX = w * 0.53 + (Math.min(290, side + 78) - w * 0.03) * smooth((side - 88) / 66);
  const brushY = bottom + 98 - 20 * smooth((side - 151) / 79);
  const necklace = bottom + 143 - 60 * smooth((side - 141) / 47);
  const front = bottom + 266 - 155 * smooth((side - 98) / 98);
  const windowX = mix(-74, -45),
    velvetX = w - 110 - 98 * smooth((side - 142) / 64);
  const linenX = mix(-204, -61),
    linenY = mix(bottom + 257, bottom + 119);
  const project = (x: number, y: number, depth = 0) =>
    new Vector3((x - mid) * UNIT * (1 + depth), home.centerY + (h / 2 - y) * UNIT * (1 + depth), -home.distance * depth);
  const target = (x: number, y: number) => project(Math.max(12, Math.min(w - 12, x)), Math.max(16, Math.min(h - 16, y)));
  const targets: Record<Cue, Vector3> = {
    jamb: target(windowX + 136, sill - 221),
    glass: target(windowX + 101, sill - 195),
    sill: target(Math.min(side / 2, windowX + 100), sill - 34),
    shutter: target(windowX + 211, sill - 208),
    hinge: target(windowX + 177, sill - 172),
    panes: target(mid + 65, top / 2),
    grain: target(mid + 55, ledge + 50),
    bevel: target(mid, front - 4),
    linen: target(linenX + 230, linenY - 38),
    fold: target(linenX + 270, linenY - 57),
    jug: target(jug + 12, foot - 97),
    handle: target(jug - 55, foot - 122),
    lid: target(jug + 9, foot - 181),
    reflection: target(jug - 17, foot - 90),
    velvet: target(velvetX + 94, hem - 43),
    border: target(linenX + 261, linenY - 36),
    pins: target(mid - 82, ledge + 7),
    fineBrush: target(brushX - 56, brushY - 11),
    brush: target(brushX - 73, brushY + 9),
    thread: target(pearls - 49, necklace),
    pearls: target(pearls, necklace + 4),
    clasp: target(pearls + 107, necklace - 7),
    drop: target(pearls + 101, necklace + 9),
    morning: target(windowX + 100, sill - 214),
  };
  return {
    w,
    h,
    top,
    bottom,
    mid,
    front,
    ledge,
    sill,
    windowX,
    jug,
    foot,
    hem,
    velvetX,
    linenX,
    linenY,
    brushX,
    brushY,
    pearls,
    necklace,
    targets,
    project,
  };
}

export type Room = ReturnType<typeof lightLayout>;
