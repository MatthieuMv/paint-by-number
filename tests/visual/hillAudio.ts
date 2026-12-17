/** Check actual sample boundaries in Chromium, including the two simultaneous
 * bowed entries at 128.895 s that previously let a raw frame through. */
import { checkScoreAudio } from "./checkScoreAudio";

await checkScoreAudio("/src/levels/large-blue-horses/music/breath.ts", "Hillside", "/audio/music/hill/breath.mp3");
