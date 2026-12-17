import { trioAt, trioBlend } from "../../src/levels/starry-night/music/arrangement";
import { checkScore } from "./checkScore";

await checkScore("starry-night", "orchestra.mp3", "gymnopedie-1.mp3", { cosy: 7, detailed: 4 },
  progress => trioBlend(trioAt(progress)));
