/**
 * Minimal decoder for the 8-bit RGB images written by the pipeline.
 * The browser decoder is not used on purpose: color management and fingerprinting
 * protection can change pixel values by one, which would turn one region into another.
 */
export interface DecodedImage {
  width: number;
  height: number;
  /** Four bytes per pixel, ready to be used as a texture. */
  pixels: Uint8Array<ArrayBuffer>;
}

const SIGNATURE_LENGTH = 8;
const CHUNK_OVERHEAD = 12;
const SOURCE_CHANNELS = 3;
const OUTPUT_CHANNELS = 4;
const OPAQUE = 255;

async function inflate(parts: Uint8Array<ArrayBuffer>[]): Promise<Uint8Array> {
  const stream = new Blob(parts).stream().pipeThrough(new DecompressionStream("deflate"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

function paethPredictor(left: number, above: number, aboveLeft: number): number {
  const estimate = left + above - aboveLeft;
  const distanceLeft = Math.abs(estimate - left);
  const distanceAbove = Math.abs(estimate - above);
  const distanceAboveLeft = Math.abs(estimate - aboveLeft);
  if (distanceLeft <= distanceAbove && distanceLeft <= distanceAboveLeft) return left;
  return distanceAbove <= distanceAboveLeft ? above : aboveLeft;
}

/** Undoes the per-row prediction in place. Every row starts with one byte naming its filter. */
function removeFilters(data: Uint8Array, rowLength: number, height: number): void {
  const stride = rowLength + 1;
  for (let row = 0; row < height; row++) {
    const rowStart = row * stride + 1;
    const filter = data[rowStart - 1]!;
    if (filter === 0) continue;
    // The pipeline uses Up. Keep the general path for older maps.
    if (filter === 2) {
      if (row > 0) {
        for (let position = rowStart; position < rowStart + rowLength; position++) {
          data[position] = data[position]! + data[position - stride]!;
        }
      }
      continue;
    }
    for (let column = 0; column < rowLength; column++) {
      const position = rowStart + column;
      const left = column >= SOURCE_CHANNELS ? data[position - SOURCE_CHANNELS]! : 0;
      const above = row > 0 ? data[position - stride]! : 0;
      let prediction = 0;
      if (filter === 1) prediction = left;
      else if (filter === 3) prediction = (left + above) >> 1;
      else {
        const aboveLeft = row > 0 && column >= SOURCE_CHANNELS ? data[position - stride - SOURCE_CHANNELS]! : 0;
        prediction = paethPredictor(left, above, aboveLeft);
      }
      data[position] = data[position]! + prediction;
    }
  }
}

export async function decodePng(buffer: ArrayBuffer): Promise<DecodedImage> {
  const view = new DataView(buffer);
  const compressedParts: Uint8Array<ArrayBuffer>[] = [];
  let width = 0;
  let height = 0;
  for (let offset = SIGNATURE_LENGTH; offset < buffer.byteLength; ) {
    const length = view.getUint32(offset);
    const type = String.fromCharCode(...new Uint8Array(buffer, offset + 4, 4));
    const start = offset + 8;
    if (type === "IHDR") {
      width = view.getUint32(start);
      height = view.getUint32(start + 4);
      const isPlainRgb = view.getUint8(start + 8) === 8 && view.getUint8(start + 9) === 2 && view.getUint8(start + 12) === 0;
      if (!isPlainRgb) throw new Error("Region maps must be 8-bit RGB images without interlacing");
    } else if (type === "IDAT") {
      compressedParts.push(new Uint8Array(buffer, start, length));
    }
    offset += length + CHUNK_OVERHEAD;
  }

  const data = await inflate(compressedParts);
  const rowLength = width * SOURCE_CHANNELS;
  removeFilters(data, rowLength, height);

  const pixels = new Uint8Array(width * height * OUTPUT_CHANNELS);
  let target = 0;
  for (let row = 0; row < height; row++) {
    let source = row * (rowLength + 1) + 1;
    for (let column = 0; column < width; column++) {
      pixels[target] = data[source]!;
      pixels[target + 1] = data[source + 1]!;
      pixels[target + 2] = data[source + 2]!;
      pixels[target + 3] = OPAQUE;
      source += SOURCE_CHANNELS;
      target += OUTPUT_CHANNELS;
    }
  }
  return { width, height, pixels };
}
