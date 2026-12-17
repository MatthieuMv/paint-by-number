import type { Level } from "../level";
import { monaLisaCard } from "./card";
import { loadLoggia } from "./scene";

export const monaLisa: Level = {
  ...monaLisaCard,
  look: {
    restingLight: { center: "#fff8ea", edge: "#dccfc0" },
    sparkles: { kind: "foam", main: "#f4ead8", pale: "#9cc3d2" },
  },
  loadScene: loadLoggia,
  music: {
    menu: "/audio/music/riddle-alone.mp3",
    painting: "/audio/music/riddle-and-mirror.mp3",
    completion: "/audio/music/riddle-finale.mp3",
  },
  ambience: "/audio/ambience/thin-stream.mp3",
  ambienceAfterColors: 2,
  chimes: {},
};
