import { cues, duration, events, Rooftops, kleeLevels } from "../../../src/levels/red-balloon/music/sky";
import { startRoom } from "../room/controls";
import { scene } from "./scene";

startRoom({
  tracks: {
    live: { title: "A Pocketful of Sky", length: duration, file: "sky.mp3" },
    painting: { title: "Bach · Four inventions", length: 498.471, file: "bars-inventions.mp3" },
    finale: { title: "Bach · Invention No. 8", length: 77.439, file: "bars-invention-8.mp3" },
  },
  ambience: "studio-paper.mp3", orchestra: Rooftops, levelsAt: kleeLevels, scene, cues, events,
  channels: { bars: "Wooden bars", cello: "Cello", flute: "Flute" },
  descriptions: ["A skipping tune and a rocking bass", "A long bow across the short strokes", "An answer above the rooftops"],
});
