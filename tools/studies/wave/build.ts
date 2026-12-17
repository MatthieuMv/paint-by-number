import { buildRoom } from "../room/build";

await buildRoom("wave", "great-wave",
  ["bay", "fuji", "pine", "sail", "plovers", "cape", "rail", "child", "server", "tray", "cup", "deck"],
  ["music/wave/veranda.mp3", "music/koto-shore.mp3", "music/sakura.mp3", "ambience/surf.mp3"], {
    painting: "The Great Wave", artist: "Katsushika Hokusai", year: "1831",
    liveId: "veranda", paintingId: "shore", finaleId: "sakura", ambienceId: "surf",
    piece: "Before the Tea Cools", time: "03:57", paintingTrack: "Koto at the shore", finale: "Sakura Sakura",
    ambience: "Surf", ambienceHelp: "Surf adds the sound of the bay.",
    story: "A child leans closer to the wave. The server stops with the tea. A short question on the koto passes between them, then comes back an octave lower as they bow.",
    entrances: "The bowed strings join after the first scene entrance. The flute answers after the sky appears. Raising painting progress brings all three to full level.",
    credits: "Original composition for Allegory. Synthesized koto with sampled cello, viola and flute from VSCO 2 Community Edition, CC0.",
  });
