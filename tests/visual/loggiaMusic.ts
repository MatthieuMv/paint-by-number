import { loggiaLevels } from "../../src/levels/mona-lisa/music/smile";
import { checkScore } from "./checkScore";

// Both cuts reveal 12 of the 23 elements by the first color at or past halfway.
await checkScore("mona-lisa", "smile.mp3", "riddle-and-mirror.mp3", { cosy: 5, detailed: 5 }, loggiaLevels, 53);
