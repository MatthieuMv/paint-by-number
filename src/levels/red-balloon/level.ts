import type { Level } from "../level";
import { redBalloonCard } from "./card";
import { loadRooftops } from "./scene";

export const redBalloon: Level = {
  ...redBalloonCard,
  look: {
    restingLight: { center: "#fff9ec", edge: "#d8d2c2" },
    sparkles: { kind: "light", main: "#f3e6c2", pale: "#e9d9b8" },
  },
  loadScene: loadRooftops,
  music: {
    menu: "/audio/music/bars-invention-8-walk.mp3",
    painting: "/audio/music/bars-inventions.mp3",
    completion: "/audio/music/bars-invention-8.mp3",
  },
  ambience: "/audio/ambience/studio-paper.mp3",
  ambienceAfterColors: 1,
  chimes: { awakening: "/audio/effects/red-balloon-pen.mp3" },
};
