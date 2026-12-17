import { LiveScore } from "../../audio/liveScore";
import { ELEMENT_ORDER } from "./elements";
import type { Level } from "../level";
import { greatWaveCard } from "./card";
import { loadWaveScene } from "./scene";

export const greatWave: Level = {
  ...greatWaveCard,
  look: {
    restingLight: { center: "#fffaf0", edge: "#d5dcd9" },
    sparkles: { kind: "foam", main: "#f6f2e2", pale: "#accdd4" },
  },
  loadScene: loadWaveScene,
  createScore: (fallback) => new LiveScore(fallback, {
    elements: ELEMENT_ORDER.length,
    bank: "wave/veranda.mp3",
    load: async () => (await import("./music/veranda")).Veranda,
  }),
  music: {
    menu: "/audio/music/koto-prelude.mp3",
    painting: "/audio/music/koto-shore.mp3",
    completion: "/audio/music/sakura.mp3",
  },
  ambience: "/audio/ambience/surf.mp3",
  ambienceAfterColors: 2,
  chimes: {
    colorFinished: "/audio/effects/koto-color-finished.mp3",
    awakening: "/audio/effects/wave.mp3",
    paintingFinished: "/audio/effects/koto-painting-finished.mp3",
  },
};
