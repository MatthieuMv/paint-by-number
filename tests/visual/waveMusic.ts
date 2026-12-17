import { waveLevels } from "../../src/levels/great-wave/music/veranda";
import { checkScore } from "./checkScore";

await checkScore("great-wave", "veranda.mp3", "koto-shore.mp3", { cosy: 10, detailed: 5 }, waveLevels);
