import { cues, duration, events, Hillside, hillLevels } from "../../../src/levels/large-blue-horses/music/breath";
import { startRoom } from "../room/controls";
import { scene } from "./scene";

startRoom({
  tracks: {
    live: { title: "Where the Hills Breathe", length: duration, file: "breath.mp3" },
    painting: { title: "Borodin · Notturno", length: 547.36, file: "borodin-notturno.mp3" },
    finale: { title: "Borodin · Andante", length: 173.834, file: "borodin-andante-end.mp3" },
  },
  ambience: "mountain-air.mp3", orchestra: Hillside, levelsAt: hillLevels, scene, cues, events,
  channels: { piano: "Piano", strings: "Strings", horn: "Horn" },
  descriptions: ["A rocking bass and a descending melody", "Cello and viola moving under the tune", "A French horn answering from afar"],
});
