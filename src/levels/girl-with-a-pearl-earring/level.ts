import type { Level } from "../level";
import { girlWithAPearlEarringCard } from "./card";
import { loadDarkRoom } from "./scene";

export const girlWithAPearlEarring: Level = {
  ...girlWithAPearlEarringCard,
  look: {
    restingLight: { center: "#fffaf0", edge: "#cfd3d4" },
    sparkles: { kind: "light", main: "#fff6dc", pale: "#b9cde6" },
  },
  loadScene: loadDarkRoom,
  music: {
    menu: "/audio/music/recorder-prelude.mp3",
    painting: "/audio/music/recorder-garden.mp3",
    completion: "/audio/music/recorder-daphne.mp3",
  },
  ambience: "/audio/ambience/quiet-room.mp3",
  chimes: {
    colorFinished: "/audio/effects/lute-color-finished.mp3",
    awakening: "/audio/effects/shutters.mp3",
    paintingFinished: "/audio/effects/lute-painting-finished.mp3",
  },
};
