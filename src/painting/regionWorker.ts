import { decodePng } from "./decodePng";

self.onmessage = async ({ data }: MessageEvent<ArrayBuffer>) => {
  try {
    const image = await decodePng(data);
    self.postMessage(image, { transfer: [image.pixels.buffer] });
  } catch (error) {
    self.postMessage({ error: String(error) });
  }
};
