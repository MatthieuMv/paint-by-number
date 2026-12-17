import { kleeLevels } from "../../src/levels/red-balloon/music/sky";
import { checkScore } from "./checkScore";

await checkScore("red-balloon", "sky.mp3", "bars-inventions.mp3", { cosy: 5, detailed: 5 }, kleeLevels);
