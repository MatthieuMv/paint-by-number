import { ELEMENT_ORDER, type Reward } from "../../../src/levels/great-wave/elements";

const container = document.querySelector<HTMLElement>(".scene")!;
function place(id: string, reward: Reward | null, x: number, bottom: number, height: number, width?: number) {
  const part = new Image();
  part.alt = "";
  part.src = id + ".webp";
  part.style.cssText = "left:" + x + "%;bottom:" + bottom + "%;height:" + height + "%";
  if (width) part.style.width = width + "%";
  container.append(part);
  const index = reward ? ELEMENT_ORDER.indexOf(reward) : -1;
  return (count: number) => part.style.opacity = count > index ? "1" : "0";
}
const parts = [
  place("fuji", "fuji", 68, 51, 24), place("cape", "cape", 13, 39, 38),
  place("sail", "sail", 36, 36, 17), place("sail", "flotilla", 60, 42, 12),
  place("plovers", "plovers", 42, 72, 19), place("pine", "pine", 4, 56, 55),
  place("deck", null, 50, 0, 20, 100), place("rail", "rail", 50, 14, 24, 100),
  place("child", "child", 51, 6, 70), place("server", "server", 85, 7, 86),
  place("tray", "tray", 68, 3, 12), place("cup", "tea", 68, 10, 9),
];
const labels = ["The veranda", "A first visitor", "Two sails", "The distant shore", "Mount Fuji",
  "A lifted curtain", "Tea arrives", "A shared glance", "The plovers", "A small bow"];
const stages = [0, 1, 5, 7, 9, 12, 14, 18, 19, 20];
for (const count of stages.slice(1, -1)) {
  const mark = document.createElement("i");
  mark.style.left = 100 * count / ELEMENT_ORDER.length + "%";
  document.getElementById("ticks")!.append(mark);
}
export function scene(progress: number) {
  const count = Math.floor(progress * ELEMENT_ORDER.length / 100);
  parts.forEach(show => show(count));
  document.getElementById("reveal")!.textContent = "Scene · " + count + " / " + ELEMENT_ORDER.length;
  document.getElementById("stage")!.textContent = labels[stages.findLastIndex(stage => stage <= count)]!;
}
