import { buildRoom } from "../room/build";

await buildRoom("turner", "fighting-temeraire",
  ["estuary", "port", "post", "sail", "gulls", "tender", "dock", "coil", "lamp", "bell"],
  ["music/turner/astern.mp3", "music/scottish-adagio.mp3", "music/hebrides-opening.mp3", "ambience/tide.mp3"], {
    painting: "The Fighting Temeraire", artist: "J. M. W. Turner", year: "1839",
    liveId: "astern", paintingId: "adagio", finaleId: "hebrides", ambienceId: "tide",
    piece: "A Light Astern", time: "04:02", paintingTrack: "Mendelssohn · Adagio", finale: "Mendelssohn · The Hebrides",
    ambience: "Tide", ambienceHelp: "Tide adds the sound of the estuary from the game.",
    story: "The ship’s bell sounds in pairs. The harp borrows those two strokes and lets the second one ring across the water. In Old timber, listen for a change from F to F sharp as the light returns.",
    entrances: "The harp carries the melody and bass. Cello enters after 6% and the horn and flute trade calls after 29%. Only painting progress changes their balance.",
    credits: "Original music for Allegory. Instrument samples from VSCO 2 Community Edition, CC0. The Musopen Symphony Orchestra plays Mendelssohn’s Scottish Symphony and The Hebrides.",
  });
