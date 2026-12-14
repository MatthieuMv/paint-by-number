import "./theme.css";
import type { Level } from "../level";
import { autumnCard } from "./card";
import { loadCellar } from "./scene";

export const autumn: Level = {
  ...autumnCard,
  look: {
    restingLight: { center: "#fff6e2", edge: "#d6c6ad" },
    sparkles: { kind: "light", main: "#e6e6a0", pale: "#fff3cf" },
  },
  loadScene: loadCellar,
  music: {
    menu: "/audio/music/dulcimer-innsbruck-slow.mp3",
    painting: "/audio/music/dulcimer-innsbruck.mp3",
    completion: "/audio/music/dulcimer-innsbruck-dance.mp3",
  },
  ambience: "/audio/ambience/wine-cellar.mp3",
  chimes: {
    colorFinished: "/audio/effects/dulcimer-color-finished.mp3",
    awakening: "/audio/effects/dulcimer-apples.mp3",
    paintingFinished: "/audio/effects/dulcimer-painting-finished.mp3",
  },
};
