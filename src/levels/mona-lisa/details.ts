import { CanvasTexture, type Texture } from "three";

export const IMAGES = ["mist", "valley", "woods", "crags", "bridge", "column", "sill", "scroll", "rosemary", "lift"] as const;
type Pictures = Record<(typeof IMAGES)[number], Texture<HTMLImageElement>>;

function painted(width: number, height: number, paint: (c: CanvasRenderingContext2D) => void) {
  const sheet = document.createElement("canvas");
  sheet.width = width;
  sheet.height = height;
  paint(sheet.getContext("2d")!);
  return new CanvasTexture(sheet);
}

// Quarter-size washes in source coordinates. Each bank has its own fields at step five.
const WASHES: [string, number, number][] = [
  ["M1248 379 Q1182 400 1287 414 Q1320 425 1216 458", 68, 13],
  ["M1216 458 Q1190 478 1290 501 Q1342 520 1260 560", 105, 19],
  ["M776 291 Q995 256 1152 360", 204, 30],
  ["M1589 227 Q1480 325 1404 466 L1592 582", 218, 28],
  ["M1299 524 Q1274 571 1205 617 Q1178 672 1492 746", 154, 22],
  ["M46 246 Q141 169 257 262 L333 338", 195, 28],
  ["M361 279 Q556 382 937 295", 223, 38],
  ["M127 343 Q380 374 228 412 Q154 439 404 444", 92, 14],
  ["M356 372 Q424 401 432 453 Q452 495 528 522", 107, 21],
  ["M402 441 C348 462 61 471 281 528 Q424 580 520 666", 115, 20],
  ["M38 435 Q62 630 381 674 L655 790", 260, 40],
];

/** Prepare the atlas and the fork in the rosemary once, before the first frame. */
export function details(images: Pictures) {
  const washes = painted(418 * 4, 236 * 3, (c) => {
    c.lineCap = c.lineJoin = "round";
    WASHES.forEach(([path, width, blur], i) => {
      c.save();
      c.translate((i % 4) * 418, Math.floor(i / 4) * 236);
      c.beginPath();
      c.rect(0, 0, 418, 236);
      c.clip();
      c.scale(0.25, 0.25);
      c.lineWidth = width;
      c.filter = "blur(" + blur / 4 + "px)";
      c.stroke(new Path2D(path));
      c.restore();
    });
  });
  const stem = painted(714, 158, (c) => {
    c.lineCap = "round";
    const path = new Path2D("M23 124 C142 119 269 95 433 32");
    c.strokeStyle = "#5b391c";
    c.lineWidth = 12;
    c.stroke(path);
    c.strokeStyle = "#ba9659";
    c.lineWidth = 3;
    c.stroke(path);
  });
  const needles = painted(714, 158, (c) => {
    c.clip(new Path2D("M0 0 H478 V48 L404 61 L389 87 L338 98 L314 102 L307 145 H0 Z"));
    c.drawImage(images.rosemary.image, 0, 0);
  });
  return { ...images, washes, stem, needles };
}
export type LoggiaArt = ReturnType<typeof details>;
