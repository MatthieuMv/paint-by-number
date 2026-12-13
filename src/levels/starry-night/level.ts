import type { Level } from "../level";
import { loadStarryScene } from "./scene";

export const starryNight: Level = {
  identifier: "starry-night",
  texts: {
    en: {
      title: "The Starry Night",
      artist: "Vincent van Gogh",
      origin: "Saint-Rémy, June 1889",
      closingLine: "“Looking at the stars always makes me dream.”",
      closingCredit: "Vincent van Gogh, letter to his brother Theo, 1888",
    },
    fr: {
      title: "La Nuit étoilée",
      artist: "Vincent van Gogh",
      origin: "Saint-Rémy, juin 1889",
      closingLine: "«\u00a0Toujours la vue des étoiles me fait rêver.\u00a0»",
      closingCredit: "Vincent van Gogh, lettre à son frère Théo, 1888",
    },
  },
  folder: "/paintings/starry-night",
  look: {
    background: "#0b1230",
    restingLight: { center: "#fff2d6", edge: "#8094d1" },
    sparkles: { main: "#ffd66b", pale: "#fff1c2" },
  },
  loadScene: loadStarryScene,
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
