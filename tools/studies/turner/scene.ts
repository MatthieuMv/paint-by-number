import { ELEMENT_ORDER, type RiverElement } from "../../../src/levels/fighting-temeraire/elements";

const landscape = document.querySelector<HTMLElement>(".scene")!;
function place(id: string, entrance: RiverElement | null, left: number, bottom: number, height: number, width?: number) {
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
  place("port", "shore", 14, 43, 21), place("port", "wharf", 96, 43, 15),
  place("sail", "sail", 41, 40, 20), place("gulls", "gulls", 32, 71, 13),
  place("gulls", "inland", 87, 77, 9), place("gulls", "flock", 53, 65, 8),
  place("tender", "tender", 52, 25, 16), place("dock", null, 50, -3, 21, 107),
  place("post", "piling", 13, 9, 60), place("bell", "bell", 13, 25, 24),
  place("post", "mooring", 98, 11, 42), place("coil", "rope", 27, -4, 25),
  place("coil", "coil", 75, 4, 19), place("lamp", "lamp", 84, 1, 45),
];
const stages = [
  [0, "The landing"], [1, "River mist"], [5, "A sail"], [9, "Gulls"], [12, "The bell"],
  [14, "The tender"], [17, "Brass lamp"], [20, "Departure"], [21, "Lamplight"], [24, "Eight bells"],
] as const;
for (const [count] of stages.slice(1, -1)) {
  const mark = document.createElement("i");
  mark.style.left = 100 * count / ELEMENT_ORDER.length + "%";
  document.getElementById("ticks")!.append(mark);
}
export function scene(progress: number) {
  const count = Math.floor(progress * ELEMENT_ORDER.length / 100);
  landscape.classList.toggle("lit", count > ELEMENT_ORDER.indexOf("wick"));
  landscape.classList.toggle("departing", count > ELEMENT_ORDER.indexOf("departure"));
  parts.forEach(show => show(count));
  document.getElementById("reveal")!.textContent = "Scene · " + count + " / " + ELEMENT_ORDER.length;
  document.getElementById("stage")!.textContent = stages.findLast(([start]) => start <= count)![1];
}
