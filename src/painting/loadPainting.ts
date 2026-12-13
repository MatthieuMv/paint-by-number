import { decodePng } from "./decodePng";
import { RegionMap, type RegionLayout } from "./regionMap";

export interface PaintingData {
  regionMap: RegionMap;
  /** Palette colors as "#rrggbb", from the darkest to the lightest. */
  palette: string[];
}

export async function fetchChecked(url: string): Promise<Response> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not load ${url}: ${response.status}`);
  return response;
}

export async function loadPainting(folder: string): Promise<PaintingData> {
  const [layout, palette, image] = await Promise.all([
    fetchChecked(`${folder}/regions.json`).then((response) => response.json() as Promise<RegionLayout>),
    fetchChecked(`${folder}/palette.json`).then((response) => response.json() as Promise<{ colors: string[] }>),
    fetchChecked(`${folder}/regions.png`)
      .then((response) => response.arrayBuffer())
      .then(decodePng),
  ]);
  return { regionMap: new RegionMap(layout, image), palette: palette.colors };
}
