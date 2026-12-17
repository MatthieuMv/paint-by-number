import { CanvasTexture, MirroredRepeatWrapping, type Texture } from "three";
import type { SceneTools } from "./sceneModule";
import type { Tile } from "./spriteLayer";

export const ATLAS_SIZE = 2048;
export type Artwork = { panorama: Texture; atlas: Texture };
export type Cutouts = Record<string, Tile>;
type Washes = Record<string, readonly (string | readonly [number, string])[]>;
type Finish = (context: CanvasRenderingContext2D, name: string, width: number, height: number) => void;

// Reserve the last row for gradients and contact shadows. Each wash has
// constant ends so it can continue beyond either edge of a tall screen.
export function atlasTiles(cutouts: Cutouts, washes: Washes): Cutouts {
  const tiles: Cutouts = {
    ...cutouts,
    shadow: [1480, 1872, 200, 144],
    sheet: [1720, 1872, 288, 144],
  };
  Object.keys(washes).forEach((name, index) => {
    const left = 16 + index * 288;
    tiles[name] = [left, 1888, 256, 112];
    tiles[name + "Above"] = [left, 1864, 256, 20];
    tiles[name + "Below"] = [left, 2004, 256, 20];
  });
  return tiles;
}

function shadows(context: CanvasRenderingContext2D, tiles: Cutouts, panelWidth: number) {
  const [left, top, width, height] = tiles.shadow!;
  context.save();
  context.translate(left, top);
  context.scale(width, height);
  const contact = context.createRadialGradient(0.5, 0.5, 0, 0.5, 0.5, 0.5);
  contact.addColorStop(0, "#110705");
  contact.addColorStop(1, "#11070500");
  context.fillStyle = contact;
  context.fillRect(0, 0, 1, 1);
  context.restore();

  const [x, y, columns, rows] = tiles.sheet!;
  context.save();
  context.translate(x, y);
  context.shadowBlur = 3.8;
  context.shadowColor = "#140c0999";
  context.shadowOffsetY = 1.6;
  const scale = rows / (466 + 60);
  context.fillRect((columns - panelWidth * scale) / 2, 30 * scale, panelWidth * scale, 466 * scale);
  context.restore();
}

/** Pack the source images once, before the first frame. Repeated strips have
 * extra painted pixels on each side so their seams survive mip filtering. */
export async function loadIllustration(
  tools: SceneTools, panelWidth: number, panoramaName: string, cutouts: Cutouts, washes: Washes,
  strips: readonly string[], finish?: Finish,
): Promise<Artwork> {
  const names = Object.keys(cutouts);
  const [panorama, images] = await Promise.all([
    tools.loadTexture(panoramaName + ".webp"),
    Promise.all(names.map((name) => tools.loadTexture(name + ".webp"))),
  ]);
  panorama.wrapS = panorama.wrapT = MirroredRepeatWrapping;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = ATLAS_SIZE;
  const context = canvas.getContext("2d")!;
  names.forEach((name, index) => {
    const [x, y, width, height] = cutouts[name]!;
    const image = images[index]!.image as HTMLImageElement;
    context.save();
    context.translate(x, y);
    const repeated = strips.includes(name);
    const inset = repeated ? 3 : 0;
    context.drawImage(image, inset, 0, image.width - 2 * inset, image.height, 0, 0, width, height);
    finish?.(context, name, width, height);
    context.restore();
    if (repeated) {
      context.drawImage(canvas, x, y, 1, height, x - 10, y, 10, height);
      context.drawImage(canvas, x + width - 1, y, 1, height, x + width, y, 10, height);
    }
  });
  const tiles = atlasTiles(cutouts, washes);
  for (const [name, colors] of Object.entries(washes)) {
    const [left, top, width, height] = tiles[name]!;
    const gradient = context.createLinearGradient(0, top, 0, top + height);
    colors.forEach((color, index) => {
      if (typeof color === "string") gradient.addColorStop(index / (colors.length - 1), color);
      else gradient.addColorStop(color[0], color[1]);
    });
    context.fillStyle = gradient;
    context.fillRect(left - 12, top - 32, width + 24, height + 64);
  }
  shadows(context, tiles, panelWidth);
  return { panorama, atlas: new CanvasTexture(canvas) };
}
