const study = {
  id: "mona-lisa",
  artFolder: "art/",
  panelFolder: "../loggia/panels/",
  music: "riddle-and-mirror",
  ambience: "thin-stream",
  surfAt: 2,
  finale: "riddle-finale",
}
const elements = {
  mist: "Morning mist",
  valley: "Road and river",
  cypresses: "Cypresses",
  crags: "Limestone",
  woods: "Olive woods",
  bridge: "The bridge",
  column: "Tuscan columns",
  sill: "The sill",
  lift: "The screw lift",
  scroll: "Parchment and brush",
  rosemary: "Rosemary",
}
const rewards = [
  "Morning mist",
  "The far ridge",
  "A spring",
  "The first pool",
  "An ochre bluff",
  "Distant fields",
  "The high road",
  "Cypresses",
  "The lower road",
  "The rocky bank",
  "A second bend",
  "The western woods",
  "Parchment and brush",
  "The western slope",
  "The left base",
  "The left column",
  "A rosemary stem",
  "A fan of needles",
  "Limestone crags",
  "The east bank and base",
  "The right column",
  "The piers",
  "Flowering rosemary",
  "The bridge and its reflection",
]
const colors = {
  18: "2a222e 412a34 5e312a 4c3e40 604835 7d4a32 5a624f 785d35 895a2e 99622a 6e7c53 a87530 9a7e3d 878f5c c09333 a7a96f e1b547 f5d873"
    .split(" ")
    .map((hex) => "#" + hex),
  23: "2b1e39 292429 4a242f 3d2d37 592b29 4c3e40 62392d 614b37 7e4b30 595b4a 7d6035 5a6955 9d652a 677c5b 727c4f 9a7d3a 878f5c b48332 c59936 a7aa6f e3b436 ecc765 f9e27b"
    .split(" ")
    .map((hex) => "#" + hex),
}

const panelHeight = 0.86 * 542,
  panelWidth = (panelHeight * 920) / 1387
function smooth(t) {
  t = Math.max(0, Math.min(1, t))
  return t * t * (3 - 2 * t)
}

function composition(width, height, home) {
  const ui = height < 480 ? 0.75 : 1
  const camera = Math.min((width * 0.94) / panelWidth, (Math.max(height * 0.5, height - 178 * ui) * 0.86) / panelHeight)
  const scale = home ? camera : Math.min(camera, Math.max(width / 930, height / 1040))
  const w = width / scale,
    h = height / scale,
    mid = w / 2
  const top = (h - panelHeight) / 2 - (23 * ui) / scale,
    bottom = top + panelHeight
  const side = mid - panelWidth / 2
  const near = 1 - smooth((side - 95) / 165)
  const mix = (phone, wide) => wide + (phone - wide) * near
  // Lift the crossing into the open air before moving the banks inwards.
  const up = 1 - smooth((side - 198) / 74)
  const crossing = top + 321 - up * 422
  const river = mid + Math.min(342, Math.max(93, mid - 130))
  const road = mid - Math.min(404, Math.max(102, mid - 128))
  const lip = bottom + 146 + 78 * (1 - smooth((side - 174) / 115))
  const column = mix(-34, 17)
  const scroll = mid + mix(87, Math.min(237, mid - 99))
  const herb = mix(mid - 104, Math.min(211, mid - 254))
  return { w, h, mid, top, bottom, side, river, road, crossing, up, near, lip, column, scroll, herb }
}
