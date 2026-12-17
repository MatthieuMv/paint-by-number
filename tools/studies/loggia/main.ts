import { cues, duration, events, Horizons, loggiaLevels } from "../../../src/levels/mona-lisa/music/horizon";
import { startRoom } from "../room/controls";
import { scene } from "./scene";

startRoom({
  tracks: {
    live: { title: "The Other Horizon", length: duration, file: "horizon.mp3" },
    painting: { title: "Riddle and mirror", length: 317.151, file: "riddle-and-mirror.mp3" },
    finale: { title: "Riddle finale", length: 105.824, file: "riddle-finale.mp3" },
  },
  ambience: "thin-stream.mp3", orchestra: Horizons, levelsAt: loggiaLevels, scene, cues, events,
  channels: { wheel: "Viola organista", lute: "Lute", recorder: "Recorder" },
  descriptions: ["Two bowed lines on Leonardo’s keyboard", "Plucked strings tracing the river", "A second melody mirrors the first"],
});
