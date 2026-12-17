import { hillLevels } from "../../src/levels/large-blue-horses/music/breath";
import { checkScore } from "./checkScore";

await checkScore("large-blue-horses", "breath.mp3", "borodin-notturno.mp3", { cosy: 5, detailed: 5 }, hillLevels);
