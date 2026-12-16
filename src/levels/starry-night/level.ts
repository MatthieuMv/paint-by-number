import type { Level } from "../level";
import { starryNightCard } from "./card";
import { StarryScore } from "./music/track";
import { loadStarryScene } from "./scene";

export const starryNight: Level = {
  ...starryNightCard,
  look: {
    restingLight: { center: "#fff2d6", edge: "#8094d1" },
    sparkles: { kind: "light", main: "#ffd66b", pale: "#fff1c2" },
  },
  loadScene: loadStarryScene,
  createScore: (piano) => new StarryScore(piano),
  music: {
    menu: "/audio/music/gymnopedie-3.mp3",
    painting: "/audio/music/gymnopedie-1.mp3",
    completion: "/audio/music/gymnopedie-1-strings.mp3",
  },
  ambience: "/audio/ambience/night.mp3",
  chimes: {
    colorFinished: "/audio/effects/color-finished.mp3",
    awakening: "/audio/effects/star.mp3",
    paintingFinished: "/audio/effects/painting-finished.mp3",
  },
};
