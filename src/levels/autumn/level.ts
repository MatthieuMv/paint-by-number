import "./theme.css";
import type { Level } from "../level";
import { autumnCard } from "./card";
import { loadLastVintage } from "./scene";

export const autumn: Level = {
  ...autumnCard,
  look: {
    restingLight: { center: "#fff6e2", edge: "#d6c6ad" },
    sparkles: { kind: "light", main: "#e6e6a0", pale: "#fff3cf" },
  },
  loadScene: loadLastVintage,
  music: {
    menu: "/audio/music/dulcimer-innsbruck-slow.mp3",
    painting: "/audio/music/dulcimer-innsbruck.mp3",
    completion: "/audio/music/dulcimer-innsbruck-dance.mp3",
  },
  ambienceAfterColors: 2,
  ambience: "/audio/ambience/swinging-leaves.mp3",
  chimes: {},
};
