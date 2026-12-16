import type { Level } from "../level";
import { theSwingCard } from "./card";
import { loadGarden } from "./scene";

export const theSwing: Level = {
  ...theSwingCard,
  look: {
    restingLight: { center: "#fffaec", edge: "#d3d8cb" },
    sparkles: { kind: "light", main: "#ffe9b0", pale: "#d8e6b4" },
  },
  loadScene: loadGarden,
  music: {
    menu: "/audio/music/couperin-tender-prelude.mp3",
    painting: "/audio/music/couperin-preludes.mp3",
    completion: "/audio/music/couperin-last-prelude.mp3",
  },
  ambience: "/audio/ambience/swinging-leaves.mp3",
  ambienceAfterColors: 2,
  chimes: {},
};
