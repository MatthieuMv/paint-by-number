import { buildRoom } from "../room/build";

await buildRoom("loggia", "mona-lisa",
  ["valley", "mist", "woods", "crags", "bridge", "column", "sill", "scroll", "rosemary"],
  ["music/loggia/horizon.mp3", "music/riddle-and-mirror.mp3", "music/riddle-finale.mp3", "ambience/thin-stream.mp3"], {
    painting: "Mona Lisa", artist: "Leonardo da Vinci", year: "1503",
    liveId: "horizon", paintingId: "mirror", finaleId: "finale", ambienceId: "stream",
    piece: "The Other Horizon", time: "04:10", paintingTrack: "Riddle and mirror", finale: "Riddle finale",
    ambience: "Stream", ambienceHelp: "Stream adds the sound of the water below the loggia.",
    story: "Leonardo hid twelve musical notes in a picture riddle. The viola organista plays them over a moving bass. Listen for the recorder coming down as the keys climb, like the two horizons on either side of the portrait.",
    entrances: "The lute enters after 8% of the scene. The recorder follows after 30%. Only painting progress changes their balance. Try the opening with the recorder on its own, then bring the keyboard back.",
    credits: "New variations for Allegory on the twelve notes of Leonardo’s riddle. All instruments are synthesized at A = 415 Hz. The earlier arrangements for viola organista are available for comparison.",
  });
