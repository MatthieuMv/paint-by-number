import { LiveScore } from "../../audio/liveScore";
import { ELEMENT_ORDER } from "./elements";
import type { Level } from "../level";
import { largeBlueHorsesCard } from "./card";
import { loadLand } from "./scene";

export const largeBlueHorses: Level = {
  ...largeBlueHorsesCard,
  look: {
    restingLight: { center: "#fff6e6", edge: "#d5cbc6" },
    sparkles: { kind: "light", main: "#f4d9a0", pale: "#f4ead8" },
  },
  loadScene: loadLand,
  createScore: (fallback) => new LiveScore(fallback, {
    elements: ELEMENT_ORDER.length,
    bank: "hill/breath.mp3",
    load: async () => (await import("./music/breath")).Hillside,
  }),
  music: {
    menu: "/audio/music/borodin-andante-cello.mp3",
    painting: "/audio/music/borodin-notturno.mp3",
    completion: "/audio/music/borodin-andante-end.mp3",
  },
  ambience: "/audio/ambience/mountain-air.mp3",
  ambienceAfterColors: 2,
  chimes: {},
};
