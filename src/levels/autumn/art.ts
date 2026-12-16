import { CanvasTexture, MirroredRepeatWrapping, type Texture } from "three";
import type { Tile } from "../../scene/spriteLayer";

export const WIDTH = 2048;
export const HEIGHT = 1680;

// Native WebP dimensions with gutters for the smaller mip levels.
const cutouts = {
  arch: [16, 16, 683, 922],
  vine: [732, 16, 465, 931],
  spray: [1228, 16, 455, 455],
  ewer: [1710, 16, 306, 523],
  knot: [1228, 500, 400, 248],
  grapes: [1670, 566, 350, 484],
  stand: [16, 975, 875, 245],
  basket: [920, 978, 470, 325],
  empty: [1430, 1080, 460, 253],
  leaf: [16, 1252, 350, 228],
  loose: [400, 1252, 240, 133],
  swallow: [680, 1252, 164, 177],
  sill: [16, 1515, 1765, 139],
} as const satisfies Record<string, Tile>;

const names = Object.keys(cutouts) as (keyof typeof cutouts)[];
export const IMAGES = ["vista", ...names] as const;
export type Pictures = Record<(typeof IMAGES)[number], Texture<HTMLImageElement>>;
export const TILES = {
  ...cutouts,
  shade: [950, 1335, 256, 128],
  panelShadow: [1230, 1330, 138, 158],
  tableEdge: [1820, 1390, 128, 256],
  base: [1440, 1364, 288, 104],
} as const;
export type Piece = keyof typeof TILES;

export function prepareArt(images: Pictures) {
  images.vista.wrapS = images.vista.wrapT = MirroredRepeatWrapping;
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext("2d")!;
  for (const name of names) {
    const [x, y] = cutouts[name];
    context.drawImage(images[name].image, x, y);
  }
  // The sill repeats in landscape. Keep filtering at each join inside the stone.
  const [stoneX, stoneY, columns, rows] = cutouts.sill;
  const stone = images.sill.image;
  context.drawImage(stone, 0, 0, 1, rows, stoneX - 12, stoneY, 12, rows);
  context.drawImage(stone, columns - 1, 0, 1, rows, stoneX + columns, stoneY, 12, rows);

  context.save();
  context.translate(TILES.shade[0], TILES.shade[1]);
  context.scale(2, 1);
  const contact = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  contact.addColorStop(0, "#110705");
  contact.addColorStop(1, "#11070500");
  context.fillStyle = contact;
  context.fillRect(0, 0, 128, 128);
  context.restore();

  // The actual sheet occludes the center, leaving just the soft shadow.
  context.save();
  context.translate(TILES.panelShadow[0], TILES.panelShadow[1]);
  context.shadowBlur = 4;
  context.shadowColor = "#140c0999";
  context.shadowOffsetY = 1.5;
  context.fillRect(12, 9, 114, 139);
  context.restore();

  const [left, top, width, height] = TILES.tableEdge;
  const edge = context.createLinearGradient(0, top, 0, top + height);
  edge.addColorStop(0, "#2c140500");
  edge.addColorStop(1, "#25130a");
  context.fillStyle = edge;
  context.fillRect(left - 8, top, width + 16, height + 8);
  context.fillStyle = "#25130a";
  const [baseX, baseY, baseWidth, baseHeight] = TILES.base;
  context.fillRect(baseX - 16, baseY - 16, baseWidth + 32, baseHeight + 32);
  return { vista: images.vista, atlas: new CanvasTexture(canvas) };
}
