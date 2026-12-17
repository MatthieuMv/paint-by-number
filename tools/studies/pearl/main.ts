import { cues, duration, events, Thread, pearlLevels } from "../../../src/levels/girl-with-a-pearl-earring/music/thread";
import { startRoom } from "../room/controls";
import { scene } from "./scene";

startRoom({
  tracks: {
    live: { title: "A Thread of Light", length: duration, file: "thread.mp3" },
    painting: { title: "Daphne", length: 193.173, file: "lute-daphne.mp3" },
    finale: { title: "The English Nightingale", length: 87.196, file: "lute-nightingale.mp3" },
  },
  ambience: "quiet-room.mp3", orchestra: Thread, levelsAt: pearlLevels, scene, cues, events,
  channels: { lute: "Lute", cello: "Cello", organ: "Organ" },
  descriptions: ["Melody and plucked bass", "A low, bowed answer", "A soft line on the chamber organ"],
});
