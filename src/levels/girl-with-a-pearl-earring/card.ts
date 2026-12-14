import type { PaintingCard } from "../level";

/** Keep the camera obscura in release builds while the new artwork is under review. */
export const ROOM_STUDY = import.meta.env.DEV || import.meta.env.MODE === "room-study";

export const girlWithAPearlEarringCard: PaintingCard = {
  identifier: "girl-with-a-pearl-earring",
  texts: {
    en: {
      title: "Girl with a Pearl Earring",
      artist: "Johannes Vermeer",
      origin: "Delft, about 1665",
      story:
        "Nobody knows who she was. She is not a portrait, but the study of a face, in clothes that nobody wore in Delft. The dark behind her was once a green curtain, and the blue of her scarf comes from lapis lazuli, a stone from Afghanistan. In 1881 she was sold in The Hague for two guilders and thirty cents. " +
        (ROOM_STUDY
          ? "Look for the window in the glaze of the jug. Follow the light across her cheek to the pearl. How much of its outline can you see?"
          : "The town that appears upside down on the wall is his View of Delft, as a camera obscura would show it: a dark room with a small hole that lets the light in. Some think that he used one. Nothing proves it."),
      closingLine: ROOM_STUDY ? "“A touch of white, and the pearl hangs in the air.”" : "“Ever since I saw the View of Delft in the museum in The Hague, I have known that I had seen the most beautiful painting in the world.”",
      closingCredit: ROOM_STUDY ? "Allegory" : "Marcel Proust, letter to Jean-Louis Vaudoyer, May 1921",
    },
    fr: {
      title: "La Jeune Fille à la perle",
      artist: "Johannes Vermeer",
      origin: "Delft, vers 1665",
      story:
        "Personne ne sait qui elle était. Ce n’est pas un portrait, mais l’étude d’un visage, dans des habits que personne ne portait à Delft. Le noir derrière elle était autrefois un rideau vert, et le bleu de son foulard vient du lapis-lazuli, une pierre d’Afghanistan. En 1881, elle est vendue à La Haye pour deux florins et trente cents. " +
        (ROOM_STUDY
          ? "Regardez la petite fenêtre qui se reflète dans l’émail de la cruche. Suivez la lumière sur sa joue, jusqu’à la perle. Où en devinez-vous le contour ?"
          : "La ville qui apparaît à l’envers sur le mur est sa Vue de Delft, comme la montrerait une chambre noire : une pièce sombre où la lumière entre par un petit trou. Certains pensent qu’il s’en est servi. Rien ne le prouve."),
      closingLine: ROOM_STUDY ? "« Une touche de blanc, et la perle reste en suspens. »" : "« Depuis que j’ai vu au musée de La Haye la Vue de Delft, j’ai su que j’avais vu le plus beau tableau du monde. »",
      closingCredit: ROOM_STUDY ? "Allégorie" : "Marcel Proust, lettre à Jean-Louis Vaudoyer, mai 1921",
    },
  },
  folder: "/paintings/girl-with-a-pearl-earring",
  aspect: 3760 / 4460,
  background: "#171310",
};
