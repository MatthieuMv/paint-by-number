const study = {
  id: "girl-with-a-pearl-earring", artFolder: "art/",
  music: "lute-daphne", ambience: "quiet-room", finale: "lute-nightingale",
}
const elements = {
  plaster: "Plaster", window: "Leaded glass", oak: "Oak table", stand: "Oak stand",
  linen: "Linen", jug: "Jug and lid", velvet: "Velvet", brush: "Brush",
}
const rewards = [
  "The oak stand", "An oak jamb", "A pane of daylight", "The sill", "An open shutter",
  "The iron hinge", "Light on the plaster", "The grain of the oak", "The edge of the table",
  "Linen", "A fallen fold", "Earthenware", "The glazed handle", "A pewter lid",
  "The reflected window", "Ultramarine", "Gathered velvet", "Cobalt glass", "Amber glass",
  "A brush put down", "The silk thread", "Ivory pearls", "A gold clasp", "A drop pearl", "Morning",
]
const colors = {
  18: ["#182033","#1e2b15","#393022","#462d0a","#50462b","#364e60","#694d33","#75623a","#b25b44","#9d7956","#a68953","#8ca3b2","#cf9d4b","#c9a07e","#dc9882","#e3c085","#f1c3a8","#dcd8c1"],
  24: ["#0f1e3b","#19301b","#382f22","#51300b","#4f3922","#1a435e","#4d452a","#655229","#6d4e32","#455a6b","#856649","#826f48","#b25b44","#a37e59","#aa8c54","#7998af","#be9877","#d19d4b","#db9883","#a2b2b8","#deb08e","#e3c085","#f6cab2","#dcd8c1"],
}

const panelHeight = .86 * 542, panelWidth = panelHeight * 3760 / 4460
function smooth(t) {
  t = Math.max(0, Math.min(1, t))
  return t * t * (3 - 2 * t)
}
function composition(width, height, home) {
  const ui = height < 480 ? .75 : 1
  const camera = Math.min(width * .94 / panelWidth, Math.max(height * .5, height - 178 * ui) * .86 / panelHeight)
  const scale = home ? camera : Math.min(camera, Math.max(width / 815, height / 990))
  const w = width / scale, h = height / scale
  const side = (w - panelWidth) / 2
  const top = (h - panelHeight) / 2 - 23 * ui / scale, bottom = top + panelHeight
  const narrow = 1 - smooth((side - 88) / 100)
  const mix = (near, far) => far + (near - far) * narrow
  const ledge = bottom + 1
  const sill = mix(top + 108, bottom - 117)
  const pearls = mix(w * .536, w / 2)
  // Bring the handle into view below the portrait, leaving room for the first bead.
  const jug = mix(Math.min(70, pearls - 185), Math.max(27, Math.min(side - 95, side * .47)))
  const foot = mix(bottom + 237, bottom + 44)
  const hem = mix(bottom + 186, bottom + 72)
  const front = mix(bottom + 266, bottom + 111)
  const necklace = mix(bottom + 143, bottom + 83)
  return {
    w, h, top, bottom, side, ledge, front, sill, jug, foot, hem, pearls, necklace,
    windowX: mix(-74, -45), velvetX: mix(w - 110, w - 208),
    brushX: mix(w * .53, w / 2 + Math.min(290, side + 76)), brushY: mix(bottom + 98, bottom + 78),
    linenX: mix(-204, -61), linenY: mix(bottom + 257, bottom + 119),
  }
}
