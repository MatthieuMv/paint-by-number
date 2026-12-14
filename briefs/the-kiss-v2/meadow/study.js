const names = [
  "A sky of deep teal", "A shelf of moss", "The first gold thread", "Wildflowers", "A second ledge",
  "Lilac bells", "The gilded bough", "The eastern flowers", "Olive leaves", "A ribbon of gold",
  "Cornflowers", "Falling petals", "Hanging chains", "A second bough", "The olive clusters",
  "The meadow joins", "The reaching branch", "The high meadow", "The eastern crown",
  "Wisteria", "The last branch", "The long cascade", "A crescent in gold",
]
const colors = {
  21: "46131d 442313 775318 954d17 5c6f37 8d6616 3450b4 db4e3d a27b1d b467ac 8d8296 bb7b00 978967 849347 b58b76 c5991c b5a19d c8a55c dba972 e4bc00 f0dbad".split(" "),
  22: "46181a 4a2f28 704b17 944c10 7f5a16 8f6918 3450b4 6d8243 dd4333 a27b1d b766ab bc7b00 91859d 859b38 b78e78 a39b6e af9e9a cc9d0f cba557 e1b07c e4bc00 f3ddac".split(" "),
}
const study = {
  painting: "the-kiss",
  music: "brahms-trio-adagio",
  ambience: "gold-room",
  ambienceAt: 0,
  finale: "effects/glass-painting-finished",
  finaleDuration: 3000,
  followChord: true,
  async prepare(scene, format, load) {
    const painting = await load("../garden-" + format + ".webp")
    scene.paint = meadow(scene.querySelector("canvas"), format, painting)
  },
}
