import type { Level } from "../level";
import { monaLisaCard } from "./card";
import { loadDryValley } from "./scene";

export const monaLisa: Level = {
  ...monaLisaCard,
  look: {
    restingLight: { center: "#fff8ea", edge: "#dccfc0" },
    sparkles: { kind: "foam", main: "#f4ead8", pale: "#9cc3d2" },
  },
  loadScene: loadDryValley,
  music: {
    menu: "/audio/music/riddle-alone.mp3",
    painting: "/audio/music/riddle-and-mirror.mp3",
    completion: "/audio/music/riddle-finale.mp3",
  },
  ambience: "/audio/ambience/thin-stream.mp3",
  chimes: {
    colorFinished: "/audio/effects/riddle-color-finished.mp3",
    awakening: "/audio/effects/riddle-awakening.mp3",
    paintingFinished: "/audio/effects/riddle-painting-finished.mp3",
  },
};
