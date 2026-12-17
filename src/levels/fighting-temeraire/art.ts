import { atlasTiles, loadIllustration, type Cutouts } from "../../scene/illustrationAtlas";
import type { SceneTools } from "../../scene/sceneModule";
import { PANEL_WIDTH } from "./card";

const cutouts = {
  dock: [16, 16, 1940, 206],
  trestle: [16, 248, 1500, 138],
  post: [16, 410, 355, 565],
  bell: [392, 410, 330, 562],
  lamp: [750, 410, 366, 568],
  sail: [1530, 410, 410, 492],
  coil: [16, 1000, 670, 301],
  gulls: [708, 1000, 480, 322],
  port: [1210, 1000, 608, 274],
  tender: [16, 1350, 455, 180],
} as const satisfies Cutouts;

const washes = {
  distance: ["#68544c00", "#503f37c4"],
  mist: ["#bbc0c1", [0.56, "#d4c3b4"], "#59636a"],
  boards: ["#2e181000", "#281914cc"],
} as const;

export const DOCK_WIDTH = 1750;
export const DOCK_HEIGHT = DOCK_WIDTH * cutouts.dock[3] / cutouts.dock[2];
export const LAMP_WIDTH = 130;
const SCALE = 3;
const reflections = {
  marks: [504, 1350, 1020, 174],
  gold: [1540, 1350, 270, 174],
  tide: [16, 1560, 540, 174],
  ripples: [578, 1560, 540, 174],
  wake: [1136, 1560, 900, 174],
} as const satisfies Cutouts;

export const TILES: Cutouts = {
  ...atlasTiles(cutouts, washes),
  ...reflections,
  hook: [1540, 248, 32, 96],
  litLamp: [1140, 410, 366, 568],
};

export type Reflection = keyof typeof reflections;
export function reflectionWidth(name: Reflection) {
  return reflections[name][2] / SCALE;
}

// Paint each group of brush marks once. The last two travel with the tender.
function paintWater(c: CanvasRenderingContext2D) {
  function glints(name: Reflection, count: number, alpha: number, color: string, spread: number) {
    const [left, top, width] = reflections[name];
    c.save();
    c.translate(left + width / 2, top + 4 * SCALE);
    c.scale(SCALE, SCALE);
    c.fillStyle = color;
    for (let i = 0; i < count; i++) {
      const t = i / count;
      const x = (Math.sin(i * 37) + 0.33 * Math.cos(i * 74)) * spread * (t + 0.36);
      c.globalAlpha = alpha * (0.54 + 0.35 * Math.cos(i * 17));
      c.beginPath();
      c.ellipse(x, t * 50, (4 + 7 * t) * alpha, 0.5 + t, 0.02, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }
  glints("marks", 36, 0.69, "#5b5452", 89);
  glints("tide", 45, 0.85, "#ffdfae", 43);
  glints("gold", 63, 1, "#fff0bd", 15);
  glints("ripples", 32, 0.77, "#f8e1c4", 43);
  glints("wake", 44, 1, "#fbe2bb", 73);
}

function paintBrass(c: CanvasRenderingContext2D) {
  const [x, y] = TILES.hook!;
  c.fillStyle = "#453227";
  c.fillRect(x, y, 32, 96);
  c.fillStyle = "#ce9056";
  c.fillRect(x + 4, y + 4, 8, 92);

  // Bake the bright wick into the lamp so its light stays inside the glass.
  const [left, top, width, height] = TILES.litLamp!;
  c.drawImage(c.canvas, ...cutouts.lamp, left, top, width, height);
  c.save();
  c.translate(left + width / 2, top + height);
  c.scale(width / LAMP_WIDTH, width / LAMP_WIDTH);
  c.translate(-3, -54);
  c.globalCompositeOperation = "screen";
  c.globalAlpha = 0.72;
  const flame = c.createRadialGradient(0, 0, 0, 0, 0, 33);
  flame.addColorStop(0, "#fff8cb");
  flame.addColorStop(0.35, "#ffb052a8");
  flame.addColorStop(1, "#ff8a2700");
  c.fillStyle = flame;
  c.fillRect(-33, -33, 66, 66);
  c.restore();
}

export async function loadMooring(tools: SceneTools) {
  const art = await loadIllustration(tools, PANEL_WIDTH, "estuary", cutouts, washes, ["dock"]);
  const canvas = art.atlas.image as HTMLCanvasElement;
  const context = canvas.getContext("2d")!;
  // Extend the last row into the gutter where two courses of boards meet.
  const [x, y, width, height] = cutouts.dock;
  context.drawImage(canvas, x, y + height - 1, width, 1, x, y + height, width, 9);
  paintWater(context);
  paintBrass(context);
  return art;
}
