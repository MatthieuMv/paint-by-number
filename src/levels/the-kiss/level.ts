import "./theme.css";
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
    menu: "/audio/music/brahms-trio-allegro.mp3",
    painting: "/audio/music/brahms-trio-adagio.mp3",
    completion: "/audio/music/brahms-trio-andantino.mp3",
  },
  ambience: "/audio/ambience/gold-room.mp3",
  chimes: {
    colorFinished: "/audio/effects/glass-color-finished.mp3",
    awakening: "/audio/effects/gold-leaf.mp3",
    paintingFinished: "/audio/effects/glass-painting-finished.mp3",
  },
};
