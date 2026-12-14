import type { Level } from "../level";
import { monaLisaCard } from "./card";
import { loadDryValley } from "./scene";

const LOGGIA = import.meta.env.DEV || import.meta.env.MODE === "loggia-study";

export const monaLisa: Level = {
  ...monaLisaCard,
  look: {
    restingLight: { center: "#fff8ea", edge: "#dccfc0" },
    sparkles: { kind: "foam", main: "#f4ead8", pale: "#9cc3d2" },
  },
  loadScene: import.meta.env.DEV || import.meta.env.MODE === "loggia-study"
    ? async (tools) => (await import("./loggia")).loadLoggia(tools)
    : loadDryValley,
  music: {
    menu: "/audio/music/riddle-alone.mp3",
    painting: "/audio/music/riddle-and-mirror.mp3",
    completion: "/audio/music/riddle-finale.mp3",
  },
  ambience: "/audio/ambience/thin-stream.mp3",
  ambienceAfterColors: LOGGIA ? 2 : 0,
  chimes: LOGGIA ? {} : {
    colorFinished: "/audio/effects/riddle-color-finished.mp3",
    awakening: "/audio/effects/riddle-awakening.mp3",
    paintingFinished: "/audio/effects/riddle-painting-finished.mp3",
  },
};
