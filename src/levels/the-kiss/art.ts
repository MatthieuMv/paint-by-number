import { CanvasTexture, MirroredRepeatWrapping, type Texture } from "three";

export const IMAGES = [
  "sky",
  "bough",
  "leaves",
  "bells",
  "flowers",
  "trail",
  "blue",
  "olives",
  "moss",
  "shelf",
  "brush",
] as const;
type Pictures = Record<(typeof IMAGES)[number], Texture<HTMLImageElement>>;
export const WIDTH = 2048,
  HEIGHT = 1728;
// Keep gutters between the cutouts, including at the smaller mip levels.
const cutouts = {
  bough: [16, 16, 1240, 451],
  leaves: [1280, 16, 440, 378],
  bells: [1752, 16, 233, 369],
  flowers: [16, 496, 1630, 297],
  trail: [1680, 496, 208, 400],
  blue: [16, 820, 1340, 194],
  olives: [1384, 820, 278, 219],
  moss: [16, 1040, 1536, 154],
  shelf: [16, 1220, 1212, 131],
  brush: [1260, 1220, 585, 52],
} as const;

const strands = {
  loop: [109, 66, 1.6],
  arc: [113, 83, 2],
  echo: [75, 65, 1.2],
  garland: [91, 76, 1.6],
  swag: [98, 83, 1.6],
  inner: [67, 53, 1.2],
  drop: [0, 77, 1.6],
  thread: [0, 100, 2],
  long: [0, 124, 1.6],
} as const;
type Strand = keyof typeof strands;
export const TILES = {
  ...cutouts,
  moon: [1260, 1300, 160, 140],
  moonLeft: [1260, 1300, 80, 140],
  moonRight: [1340, 1300, 80, 140],
  halo: [1460, 1300, 160, 160],
  petal: [1650, 1300, 100, 70],
  link: [1776, 1300, 40, 60],
  narrow: [1840, 1300, 40, 60],
  clasp: [1910, 1300, 104, 72],
  pin: [1900, 1410, 36, 36],
  loop: [16, 1472, 238, 152],
  arc: [280, 1472, 246, 186],
  echo: [552, 1472, 170, 150],
  garland: [748, 1472, 202, 172],
  swag: [976, 1472, 216, 186],
  inner: [1216, 1472, 154, 126],
  drop: [1392, 1472, 20, 174],
  thread: [1440, 1472, 20, 220],
  long: [1660, 1440, 20, 268],
} as const;
export type Piece = keyof typeof TILES;

/** Bake the small gilded details once. All the moving pieces share a single texture. */
export function prepareArt(images: Pictures) {
  images.sky.wrapS = images.sky.wrapT = MirroredRepeatWrapping;
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const c = canvas.getContext("2d")!;
  function paint(name: Piece, scale: number, draw: () => void) {
    const [x, y, w, h] = TILES[name];
    c.save();
    c.translate(x + w / 2, y + h / 2);
    c.scale(scale, scale);
    draw();
    c.restore();
  }
  for (const name of Object.keys(cutouts) as (keyof typeof cutouts)[]) {
    const [x, y, width, height] = cutouts[name];
    if (name === "brush") {
      c.save();
      c.shadowColor = "#140802";
      c.shadowBlur = 9;
      c.shadowOffsetY = 6;
    }
    c.drawImage(images[name].image, x, y, width, height);
    if (name === "brush") c.restore();
  }
  function bead(x: number, y: number, size: number) {
    const gold = c.createRadialGradient(x - 0.32 * size, y - 0.39 * size, 0.08 * size, x, y, size);
    gold.addColorStop(0, "#fff8cb");
    gold.addColorStop(0.32, "#efc260");
    gold.addColorStop(0.78, "#966020");
    gold.addColorStop(1, "#573112");
    c.fillStyle = gold;
    c.beginPath();
    c.arc(x, y, size, 0, Math.PI * 2);
    c.fill();
  }
  paint("pin", 4, () => bead(0, 0, 3.8));
  paint("clasp", 4, () => {
    c.translate(0, 6);
    for (const angle of [-1.22, -0.62, 0, 0.62, 1.22]) {
      c.save();
      c.rotate(angle);
      c.scale(0.55, 1);
      bead(0, -6, 6);
      c.restore();
    }
    bead(0, -2, 4);
  });
  for (const name of ["link", "narrow"] as const)
    paint(name, 4, () => {
      c.beginPath();
      c.ellipse(0, 0, name === "link" ? 2.45 : 1.5, 4.69, 0.15, 0, Math.PI * 2);
      c.lineWidth = 2.7;
      c.strokeStyle = "#4a2b11";
      c.stroke();
      c.lineWidth = 1.6;
      c.strokeStyle = name === "link" ? "#cd953c" : "#f5cb6b";
      c.stroke();
      c.beginPath();
      c.ellipse(0, 0, 2, 4, 0, Math.PI, 4.53);
      c.strokeStyle = "#fff0b0";
      c.lineWidth = 0.85;
      c.stroke();
    });
  for (const key of Object.keys(strands) as Strand[])
    paint(key, 2, () => {
      const [span, drop, radius] = strands[key];
      c.translate(-span / 2, -drop / 2);
      const count = Math.ceil((span + drop * (span ? 2 : 1)) / 3);
      const y = (t: number) => drop * (span ? 4 * t * (1 - t) : t);
      c.beginPath();
      c.moveTo(0, 0);
      for (let index = 1; index <= count; index++) c.lineTo((span * index) / count, y(index / count));
      c.lineWidth = 0.87;
      c.strokeStyle = "#d49d43cc";
      c.stroke();
      for (let index = 0; index < count; index += 2)
        bead((span * index) / count, y(index / count), radius * (index % 6 ? 0.82 : 1.24));
      if (!span) bead(0, drop, 2.1 * radius);
    });
  paint("petal", 3, () => {
    const shade = c.createLinearGradient(0, -6, 0, 6);
    shade.addColorStop(0, "#f1cfe0");
    shade.addColorStop(0.44, "#975577");
    shade.addColorStop(1, "#503946");
    c.fillStyle = shade;
    c.beginPath();
    c.moveTo(12, 1);
    c.bezierCurveTo(1, -2, -6, -12, -12, -2);
    c.bezierCurveTo(-14, 7, -4, 7, 12, 1);
    c.fill();
  });
  paint("moon", 2, () => {
    const gold = c.createLinearGradient(-34, 0, 34, 14);
    gold.addColorStop(0, "#b77528");
    gold.addColorStop(0.38, "#ffdf84");
    gold.addColorStop(0.57, "#fff2b0");
    gold.addColorStop(1, "#e7a54c");
    c.beginPath();
    c.moveTo(-34, -18);
    c.bezierCurveTo(-23, 26, 23, 26, 34, -18);
    c.bezierCurveTo(25, 4, -21, 6, -34, -18);
    c.fillStyle = gold;
    c.fill();
    c.clip();
    c.globalAlpha = 0.11;
    c.globalCompositeOperation = "multiply";
    c.drawImage(images.sky.image, -40, -24, 160, 50);
  });
  paint("halo", 1, () => {
    const light = c.createRadialGradient(0, 0, 0, 0, 0, 76);
    light.addColorStop(0, "#ffc465");
    light.addColorStop(1, "#ffc46500");
    c.fillStyle = light;
    c.fillRect(-76, -76, 152, 152);
  });
  return { sky: images.sky, atlas: new CanvasTexture(canvas) };
}
