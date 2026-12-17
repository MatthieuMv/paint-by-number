import { buildRoom } from "../room/build";

await buildRoom("pearl", "girl-with-a-pearl-earring",
  ["plaster", "oak", "window", "velvet", "linen", "jug", "brush"],
  ["music/pearl/thread.mp3", "music/lute-daphne.mp3", "music/lute-nightingale.mp3", "ambience/quiet-room.mp3"], {
    painting: "Girl with a Pearl Earring", artist: "Johannes Vermeer", year: "1665",
    liveId: "thread", paintingId: "daphne", finaleId: "nightingale", ambienceId: "roomTone",
    piece: "A Thread of Light", time: "04:12", paintingTrack: "Daphne", finale: "The English Nightingale",
    ambience: "Room tone", ambienceHelp: "Room tone adds the distant water from the game.",
    story: "A lute plays the opening of Daphne. Listen for the same notes in the last passage, where the final chord turns from minor to major like the small white glint on the pearl.",
    entrances: "The lute carries the tune and bass. Cello joins after 8% and a small chamber organ answers after 29%. Each voice reaches full strength on the last color.",
    credits: "New variations for Allegory on Daphne from Jacob van Eyck’s Der Fluyten Lust-hof. Synthesized lute and organ with sampled cello from VSCO 2 Community Edition, CC0.",
  });
