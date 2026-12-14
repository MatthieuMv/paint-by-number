const names = [
  "The shadowed loggia", "The old vine", "A leaf unfurls", "A fork in the vine",
  "The stone sill", "An opening to the sky", "Woven willow", "Grape leaves",
  "A handful of grapes", "The far ridge", "A hanging bunch", "The eastern sill",
  "A fallen leaf", "A climbing tendril", "Russet leaves", "The mist lifts",
  "The high grapes", "The basket fills", "The vineyard rows", "Evening clouds",
  "The copper ewer", "Spilled grapes", "The last bunch", "The passing swallow",
]
const colors = {
  18: "2b1b13 461f23 581c00 273327 48340f 694c23 5e5a51 47662c be1718 984a19 8f8592 966e2c 889c3a e88051 c19649 df9d17 dbd05c ded5aa".split(" "),
  23: "17161b 291a14 3d1b20 202e25 432902 641600 34333f 483712 654921 61594d bb0c16 46672c 9d501c 946c20 916d36 8f8592 889c3a b68f40 e87f50 df9f1f e6ae6a dcd25d dfd5a7".split(" "),
}
const study = {
  painting: "autumn",
  music: "dulcimer-innsbruck",
  ambience: "swinging-leaves",
  ambienceAt: 2,
  finale: "music/dulcimer-innsbruck-dance",
  finaleDuration: 2800,
  async prepare(scene, format, load) {
    const [ground, painted] = await Promise.all([
      load("../vine-" + format + ".webp"),
      load("../../easels/painted/box-" + format + ".webp"),
    ])
    const canvas = scene.querySelector("canvas")
    let render, showingBox
    scene.paint = position => {
      const withBox = boxToggle.checked && scene.parentElement.dataset.mode !== "empty"
      if (showingBox !== withBox) {
        showingBox = withBox
        render = vineyard(canvas, format, ground, withBox ? painted : null)
      }
      render(position)
    }
  },
}
const boxToggle = document.getElementById("easel-toggle")
boxToggle.onchange = () => show(+step.value)
