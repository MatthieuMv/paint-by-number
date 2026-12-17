import { LiveScore } from "../../audio/liveScore";
import { ELEMENT_ORDER } from "./elements";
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
  createScore: (fallback) => new LiveScore(fallback, {
    elements: ELEMENT_ORDER.length,
    bank: "turner/astern.mp3",
    load: async () => (await import("./music/astern")).Estuary,
  }),
  music: {
    menu: "/audio/music/hebrides-clarinets.mp3",
    painting: "/audio/music/scottish-adagio.mp3",
    completion: "/audio/music/hebrides-opening.mp3",
  },
  ambience: "/audio/ambience/tide.mp3",
  ambienceAfterColors: 1,
  chimes: {
    paintingFinished: import.meta.env.BASE_URL + "audio/effects/bell-eight.mp3",
  },
};
