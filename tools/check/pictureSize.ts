/** Width and height of a WebP or PNG file, from its first bytes. */
export function pictureSize(bytes: Uint8Array): { width: number; height: number } {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const textAt = (offset: number): string => String.fromCharCode(...bytes.subarray(offset, offset + 4));
  if (textAt(1).startsWith("PNG")) return { width: view.getUint32(16), height: view.getUint32(20) };
  switch (textAt(12)) {
    case "VP8 ":
      return { width: view.getUint16(26, true) & 0x3fff, height: view.getUint16(28, true) & 0x3fff };
    case "VP8L": {
      const packed = view.getUint32(21, true);
      return { width: (packed & 0x3fff) + 1, height: ((packed >>> 14) & 0x3fff) + 1 };
    }
    case "VP8X":
      return { width: (view.getUint32(24, true) & 0xffffff) + 1, height: (view.getUint32(27, true) & 0xffffff) + 1 };
    default:
      throw new Error("Neither a WebP nor a PNG file.");
  }
}
