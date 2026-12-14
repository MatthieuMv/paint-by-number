const study = {
  id: "great-wave", music: "koto-shore", ambience: "surf", surfAt: 2, finale: "sakura",
  asset: (name, painting) => name === "clip" ? painting + "scene/clip.webp" : "art/" + name + ".webp",
}
const elements = {
  child: "Child", server: "Tea server", tray: "Tray", cup: "Porcelain",
  curtain: "Curtain", pine: "Pine", cape: "Headland", fuji: "Mount Fuji",
  sail: "Sails", plovers: "Plovers", bay: "Sky and sea", rail: "Rail",
  beam: "Timbers", deck: "Floor", clip: "Pegs and cord",
}
const rewards = [
  "The hanging sheet", "A small visitor", "A closer look", "The balcony rail",
  "A strip of sea", "The first sail", "Morning air", "The headland",
  "The pine", "The snow on Fuji", "Sails in the distance", "The curtain rod",
  "An indigo curtain", "A breath of wind", "The tea server", "The lacquer tray",
  "Tea for two", "The last bowl", "The server looks up", "Plovers over the bay", "A little bow",
]
const colors = {
  12: ["#00588e","#0078b5","#567493","#86867f","#8da5b3","#cfada2","#bbb7a3","#d9c59c","#add0d9","#f8e2b4","#f4e8cd","#e4f1ed"],
  20: ["#00538a","#23608e","#0076b5","#317dab","#7a7b78","#677d98","#6d8da5","#929186","#8ca4b2","#8eafbf","#b0ad9a","#d9b5a6","#9cc4cf","#cebda7","#dac69c","#b2d7df","#d1dad3","#f9e3b4","#f5eace","#e6f4f0"],
}

// The camera's home view, in pixels of the 1280 × 720 reference composition.
// A single unit scales every dimension. The opening can extend above and below.
const paperHeight = .86 * (720 - 66 - 112)
const paperWidth = paperHeight * 920 / 616
const sizes = {
  child: 310, server: 315, tray: 54, cup: 32, pine: 155, cape: 150,
  fuji: 88, sail: 41, plovers: 44, curtain: 198, beam: 45, rail: 137, deck: 178, clip: 40,
}
function smooth(start, end, value) {
  const part = Math.max(0, Math.min(1, (value - start) / (end - start)))
  return part * part * (3 - 2 * part)
}
function composition(width, height, home) {
  const controls = height < 480 ? .75 : 1
  const camera = Math.min(width * .94 / paperWidth, Math.max(height * .5, height - 178 * controls) * .86 / paperHeight)
  // Pull the whole study back on nearly square screens. The unmodified game
  // camera is available for comparison. Never fit a figure independently.
  const scale = home ? camera : Math.min(camera, Math.max(width / 1110, height / 1200))
  const w = width / scale, h = height / scale
  const top = (h - paperHeight) / 2 - 23 * controls / scale
  const bottom = top + paperHeight
  const side = (w - paperWidth) / 2
  const tucked = 1 - smooth(95, 197, side)
  const below = tucked * smooth(115, 270, h - bottom)
  const above = tucked * smooth(110, 255, top)
  const openFloor = bottom + 120 + Math.min(42, (h - bottom - 150) * .25)
  const lowFloor = bottom + 352 + Math.max(0, h - bottom - 440) * .18
  // Keep the head outside the paper until the whole head can pass below the weight.
  const feet = openFloor + Math.min(1, below * 2.2) * (lowFloor - openFloor)
  const edge = Math.min(side - 99, side * .65)
  const child = edge + smooth(.45, 1, below) * (w * .215 - edge)
  const serverEdge = Math.min(side - 144, side * .52)
  const server = w - serverEdge + smooth(.45, 1, below) * (serverEdge - w * .215)
  const horizon = top + 208 - above * (208 + Math.max(72, top * .37))
  const mountain = w - Math.min(200, Math.max(109, side * .55)) - smooth(.5, 1, above) * (w * .31 - 109)
  const sky = Math.max(113, horizon - 125)
  return {
    w, h, top, bottom, side, feet, floor: feet - 74, child, server, horizon, mountain,
    pineBase: horizon + 16, tray: server - 194, birdX: Math.min(w - 76, mountain + 87 - above * 35), sky,
    curtain: 18 - 24 * tucked, sail: Math.min(w - 43, mountain + 101), above,
  }
}
