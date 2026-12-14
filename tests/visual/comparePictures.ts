import { decodePng } from "../../src/painting/decodePng";

/** On a screen, in pixels from its top left corner. */
export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface PictureDifference {
  /** Pixels that changed more than what is tolerated. */
  changed: number;
  share: number;
  /** Largest change of one channel. */
  largest: number;
}

function isInside({ left, top, right, bottom }: Box, x: number, y: number): boolean {
  return x >= left && x < right && y >= top && y < bottom;
}

/** Compares two screenshots of the same size. What is inside the ignored box does not count. */
export async function comparePictures(before: Uint8Array, after: Uint8Array, tolerated: number, ignored?: Box): Promise<PictureDifference> {
  const [first, second] = await Promise.all([before, after].map((image) => decodePng(new Uint8Array(image).buffer)));
  const { width, pixels } = first!;
  let changed = 0;
  let largest = 0;
  for (let pixel = 0; pixel < pixels.length / 4; pixel++) {
    if (ignored && isInside(ignored, pixel % width, Math.floor(pixel / width))) continue;
    let distance = 0;
    for (let offset = pixel * 4; offset < pixel * 4 + 3; offset++) distance = Math.max(distance, Math.abs(pixels[offset]! - second!.pixels[offset]!));
    largest = Math.max(largest, distance);
    if (distance > tolerated) changed += 1;
  }
  return { changed, share: changed / (pixels.length / 4), largest };
}
