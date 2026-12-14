import type { Level } from "../level";
import { fightingTemeraireCard } from "./card";
import { loadRiver } from "./scene";

export const fightingTemeraire: Level = {
  ...fightingTemeraireCard,
  look: {
    restingLight: { center: "#fbf2e2", edge: "#cfc7bd" },
    sparkles: { kind: "light", main: "#ffe9bd", pale: "#f4ead8" },
  },
  loadScene: loadRiver,
  music: {
    menu: "/audio/music/hebrides-clarinets.mp3",
    painting: "/audio/music/scottish-adagio.mp3",
    completion: "/audio/music/hebrides-opening.mp3",
  },
  ambience: "/audio/ambience/tide.mp3",
  chimes: {
    colorFinished: "/audio/effects/bell-color-finished.mp3",
    awakening: "/audio/effects/bell-steam.mp3",
    paintingFinished: "/audio/effects/bell-eight.mp3",
  },
};
