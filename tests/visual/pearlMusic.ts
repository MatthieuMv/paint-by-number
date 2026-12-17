import { pearlLevels } from "../../src/levels/girl-with-a-pearl-earring/music/thread";
import { checkScore } from "./checkScore";

await checkScore("girl-with-a-pearl-earring", "thread.mp3", "lute-daphne.mp3", { cosy: 5, detailed: 5 }, pearlLevels);
