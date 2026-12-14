import type { Thing } from "./stillLife";

export type ThingName = "curtain" | "ribbon" | "globe" | "jug" | "pot" | "bread" | "cloth" | "rolls" | "fruit" | "pitcher" | "letter" | "box" | "pearls";

/** On a phone the things stand below the canvas, on a wide screen on both sides. On both, the bread, the jug, the pot, the rolls and the cloth stand together as in The Milkmaid. */
export const THINGS: Record<ThingName, Thing> = {
  curtain: { texture: "curtain.webp", depth: 0.5, portrait: { x: 6.9, y: -5.4, width: 6.1 }, landscape: { x: 17, y: -4.1, width: 7.6 }, stretch: 1.35, seconds: 3.6, hangs: true, keepsSize: true },
  ribbon: { texture: "ribbon.webp", depth: 0.72, portrait: { x: -2.75, y: 8.0, width: 0.9 }, landscape: { x: -8.8, y: 3.85, width: 1.5 }, stretch: 1.9, seconds: 3, hangs: true, arrivesWith: "globe" },
  globe: { texture: "globe.webp", depth: 0.7, portrait: { x: -2.75, y: 6.5, width: 1.66 }, landscape: { x: -8.8, y: 1.2, width: 2.9 }, seconds: 3, hangs: true },

  pot: { texture: "pot.webp", depth: -0.1, portrait: { x: 4.2, forward: 0.48, width: 1.6 }, landscape: { x: 13.5, forward: 0.3, width: 3.1 }, seconds: 2.8 },
  jug: { texture: "jug.webp", depth: -0.12, portrait: { x: 0.85, forward: 0.56, width: 1.15 }, landscape: { x: 6.5, forward: 0.36, width: 2.1 }, seconds: 2.8 },
  cloth: { texture: "cloth.webp", depth: -0.14, portrait: { x: 4.5, forward: 1, width: 1.6 }, landscape: { x: 13.6, forward: 1, width: 3.2 }, lyingShare: 0.2, seconds: 3 },
  pitcher: { texture: "pitcher.webp", depth: -0.15, portrait: { x: -0.95, forward: 0.62, width: 2.3 }, landscape: { x: -13.2, forward: 0.5, width: 4.4 }, seconds: 3 },
  fruit: { texture: "fruit.webp", depth: -0.16, portrait: { x: -3.85, forward: 0.78, width: 2.7 }, landscape: { x: -8.3, forward: 0.5, width: 5 }, seconds: 3.2 },
  rolls: { texture: "rolls.webp", depth: -0.18, portrait: { x: 4.3, forward: 0.78, width: 1.8 }, landscape: { x: 13.6, forward: 0.72, width: 3.6 }, seconds: 2.6 },
  bread: { texture: "bread.webp", depth: -0.2, portrait: { x: 2.35, forward: 0.84, width: 2.4 }, landscape: { x: 9.6, forward: 0.78, width: 4.6 }, seconds: 3.2 },
  letter: { texture: "letter.webp", depth: -0.3, portrait: { x: -2.6, forward: 0.96, width: 1.6 }, landscape: { x: -12.8, forward: 0.94, width: 2.7 }, isSmall: true, seconds: 2.6 },
  box: { texture: "box.webp", depth: -0.32, portrait: { x: 3.45, forward: 0.96, width: 0.95 }, landscape: { x: 6.6, forward: 0.92, width: 1.7 }, isSmall: true, seconds: 2.6 },
  pearls: { texture: "pearls.webp", depth: -0.34, portrait: { x: 0.35, forward: 0.97, width: 2.7 }, landscape: { x: -8.3, forward: 0.95, width: 4.6 }, isSmall: true, seconds: 2.4 },
}; // prettier-ignore
