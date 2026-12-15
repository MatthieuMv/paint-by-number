import type { PaintingCard } from "../level";

export const PANEL_WIDTH = 0.86 * 542 * 3760 / 4460;

export const girlWithAPearlEarringCard: PaintingCard = {
  identifier: "girl-with-a-pearl-earring",
  texts: {
    en: {
      title: "Girl with a Pearl Earring",
      artist: "Johannes Vermeer",
      origin: "Delft, about 1665",
      story:
        "Nobody knows who she was. She is not a portrait, but the study of a face, in clothes that nobody wore in Delft. The dark behind her was once a green curtain, and the blue of her scarf comes from lapis lazuli, a stone from Afghanistan. In 1881 she was sold in The Hague for two guilders and thirty cents. " +
        "Look for the window in the glaze of the jug. Follow the light across her cheek to the pearl. How much of its outline can you see?",
      closingLine: "“A touch of white, and the pearl hangs in the air.”",
      closingCredit: "Allegory",
    },
    fr: {
      title: "La Jeune Fille à la perle",
      artist: "Johannes Vermeer",
      origin: "Delft, vers 1665",
      story:
        "Personne ne sait qui elle était. Ce n’est pas un portrait, mais l’étude d’un visage, dans des habits que personne ne portait à Delft. Le noir derrière elle était autrefois un rideau vert, et le bleu de son foulard vient du lapis-lazuli, une pierre d’Afghanistan. En 1881, elle est vendue à La Haye pour deux florins et trente cents. " +
        "Regardez la petite fenêtre qui se reflète dans l’émail de la cruche. Suivez la lumière sur sa joue, jusqu’à la perle. Où en devinez-vous le contour ?",
      closingLine: "« Une touche de blanc, et la perle reste en suspens. »",
      closingCredit: "Allégorie",
    },
  },
  maxSheetWidth: (width, height) => PANEL_WIDTH * Math.max(width / 815, height / 990),
  folder: import.meta.env.MODE === "room-study" ? import.meta.env.BASE_URL + "paintings/girl-with-a-pearl-earring" : "/paintings/girl-with-a-pearl-earring",
  aspect: 3760 / 4460,
  background: "#171310",
};
