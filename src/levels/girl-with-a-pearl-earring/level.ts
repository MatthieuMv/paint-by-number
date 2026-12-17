import type { Level } from "../level";
import { girlWithAPearlEarringCard } from "./card";
import { loadRoomOfLight } from "./scene";

export const girlWithAPearlEarring: Level = {
  ...girlWithAPearlEarringCard,
  look: {
    restingLight: { center: "#fffaf0", edge: "#cfd3d4" },
    sparkles: { kind: "light", main: "#95795b", pale: "#627992" },
  },
  loadScene: loadRoomOfLight,
  music: {
    menu: "/audio/music/lute-daphne-slow.mp3",
    painting: "/audio/music/lute-daphne.mp3",
    completion: "/audio/music/lute-nightingale.mp3",
  },
  ambience: "/audio/ambience/quiet-room.mp3",
  chimes: {
    colorFinished: "/audio/effects/lute-color-finished.mp3",
    awakening: "/audio/effects/lute-shutters.mp3",
    paintingFinished: "/audio/effects/lute-painting-finished.mp3",
  },
};
