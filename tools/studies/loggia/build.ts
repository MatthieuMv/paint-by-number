import { buildRoom } from "../room/build";

await buildRoom("loggia", "mona-lisa",
  ["valley", "mist", "woods", "crags", "bridge", "column", "sill", "scroll", "rosemary"],
  ["music/loggia/smile.mp3", "music/riddle-and-mirror.mp3", "music/riddle-finale.mp3", "ambience/thin-stream.mp3"], {
    painting: "Mona Lisa", artist: "Leonardo da Vinci", year: "1503",
    liveId: "smile", paintingId: "mirror", finaleId: "finale", ambienceId: "stream",
    piece: "Before She Smiles", time: "04:05", paintingTrack: "Riddle and mirror", finale: "Riddle finale",
    ambience: "Stream", ambienceHelp: "Stream adds the sound of the water below the loggia.",
    story: "The piano waits a beat before climbing three notes. It reaches the fourth just as the bass steps down. Listen for the same gesture in minor in The sitter, then for the pause before the last answer in Almost.",
    entrances: "The cello enters after 8% of the scene and the viola after 30%. Only painting progress changes their balance. Try Silk with the piano alone, then bring the two bows into the phrase.",
    credits: "Original waltz for Allegory. Steinway B from VCSL and bowed strings from VSCO 2 Community Edition, CC0. The comparison tracks are the earlier arrangements of Leonardo’s musical riddle.",
  });
