import { cues, duration, events, Veranda, waveLevels } from "../../../src/levels/great-wave/music/veranda";
import { startRoom } from "../room/controls";
import { scene } from "./scene";

startRoom({
  tracks: {
    live: { title: "Before the Tea Cools", length: duration, file: "veranda.mp3" },
    painting: { title: "Koto at the shore", length: 277.761, file: "koto-shore.mp3" },
    finale: { title: "Sakura Sakura", length: 117.073, file: "sakura.mp3" },
  },
  ambience: "surf.mp3", orchestra: Veranda, levelsAt: waveLevels, scene, cues, events,
  channels: { koto: "Koto", strings: "Strings", flute: "Flute" },
  descriptions: ["Plucked melody and low answers", "Cello and viola", "Countermelody above the koto"],
});
