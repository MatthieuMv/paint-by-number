const names = [
  "The hanging sheet", "A small visitor", "A closer look", "The balcony rail",
  "A strip of sea", "The lower rail", "The morning sky", "A line of hills",
  "The far shore", "The snow on Fuji", "The curtain rod", "An indigo curtain",
  "A circle of white", "A breath of wind", "The tea server", "The lacquer tray",
  "Porcelain bowls", "The server looks up", "Plovers over the bay", "The flock", "A little bow",
]
const colors = {
  12: "00588e 0078b5 567493 86867f 8da5b3 cfada2 bbb7a3 d9c59c add0d9 f8e2b4 f4e8cd e4f1ed".split(" "),
  20: "00538a 23608e 0076b5 317dab 7a7b78 677d98 6d8da5 929186 8ca4b2 8eafbf b0ad9a d9b5a6 9cc4cf cebda7 dac69c b2d7df d1dad3 f9e3b4 f5eace e6f4f0".split(" "),
}
const study = {
  painting: "great-wave",
  music: "koto-shore",
  ambience: "surf",
  ambienceAt: 2,
  finale: "music/sakura",
  finaleDuration: 1620,
  async prepare(scene, format, load) {
    const print = await load("../art/wave-veranda-" + format + ".webp")
    scene.paint = veranda(scene.querySelector("canvas"), format, print)
  },
}
