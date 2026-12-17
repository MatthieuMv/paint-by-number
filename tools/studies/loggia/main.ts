import { cues, duration, events, Portrait, loggiaLevels } from "../../../src/levels/mona-lisa/music/smile";
import { startRoom } from "../room/controls";
import { scene } from "./scene";

startRoom({
  tracks: {
    live: { title: "Before She Smiles", length: duration, file: "smile.mp3" },
    painting: { title: "Riddle and mirror", length: 317.151, file: "riddle-and-mirror.mp3" },
    finale: { title: "Riddle finale", length: 105.824, file: "riddle-finale.mp3" },
  },
  ambience: "thin-stream.mp3", orchestra: Portrait, levelsAt: loggiaLevels, scene, cues, events,
  channels: { piano: "Piano", cello: "Cello", viola: "Viola" },
  descriptions: ["A rising tune over a slow waltz", "A low melody beneath the piano", "A soft answer between the two lines"],
});
