import { ELEMENT_ORDER, type HillElement } from "../../../src/levels/large-blue-horses/elements";

const landscape = document.querySelector<HTMLElement>(".scene")!;
function place(id: string, entrance: HillElement | null, left: number, bottom: number, height: number, width?: number) {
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
  place("red", "carmine", 50, 29, 34, 108),
  place("poplar", "poplar", 28, 29, 58), place("crown", "crown", 28, 57, 34),
  place("poplar", "secondTree", 88, 36, 44), place("crown", "smallCrown", 89, 61, 26),
  place("green", "grove", 50, 19, 30, 115), place("gold", "ochre", 50, 10, 30, 116),
  place("dusk", null, 50, -9, 42, 114), place("foal", "body", 61, 8, 55),
  place("green", null, 50, -22, 38, 122), place("fan", "hoof", 40, -7, 29),
  place("fan", "leaves", 93, -8, 43), place("lily", "lily", 90, 12, 31),
  place("fan", "fan", 79, -10, 23), place("lily", "flowers", 42, 6, 20),
  place("lily", "breath", 82, 2, 22),
];
const stages = [
  [0, "The hillside"], [1, "The foal"], [2, "Closed eyes"], [5, "A poplar"],
  [8, "The hollow"], [11, "Near hills"], [15, "The pass"], [17, "The first lily"],
  [21, "Two flowers"], [24, "One breath"],
] as const;
for (const [count] of stages.slice(1, -1)) {
  const mark = document.createElement("i");
  mark.style.left = 100 * count / ELEMENT_ORDER.length + "%";
  document.getElementById("ticks")!.append(mark);
}
export function scene(progress: number) {
  const count = Math.floor(progress * ELEMENT_ORDER.length / 100);
  parts.forEach(show => show(count));
  document.getElementById("reveal")!.textContent = "Scene · " + count + " / " + ELEMENT_ORDER.length;
  document.getElementById("stage")!.textContent = stages.findLast(([start]) => start <= count)![1];
}
