import { ELEMENT_ORDER, type Reward } from "../../../src/levels/starry-night/elements";
import { stages, stageAt } from "./arrangement";

// A small landscape strip built from the game's scenery in the same reveal order.
const scene = document.querySelector<HTMLElement>(".scene")!;
const pieces: [Reward, string, number, number, number][] = [
  ["eveningStar", "star", 39, 20, 19], ["westStar", "star", 25, 39, 15],
  ["eastStar", "star", 70, 32, 19], ["constellation", "star", 62, 16, 11],
  ["constellation", "star", 58, 24, 8], ["highStar", "star", 94, 40, 13],
  ["lastStar", "star", 10, 12, 14], ["moon", "moon", 83, 7, 37],
  ["village", "village", 74, 45, 37], ["hay", "hay", 48, 62, 21],
  ["sapling", "cypress", 54, 7, 95], ["chair", "chair", 42, 68, 34],
  ["irises", "iris", 34, 79, 45], ["wheat", "wheat", 96, 60, 59],
  ["poppies", "poppies", 86, 74, 52], ["eastWheat", "wheat", 64, 86, 48],
  ["violets", "iris", 75, 83, 35], ["path", "poppies", 59, 87, 30],
  ["redFlowers", "poppies", 100, 84, 31],
];
const layers = pieces.map(([reward, image, left, top, height]) => {
  const layer = new Image();
  layer.alt = "";
  layer.src = image + ".webp";
  layer.style.cssText = `height:${height}%;top:${top}%;left:${left}%;transform-origin:bottom center`;
  scene.append(layer);
  return { reward, layer };
});
const sky = scene.querySelector<HTMLElement>(".sky")!;

export function showScene(progress: number) {
  const count = Math.floor(progress * ELEMENT_ORDER.length / 100);
  const visible = (name: Reward) => Number(ELEMENT_ORDER.indexOf(name) < count);
  sky.style.filter = `brightness(${.54 + .22 * visible("blue") + .2 * visible("spiral") + .1 * visible("moonlight")})`;
  for (const { reward, layer } of layers) {
    const growth = reward === "sapling" ? .42 + .24 * visible("branches") + .21 * visible("crown") + .13 * visible("tip") : 1;
    layer.style.transform = "translateX(-50%) scale(" + growth + ")";
    layer.style.opacity = String(visible(reward));
    if (reward === "village") layer.style.filter = visible("steeple") ? "brightness(1.3)" : "brightness(.75)";
  }
  document.querySelector("#stage")!.textContent = stages[stageAt(progress)]!.name;
  document.querySelector("#reveal")!.textContent = `Scene · ${count} / ${ELEMENT_ORDER.length}`;
}
