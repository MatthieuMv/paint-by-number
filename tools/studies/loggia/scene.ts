import { ELEMENT_ORDER, type Cue } from "../../../src/levels/mona-lisa/elements";

const landscape = document.querySelector<HTMLElement>(".scene")!;
function place(id: string, entrance: Cue | null, left: number, bottom: number, height: number, width?: number) {
  const part = new Image();
  part.alt = "";
  part.src = id + ".webp";
  part.className = id;
  part.style.cssText = "left:" + left + "%;bottom:" + bottom + "%;height:" + height + "%";
  if (width) part.style.width = width + "%";
  landscape.append(part);
  const position = entrance ? ELEMENT_ORDER.indexOf(entrance) : -1;
  return (count: number) => part.style.opacity = count > position ? "1" : "0";
}

const parts = [
  place("crags", "crags", 92, 40, 42),
  place("woods", "bluff", 14, 33, 22), place("woods", "bank", 61, 31, 14),
  place("woods", "woods", 25, 16, 29), place("woods", "slope", 6, 9, 39),
  place("woods", "eastBank", 90, 14, 29), place("bridge", "bridge", 75, 38, 7),
  place("sill", null, 50, -9, 29, 100),
  place("column", "leftColumn", 4, 12, 104), place("column", "rightColumn", 96, 12, 104),
  place("scroll", "scroll", 57, 2, 19), place("rosemary", "flowers", 78, 3, 12),
];
const stages = [
  [0, "Morning mist"], [2, "The spring"], [6, "High road"], [8, "Lower road"], [11, "The woods"],
  [12, "Parchment"], [15, "The column"], [18, "The crags"], [21, "Stone piers"], [22, "Rosemary"], [23, "The bridge"],
] as const;
for (const [count] of stages.slice(1, -1)) {
  const mark = document.createElement("i");
  mark.style.left = 100 * count / ELEMENT_ORDER.length + "%";
  document.getElementById("ticks")!.append(mark);
}
export function scene(progress: number) {
  const count = Math.floor(progress * ELEMENT_ORDER.length / 100);
  landscape.style.setProperty("--mist", String(.83 * Math.max(0, 1 - count / 10)));
  parts.forEach(show => show(count));
  document.getElementById("reveal")!.textContent = "Scene · " + count + " / " + ELEMENT_ORDER.length;
  document.getElementById("stage")!.textContent = stages.findLast(([start]) => start <= count)![1];
}
