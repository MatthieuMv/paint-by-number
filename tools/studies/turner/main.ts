import { cues, duration, events, Estuary, turnerLevels } from "../../../src/levels/fighting-temeraire/music/astern";
import { startRoom } from "../room/controls";
import { scene } from "./scene";

startRoom({
  tracks: {
    live: { title: "A Light Astern", length: duration, file: "astern.mp3" },
    painting: { title: "Mendelssohn · Adagio", length: 336.1, file: "scottish-adagio.mp3" },
    finale: { title: "Mendelssohn · The Hebrides", length: 76, file: "hebrides-opening.mp3" },
  },
  ambience: "tide.mp3", orchestra: Estuary, levelsAt: turnerLevels, scene, cues, events,
  channels: { harp: "Harp", cello: "Cello", winds: "Winds" },
  descriptions: ["Paired strokes over a rolling bass", "A long bowed line against the tide", "Horn and flute across the water"],
});
