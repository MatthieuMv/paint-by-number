const names = [
  "Morning mist", "The far ridge", "A spring", "The first pool", "An ochre bluff", "Distant fields",
  "The high road", "Cypresses", "The lower road", "The rocky bank", "A second bend",
  "The western woods", "A grove below", "The western slope", "The left base", "The left column",
  "A rosemary stem", "A fan of needles", "Limestone crags", "The east bank and base", "The right column",
  "The piers", "Flowering rosemary", "The bridge and its reflection",
]
const colors = {
  18: "2a222e 412a34 5e312a 4c3e40 604835 7d4a32 5a624f 785d35 895a2e 99622a 6e7c53 a87530 9a7e3d 878f5c c09333 a7a96f e1b547 f5d873".split(" "),
  23: "2b1e39 292429 4a242f 3d2d37 592b29 4c3e40 62392d 614b37 7e4b30 595b4a 7d6035 5a6955 9d652a 677c5b 727c4f 9a7d3a 878f5c b48332 c59936 a7aa6f e3b436 ecc765 f9e27b".split(" "),
}
const study = {
  painting: "mona-lisa",
  music: "riddle-and-mirror",
  ambience: "thin-stream",
  ambienceAt: 2,
  finale: "music/riddle-finale",
  finaleDuration: 1450,
  async prepare(scene, format, load) {
    const [mist, valley, art] = await Promise.all([load("mist-" + format + ".webp"), load("valley-" + format + ".webp"), load("../loggia-" + format + ".webp")])
    scene.paint = landscape(scene.querySelector("canvas"), format, mist, valley, art)
  },
}
