import { buildRoom } from "../room/build";

await buildRoom("klee", "red-balloon",
  ["sky", "house", "chimneys", "pair", "tower", "tiles", "child", "cat", "star"],
  ["music/klee/sky.mp3", "music/bars-inventions.mp3", "music/bars-invention-8.mp3", "ambience/studio-paper.mp3"], {
    painting: "Red Balloon", artist: "Paul Klee", year: "1922",
    liveId: "sky", paintingId: "inventions", finaleId: "finale", ambienceId: "paper",
    piece: "A Pocketful of Sky", time: "03:50", paintingTrack: "Bach · Four inventions", finale: "Bach · Invention No. 8",
    ambience: "Studio", ambienceHelp: "Studio adds the quiet rustle of paper.",
    story: "Two soft mallets play a game. One rocks back and forth while the other skips up a fifth. In Swifts they briefly count the same six notes in different ways. Listen for three pairs against two groups of three.",
    entrances: "The cello comes in after 8% of the scene and the flute after 30%. Try The thread at halfway, then bring the flute forward to hear it finish the tune.",
    credits: "Original music for Allegory. Synthesized wooden bars with sampled cello and flute from VSCO 2 Community Edition (CC0). The earlier Bach arrangements use Allen Garvin’s public domain transcriptions.",
  });
