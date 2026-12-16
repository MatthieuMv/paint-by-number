import { atlasTiles, loadIllustration, type Cutouts } from "../../scene/illustrationAtlas";
import type { SceneTools } from "../../scene/sceneModule";
import { PANEL_WIDTH } from "./card";

const cutouts = {
  tiles: [16, 16, 1754, 251],
  tower: [1810, 16, 185, 640],
  easel: [16, 292, 1276, 443],
  child: [1312, 292, 377, 479],
  house: [16, 800, 537, 554],
  pair: [580, 800, 570, 556],
  chimneys: [1180, 800, 613, 300],
  cat: [1180, 1130, 246, 345],
  star: [1456, 1130, 240, 303],
} as const satisfies Cutouts;

const washes = {
  dusk: ["#39405c", "#45304a"],
  night: ["#090725", [0.6, "#13204788"], "#152b4700"],
  roof: ["#08132900", "#080c20dc"],
  street: ["#10204300", "#10102ab0"],
} as const;

export const TILES: Cutouts = {
  ...atlasTiles(cutouts, washes),
  halo: [1730, 1160, 288, 288],
  plume: [16, 1400, 384, 352],
  swift: [432, 1400, 120, 80],
  thread: [600, 1400, 8, 8],
  speck: [690, 1400, 32, 32],
  unlit: [770, 1400, 88, 108],
  near: [900, 1400, 54, 78],
  far: [990, 1400, 38, 56],
};

// Darken actual window pixels so the texture and mullions survive the first few colors.
function windows(c: CanvasRenderingContext2D) {
  function pane(tile: string, building: "house" | "pair", dx: number, dy: number, width: number) {
    const [x, y, w, h] = TILES[tile]!;
    const [left, top, columns, rows] = cutouts[building];
    const scale = columns / width;
    c.drawImage(c.canvas, left + columns / 2 + dx * scale - w / 2, top + rows + dy * scale - h / 2, w, h, x, y, w, h);
    c.save();
    c.globalCompositeOperation = "multiply";
    c.fillStyle = "#31334ee3";
    c.fillRect(x, y, w, h);
    c.restore();
  }
  pane("unlit", "house", 41, -82, 316);
  pane("near", "pair", -39, -101, 287);
  pane("far", "pair", 97, -70, 287);
}

// Small marks are painted once. The thread uses short overlapping strips of gold.
function details(c: CanvasRenderingContext2D) {
  function mark(name: string, draw: () => void) {
    const [x, y] = TILES[name]!;
    c.save();
    c.translate(x, y);
    draw();
    c.restore();
  }
  mark("halo", () => {
    const glow = c.createRadialGradient(144, 144, 0, 144, 144, 144);
    glow.addColorStop(0, "#ffe892");
    glow.addColorStop(0.25, "#ffae3895");
    glow.addColorStop(1, "#f7751800");
    c.fillStyle = glow;
    c.fillRect(0, 0, 288, 288);
  });
  mark("thread", () => {
    // Keep gold in the translucent edges when the GPU filters a subpixel thread.
    c.fillStyle = "#ffe39f26";
    c.fillRect(-8, -8, 24, 24);
    c.fillStyle = "#ffe39f";
    c.fillRect(-8, 2, 24, 4);
  });
  mark("speck", () => {
    c.fillStyle = "#ffe6ac";
    c.beginPath();
    c.arc(16, 16, 15, 0, 2 * Math.PI);
    c.fill();
  });
  mark("swift", () => {
    c.scale(4, 4);
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(2, 5);
    c.quadraticCurveTo(11, 6, 14, 12);
    c.quadraticCurveTo(19, 6, 28, 8);
    c.strokeStyle = "#dbab66";
    c.lineWidth = 2.45;
    c.stroke();
    c.strokeStyle = "#10162b";
    c.lineWidth = 1.8;
    c.stroke();
  });
  mark("plume", () => {
    c.translate(36, 342);
    c.scale(3, 3);
    c.lineCap = "round";
    c.strokeStyle = "#f4d6ae29";
    for (let line = 0; line < 21; line++) {
      c.beginPath();
      c.lineWidth = 1 + line % 4;
      for (let i = 0; i <= 60; i++) {
        const t = i / 60;
        c.lineTo(t * t * (28 + line * 2.8) + 8 * Math.sin(9 * t + line / 9), -t * (63 + line * 1.8));
      }
      c.stroke();
    }
  });
}

export async function loadArtwork(tools: SceneTools) {
  const art = await loadIllustration(tools, PANEL_WIDTH, "sky", cutouts, washes, ["tiles"]);
  const c = (art.atlas.image as HTMLCanvasElement).getContext("2d")!;
  windows(c);
  details(c);
  return art;
}
