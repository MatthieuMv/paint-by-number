import type { Level } from "../level";
import { theKissCard } from "./card";
import { loadGoldenTrees } from "./scene";

export const theKiss: Level = {
  ...theKissCard,
  look: {
    restingLight: { center: "#fff6e2", edge: "#d8c9a6" },
    sparkles: { kind: "light", main: "#ffd97a", pale: "#fff3cf" },
  },
  loadScene: loadGoldenTrees,
  music: {
    menu: "/audio/music/gymnopedie-3.mp3",
    painting: "/audio/music/gymnopedie-1.mp3",
    completion: "/audio/music/gymnopedie-3.mp3",
  },
  ambience: "/audio/ambience/quiet-room.mp3",
  chimes: {
    colorFinished: "/audio/effects/lute-color-finished.mp3",
    awakening: "/audio/effects/star.mp3",
    paintingFinished: "/audio/effects/lute-painting-finished.mp3",
  },
};
