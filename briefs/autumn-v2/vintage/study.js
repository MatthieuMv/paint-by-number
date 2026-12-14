const names = [
  "The old vine easel", "The climbing vine", "A leaf unfurls", "A fork in the vine",
  "The stone sill", "An opening to the sky", "The harvest ledge", "Grape leaves",
  "A handful of grapes", "The far ridge", "A hanging bunch", "The eastern sill",
  "A fallen leaf", "A climbing tendril", "Russet leaves", "The mist lifts",
  "The high grapes", "The harvest gathers", "The vineyard rows", "Evening clouds",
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
      load("../../easels/painted/box-c-front-" + format + ".webp"),
    ])
    const canvas = scene.querySelector("canvas")
    const scenery = document.createElement("canvas")
    scenery.width = painted.naturalWidth
    scenery.height = painted.naturalHeight
    scenery.getContext("2d").drawImage(ground, 0, 0, scenery.width, scenery.height)
    let render, showingStand
    scene.paint = position => {
      const withStand = standToggle.checked && scene.parentElement.dataset.mode !== "empty"
      if (showingStand !== withStand) {
        showingStand = withStand
        render = vineyard(canvas, format, withStand ? painted : scenery, painted)
      }
      render(position)
    }
  },
}
const standToggle = document.getElementById("easel-toggle")
standToggle.onchange = () => show(+step.value)
