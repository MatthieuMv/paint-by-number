import { LiveScore } from "../../audio/liveScore";
import { ELEMENT_ORDER } from "./elements";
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
  createScore: (fallback) => new LiveScore(fallback, {
    elements: ELEMENT_ORDER.length,
    bank: "loggia/smile.mp3",
    load: async () => (await import("./music/smile")).Portrait,
  }),
  music: {
    menu: import.meta.env.BASE_URL + "audio/music/loggia/prelude.mp3",
    painting: "/audio/music/riddle-and-mirror.mp3",
    completion: "/audio/music/riddle-finale.mp3",
  },
  ambience: "/audio/ambience/thin-stream.mp3",
  ambienceAfterColors: 2,
  chimes: {},
};
