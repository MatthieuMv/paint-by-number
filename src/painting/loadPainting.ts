import type { DecodedImage } from "./decodePng";
import { RegionMap, type RegionLayout } from "./regionMap";

export interface PaintingData {
  regionMap: RegionMap;
  /** Palette colors as "#rrggbb", from the darkest to the lightest. */
  palette: string[];
}

export async function fetchChecked(url: string, signal?: AbortSignal): Promise<Response> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`Could not load ${url}: ${response.status}`);
  return response;
}

/** One job per worker. Leaving a painting also stops any CPU work still in progress. */
async function decodeRegions(buffer: ArrayBuffer, signal?: AbortSignal): Promise<DecodedImage> {
  signal?.throwIfAborted();
  const start = performance.now();
  const worker = new Worker(new URL("./regionWorker.ts", import.meta.url), { type: "module" });
  const listeners = new AbortController();
  try {
    return await new Promise<DecodedImage>((resolve, reject) => {
      signal?.addEventListener("abort", () => reject(signal.reason), { signal: listeners.signal });
      worker.onmessage = ({ data }: MessageEvent<DecodedImage | { error: string }>) => {
        if ("error" in data) reject(new Error(data.error));
        else resolve(data);
      };
      worker.onerror = (event) => reject(new Error(event.message));
      worker.postMessage(buffer, [buffer]);
    });
  } finally {
    listeners.abort();
    worker.terminate();
    performance.measure("regions-decode", { start });
  }
}

export async function loadPainting(folder: string, signal?: AbortSignal): Promise<PaintingData> {
  const [layout, palette, image] = await Promise.all([
    fetchChecked(`${folder}/regions.json`, signal).then((response) => response.json() as Promise<RegionLayout>),
    fetchChecked(`${folder}/palette.json`, signal).then((response) => response.json() as Promise<{ colors: string[] }>),
    fetchChecked(`${folder}/regions.png`, signal)
      .then((response) => response.arrayBuffer())
      .then((buffer) => decodeRegions(buffer, signal)),
  ]);
  return { regionMap: new RegionMap(layout, image), palette: palette.colors };
}
