import { ELEMENT_ORDER, type Cue } from "../../../src/levels/girl-with-a-pearl-earring/elements";

const room = document.querySelector<HTMLElement>(".scene")!;
function place(id: string, entrance: Cue | null, left: number, bottom: number, height: number, angle = 0) {
  const part = new Image();
  part.alt = "";
  part.src = id + ".webp";
  part.style.cssText = "left:" + left + "%;bottom:" + bottom + "%;height:" + height + "%;rotate:" + angle + "deg";
  if (id === "oak") part.style.width = "100%";
  room.append(part);
  const position = entrance ? ELEMENT_ORDER.indexOf(entrance) : -1;
  return (count: number) => part.style.opacity = count > position ? "1" : "0";
}
const parts = [
  place("window", "jamb", 10, 25, 115), place("velvet", "velvet", 99, 20, 118),
  place("oak", null, 50, -10, 36), place("linen", "linen", 33, -11, 35),
  place("jug", "jug", 55, 17, 69), place("brush", "fineBrush", 91, 13, 3.4, -5),
  place("brush", "brush", 89, 11, 3.7, 4),
];
const strand = document.createElement("div");
strand.className = "strand";
room.append(strand);
for (let index = 0; index < 32; index++) {
  const bead = document.createElement("i");
  const phase = index / 31 * 2 * Math.PI;
  bead.style.left = 47 + 44 * Math.cos(phase) + "%";
  bead.style.bottom = 42 + 36 * Math.sin(phase) + "%";
  strand.append(bead);
}
const drop = document.createElement("i");
drop.style.left = "94%";
drop.style.bottom = "13%";
strand.append(drop);
const stages = [
  [0, "Bare plaster"], [1, "The window"], [4, "A shutter opens"], [9, "White linen"],
  [11, "The jug"], [15, "Blue velvet"], [18, "Brushes"], [21, "The strand"], [23, "The pearl"], [24, "Morning"],
] as const;
for (const [count] of stages.slice(1, -1)) {
  const mark = document.createElement("i");
  mark.style.left = 100 * count / ELEMENT_ORDER.length + "%";
  document.getElementById("ticks")!.append(mark);
}
export function scene(progress: number) {
  const count = Math.floor(progress * ELEMENT_ORDER.length / 100);
  parts.forEach(show => show(count));
  room.style.setProperty("--light", String(count / ELEMENT_ORDER.length));
  strand.style.opacity = count > ELEMENT_ORDER.indexOf("pearls") ? "1" : "0";
  drop.style.opacity = count > ELEMENT_ORDER.indexOf("drop") ? "1" : "0";
  document.getElementById("reveal")!.textContent = "Scene · " + count + " / " + ELEMENT_ORDER.length;
  document.getElementById("stage")!.textContent = stages.findLast(([start]) => start <= count)![1];
}
