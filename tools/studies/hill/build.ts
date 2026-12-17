import { buildRoom } from "../room/build";

await buildRoom("hill", "large-blue-horses",
  ["alps", "red", "green", "gold", "dusk", "poplar", "crown", "foal", "fan", "lily"],
  ["music/hill/breath.mp3", "music/borodin-notturno.mp3", "music/borodin-andante-end.mp3", "ambience/mountain-air.mp3"], {
    painting: "The Large Blue Horses", artist: "Franz Marc", year: "1911",
    liveId: "breath", paintingId: "notturno", finaleId: "andante", ambienceId: "air",
    piece: "Where the Hills Breathe", time: "04:09", paintingTrack: "Borodin · Notturno", finale: "Borodin · Andante",
    ambience: "Mountain air", ambienceHelp: "Mountain air adds the hillside ambience from the game.",
    story: "The piano traces the curve of a sleeping foal’s back. Its opening phrase lasts seven seconds, one long breath. Listen for the melody descending in minor at the pass, then returning in sunlight at the end.",
    entrances: "The piano holds both tune and bass. Cello and viola start to rise after 6% and the horn follows after 31%. Only painting progress changes their balance.",
    credits: "Original music for Allegory. Steinway B from VCSL and orchestral samples from VSCO 2 Community Edition, CC0. The comparison recordings are by the Musopen String Quartet.",
  });
