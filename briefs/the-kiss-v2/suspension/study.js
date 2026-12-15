const rewards = [
  "A sky of deep teal",
  "A shelf of moss",
  "The first gold thread",
  "Wildflowers",
  "A second ledge",
  "Lilac bells",
  "The gilded bough",
  "The eastern flowers",
  "Olive leaves",
  "A ribbon of gold",
  "Cornflowers",
  "Falling petals",
  "Hanging chains",
  "A second bough",
  "The olive clusters",
  "The meadow joins",
  "The reaching branch",
  "The high meadow",
  "The eastern crown",
  "Wisteria",
  "The last branch",
  "The long cascade",
  "A crescent in gold",
]
const colors = {
  21: "46131d 442313 775318 954d17 5c6f37 8d6616 3450b4 db4e3d a27b1d b467ac 8d8296 bb7b00 978967 849347 b58b76 c5991c b5a19d c8a55c dba972 e4bc00 f0dbad"
    .split(" ")
    .map((hex) => "#" + hex),
  22: "46181a 4a2f28 704b17 944c10 7f5a16 8f6918 3450b4 6d8243 dd4333 a27b1d b766ab bc7b00 91859d 859b38 b78e78 a39b6e af9e9a cc9d0f cba557 e1b07c e4bc00 f3ddac"
    .split(" ")
    .map((hex) => "#" + hex),
}
const study = {
  id: "the-kiss",
  music: "brahms-trio-adagio",
  ambience: "gold-room",
  chime: "glass-painting-finished",
  finaleDuration: 3000,
  artFolder: "art/",
  panelFolder: "../meadow/panels/",
}
const elements = {
  sky: "Teal ground",
  bough: "Boughs and suspension",
  shelf: "Walnut shelf",
  brush: "Paintbrush and petals",
  moss: "Moss and gold",
  flowers: "Wildflowers",
  blue: "Cornflowers",
  leaves: "Gilt leaves",
  olives: "Olives",
  trail: "Trailing vines",
  bells: "Wisteria",
}
const panelHeight = 0.86 * 542
const panelWidth = (panelHeight * 920) / 923
function smooth(fraction) {
  const t = Math.max(0, Math.min(1, fraction))
  return t * t * (3 - 2 * t)
}
function composition(width, height, home) {
  const ui = height < 480 ? 0.75 : 1
  const camera = Math.min((width * 0.94) / panelWidth, (Math.max(height * 0.5, height - 178 * ui) * 0.86) / panelHeight)
  const scale = home ? camera : Math.min(camera, Math.max(width / 945, height / 1190))
  const w = width / scale,
    h = height / scale
  const mid = w / 2,
    side = mid - panelWidth / 2
  const top = (h - panelHeight) / 2 - (23 * ui) / scale,
    bottom = top + panelHeight
  const close = 1 - smooth((side - 48) / 256)
  // Keep the cut ends of the boughs outside the view and the hooks on the wood.
  const hook = Math.min(387, side - 22 + close * 61)
  const boughX = hook - 470
  const boughY = Math.max(-13, top * (0.32 + close * 0.035) - 36)
  const high = 1 - smooth((side - 112) / 232)
  const turf = bottom - 18 + 64 * high
  return { w, h, top, bottom, mid, side, hook, boughX, boughY, turf, high, close }
}
