import { ELEMENT_ORDER, type RooftopElement } from "../../../src/levels/red-balloon/elements";

const landscape = document.querySelector<HTMLElement>(".scene")!;
function place(id: string, entrance: RooftopElement | null, left: number, bottom: number, height: number) {
  const part = new Image();
  part.alt = "";
  part.src = id + ".webp";
  part.className = id;
  part.style.cssText = "left:" + left + "%;bottom:" + bottom + "%;height:" + height + "%";
  landscape.append(part);
  const position = entrance ? ELEMENT_ORDER.indexOf(entrance) : -1;
  return (count: number) => part.style.opacity = count > position ? "1" : "0";
}

const parts = [
  place("house", "window", 45, 10, 48), place("chimneys", "chimneys", 8, 17, 26),
  place("pair", "neighbors", 20, 13, 48), place("tower", "tower", 32, 14, 67),
  place("tiles", null, 50, -3, 25), place("child", "child", 64, 19, 40),
  place("cat", "cat", 77, 18, 30), place("star", "star", 82, 77, 17),
];

const thread = document.createElementNS("http://www.w3.org/2000/svg", "svg");
thread.setAttribute("viewBox", "0 0 100 100");
thread.setAttribute("preserveAspectRatio", "none");
const line = document.createElementNS(thread.namespaceURI, "path");
line.setAttribute("d", "M0 100 C65 87 115 56 100 0");
line.setAttribute("pathLength", "1");
line.setAttribute("vector-effect", "non-scaling-stroke");
thread.append(line);
landscape.insertBefore(thread, landscape.lastChild);

const stages = [
  [0, "Rooftops"], [1, "One window"], [3, "Neighbors"], [5, "Bell tower"], [8, "Swifts"],
  [10, "The child"], [12, "Soft paws"], [15, "Stardust"], [17, "The thread"], [19, "Higher"],
  [22, "Indigo"], [24, "First star"],
] as const;
for (const [count] of stages.slice(1, -1)) {
  const mark = document.createElement("i");
  mark.style.left = 100 * count / ELEMENT_ORDER.length + "%";
  document.getElementById("ticks")!.append(mark);
}
export function scene(progress: number) {
  const count = Math.floor(progress * ELEMENT_ORDER.length / 100);
  landscape.style.setProperty("--night", String(.55 * count / ELEMENT_ORDER.length));
  line.setAttribute("stroke-dashoffset", String(1 - Math.min(1, Math.max(0, (count - 10) / 13))));
  parts.forEach(show => show(count));
  document.getElementById("reveal")!.textContent = "Scene · " + count + " / " + ELEMENT_ORDER.length;
  document.getElementById("stage")!.textContent = stages.findLast(([start]) => start <= count)![1];
}
