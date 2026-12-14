import type { CatalogEntry } from "../levels/catalog";
import type { Cut } from "../levels/level";
import { loadPainting } from "../painting/loadPainting";
import { loadImage } from "./loadImage";

/** Start the large images and region map without waiting for Three.js or the level code. */
export async function loadStage(canvas: HTMLCanvasElement, entry: CatalogEntry, cut: Cut, signal: AbortSignal) {
  const start = performance.now();
  const { folder } = entry.card;
  const scene = Promise.all([entry.loadLevel(), import("./stage")]).then(async ([level, { Stage }]) => {
    const scenery = await Stage.prepare(level, signal);
    return { level, Stage, scenery };
  });
  const [{ level, Stage, scenery }, data, painting, flow] = await Promise.all([
    scene,
    loadPainting(`${folder}/${cut}`, signal),
    loadImage(`${folder}/painting.webp`, signal),
    loadImage(`${folder}/flow.png`, signal),
  ]);
  signal.throwIfAborted();
  performance.measure("painting-assets", { start });
  return { level, stage: Stage.create(canvas, level, cut, data, { ...scenery, painting, flow }, signal) };
}
