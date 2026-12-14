const study = { id: "starry-night", music: "gymnopedie-1", ambience: "night" }
const colors = { 18: ["#242730","#362b23","#0e4164","#354145","#195485","#59523e","#395f74","#356a93","#587d87","#5380a1","#71897c","#9f9036","#81a0b5","#93a870","#93ab92","#e8b01d","#cbd0ae","#d7d176"], 30: ["#20222a","#292522","#3f2d23","#1a374f","#393d36","#00406f","#264c69","#364e59","#0c5088","#5d5443","#145a8d","#386074","#366585","#4f6468","#346d99","#51727c","#6f796e","#4a7da4","#578394","#6f9184","#948d42","#6692ab","#899c6f","#84a1ba","#82ad85","#94a89a","#e8ae1b","#b7c3c6","#d0cb71","#c8cea9"] }
// One image per element, including the sky. All coordinates below are viewport pixels.
const elements = {
  sky: "Blue sky", ground: "Hills and meadow", village: "Village", hay: "Haystack",
  star: "Stars", moon: "Crescent",
  cypress: "Cypress", chair: "Chair and hat", stand: "Easel", lantern: "Lantern",
  iris: "Irises", poppies: "Poppies", wheat: "Wheat",
}
const rewards = [
  "The lantern and the easel", "The first irises", "A wisp of wheat", "The evening star",
  "A strip of gold", "Poppies in the grass", "Wind over the hill", "The second star",
  "A village below", "Blue in the west", "A little haystack", "A young cypress",
  "Wheat on the right", "Light in the east", "The tree rises", "A small constellation",
  "The high branches", "The tip of the cypress", "Poppies by the path", "The great spiral",
  "Another cluster of irises", "A star in the east", "Wheat in the lantern light",
  "The painter’s chair", "A light in the steeple", "Wheat by the chair", "The red flowers",
  "One last star", "A gust through the field", "The crescent", "Moonlight over the meadow",
]

// Work in the approved 1280 × 720 painting's coordinates. Resizing changes the
// visible bounds of the scene. The paper and every painted object share one scale.
const W = 1280, H = 720
const ph = .86 * (H - 178), pw = ph * 920 / 726
const topEdge = H / 2 - 23 - ph / 2, bottom = topEdge + ph
const side = (W - pw) / 2, ledge = .94 * pw

function composition(width, height) {
  const scale = Math.min(width * .94 / pw, height / H)
  const w = width / scale, h = height / scale
  const extra = (h - H) / 2
  // Stop moving the side groups once the paper reaches its width limit.
  const margin = (w - pw) / 2
  const narrow = 1 - smooth(pw * .03 / .94, side, margin)
  const mix = (close, open) => open + narrow * (close - open)
  return { w, h, extra, margin, mix }
}

// Continue brushwork beyond the shot on wide displays. The overlap prevents
// a seam without reflecting any of the painted spirals or changing their scale.
const edges = new WeakMap()
function feathered(img, left) {
  if (!edges.has(img)) edges.set(img, {})
  const cache = edges.get(img)
  if (cache[left]) return cache[left]
  const tile = document.createElement("canvas")
  tile.width = img.width
  tile.height = img.height
  const g = tile.getContext("2d")
  g.drawImage(img, 0, 0)
  g.globalCompositeOperation = "destination-in"
  const join = g.createLinearGradient(left ? img.width : 0, 0, left ? .92 * img.width : .08 * img.width, 0)
  join.addColorStop(0, "transparent")
  join.addColorStop(1, "black")
  g.fillStyle = join
  g.fillRect(0, 0, img.width, img.height)
  cache[left] = tile
  return tile
}

function panorama(c, img, x, y, width, height, limit) {
  c.drawImage(img, x, y, width, height)
  const stride = .92 * width
  for (let edge = x; edge > 0; edge -= stride) {
    c.drawImage(feathered(img, true), edge - stride, y, width, height)
  }
  for (let edge = x; edge + width < limit; edge += stride) {
    c.drawImage(feathered(img, false), edge + stride, y, width, height)
  }
}

let skyStrip
function extendSky(img, span) {
  if (!skyStrip || skyStrip.width < img.width * span) {
    skyStrip = document.createElement("canvas")
    skyStrip.width = Math.ceil(span) * img.width
    skyStrip.height = img.height
    const g = skyStrip.getContext("2d")
    g.drawImage(img, 0, 0)
    // Continue with the smaller curls, leaving the great spiral on the left.
    const start = Math.round(.42 * img.width)
    const stride = .92 * (img.width - start)
    const curl = document.createElement("canvas")
    curl.width = img.width - start
    curl.height = img.height
    curl.getContext("2d").drawImage(img, -start, 0)
    for (let x = img.width - .08 * curl.width; x < skyStrip.width; x += stride) {
      g.drawImage(feathered(curl, false), x, 0)
    }
  }
  return skyStrip
}

// The bottom portion is all grass. Feather it into the field when the camera
// reveals the ground in front of the easel, without stretching the brushwork.
let grass
function grassStrip(img) {
  if (grass) return grass
  grass = document.createElement("canvas")
  grass.width = img.width
  grass.height = Math.floor(img.height * .45)
  const g = grass.getContext("2d")
  g.drawImage(img, 0, grass.height - img.height)
  g.globalCompositeOperation = "destination-in"
  const join = g.createLinearGradient(0, 0, 0, grass.height * .4)
  join.addColorStop(0, "transparent")
  join.addColorStop(1, "black")
  g.fillStyle = join
  g.fillRect(0, 0, grass.width, grass.height)
  return grass
}

function smooth(a, b, x) {
  const v = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return v * v * (3 - 2 * v)
}

function render(canvas, art, board, width, height, phase, focus, guides) {
  const c = canvas.getContext("2d")
  const { w, h, extra, margin, mix } = composition(width, height)
  const unit = Math.min(w, h)
  const mid = w / 2
  const at = step => smooth(step - 1, step, phase)
  const ratio = name => art[name].width / art[name].height
  c.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0)
  c.fillStyle = "#0a1831"
  c.fillRect(0, 0, w, h)
  // Isolating a layer leaves its neighbors as faint registration marks.
  c.translate(0, extra)
  function layer(name, amount, paint) {
    if (!amount) return
    c.save()
    c.globalAlpha = amount * (!focus || focus === name ? 1 : .12)
    paint()
    c.restore()
  }
  function glow(x, y, rx, ry, color) {
    c.save()
    c.translate(x, y)
    c.scale(rx, ry)
    const light = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    light.addColorStop(0, color)
    light.addColorStop(1, "transparent")
    c.fillStyle = light
    c.fillRect(-1, -1, 2, 2)
    c.restore()
  }
  function sprite(name, x, base, height, amount = 1, angle = 0, shadow = 0) {
    const width = height * ratio(name)
    layer(name, amount, () => {
      if (shadow) glow(x, base - height * .04, width * .8, height * shadow, "#020918e6")
      c.translate(x, base + (1 - amount) * height * .13)
      c.rotate(angle + (1 - amount) * .09)
      c.drawImage(art[name], -width / 2, -height, width, height)
    })
  }
  // Move the ridge and village together. A tall frame opens a window above the sheet.
  const high = smooth(0, topEdge, extra)
  const field = .685 * H - high * 395
  const ridge = field - (H - .685 * H) * .46
  const coilX = Math.min(mix(.36 * w, .162 * w), W * .162)
  const coilY = mix(topEdge * .488, H * .237) - extra * .56
  const skyWidth = W * .162 / .16
  const skyHeight = skyWidth / ratio("sky")
  layer("sky", 1, () => {
    const x = coilX - skyWidth * .16
    const y = Math.max(field - skyHeight, Math.min(-extra, coilY - skyHeight * .35))
    // Composite the overlap once, so the second pass never lights it twice.
    const texture = w - x > skyWidth ? extendSky(art.sky, (w - x) / skyWidth) : art.sky
    function sky() {
      const span = (skyWidth + 1) * texture.width / art.sky.width
      for (let edge = y + skyHeight; edge > -extra; edge -= skyHeight) {
        c.drawImage(texture, x, edge - skyHeight, span, skyHeight)
      }
    }
    sky()
    c.globalCompositeOperation = "overlay"
    c.fillStyle = "#3166d764"
    c.fillRect(0, -extra, w, h)
    c.globalCompositeOperation = "source-over"
    c.fillStyle = "rgba(4,17,51," + (.46 - .18 * at(9) - .13 * at(30)) + ")"
    c.fillRect(0, -extra, w, h)
    c.globalCompositeOperation = "screen"
    c.globalAlpha *= .48 * at(6) + .52 * at(19)
    sky()
    glow(coilX, coilY, skyWidth * .13, skyWidth * .13, "#a5caf05b")
  })
  function light(name, step, x, y, size) {
    const a = at(step)
    layer(name, a, () => {
      glow(x, y, size * .85, size * .85, "#ffde77af")
      c.translate(x, y)
      c.rotate((a - 1) * .48)
      c.drawImage(art[name], -size * ratio(name) / 2, -size / 2, size * ratio(name), size)
    })
  }
  const sun = .178 * H
  const skyBand = topEdge + extra
  light("star", 3, mix(w * .612, w * .294), mix(Math.max(34, skyBand * .152), H * .054) - extra, sun * .52)
  light("star", 7, mix(w * .184, w * .032), mix(skyBand * .31, H * .47) - extra, sun * .68)
  light("star", 13, mix(w * .415, w * .764), mix(skyBand * .48, H * .37) - extra, sun * .42)
  light("star", 15, mix(w * .314, w * .205), mix(skyBand * .745, H * .403) - extra, sun * .36)
  light("star", 15, mix(w * .232, w * .234), mix(skyBand * .675, H * .355) - extra, sun * .23)
  light("star", 21, mix(w * .922, w * .951), mix(150 + .17 * extra, H * .35) - extra, sun * .53)
  light("star", 27, mix(w * .336, w * .686), mix(Math.max(24, skyBand * .13), H * .078) - extra, sun * .37)
  light("moon", 29, mix(w - 76 - high * 48, w * .894), mix(skyBand * .31 + 24, H * .196) - extra, sun)

  layer("ground", 1, () => {
    const gh = (H - .685 * H) / .55
    const end = field + gh * .55
    panorama(c, art.ground, mid - W / 2, end - gh, W, gh, w)
    const repeat = gh * .45
    for (let y = end, i = 1; y < H + extra; y += repeat * .6, i++) {
      panorama(c, grassStrip(art.ground), mid - W / 2 - (i * 173) % 310, y - repeat * .4, W, repeat, w)
    }
    const shade = c.createLinearGradient(0, ridge, 0, H + extra)
    shade.addColorStop(0, "transparent")
    shade.addColorStop(.33, "rgba(6,21,44," + (.65 - .26 * at(4)) + ")")
    shade.addColorStop(1, "rgba(1,11,26," + (.74 - .13 * at(28) - .12 * at(30)) + ")")
    c.fillStyle = shade
    c.fillRect(0, ridge, w, H + extra - ridge)
  })
  const villageH = .215 * H
  const steeple = mix(w - Math.min(92, margin * .46) - high * 83, .91 * w)
  const villageX = steeple - villageH * .65
  sprite("village", villageX, field + .021 * H, villageH, at(8) * (.67 + .33 * at(24)))
  layer("village", at(24), () => {
    glow(villageX + .66 * villageH, field + .021 * H - .36 * villageH, .18 * villageH, .23 * villageH, "#ffbd48e6")
  })
  sprite("hay", mix(176, margin * .81), field + H * .059, .108 * H, at(10), 0, .17)
  const crown = .31 * at(11) + .21 * at(14) + .28 * at(16) + .2 * at(17)
  const treeBase = .831 * H - Math.min(extra * .88, 311)
  const treeX = mix(44, margin * .39)
  sprite("cypress", treeX, treeBase, .747 * H * crown, at(11), 0, .13)
  const seatH = .26 * H
  const seatX = mix(w - 38 - high * 25, w - margin * .613)
  const seatY = mix(736 + Math.min(extra * .24, 46), .94 * H)
  const flower = H * .218
  const near = H + Math.min(146, extra * .55)
  sprite("wheat", mix(214, margin * .35), near - H * .06, flower * .79, at(2), -.26)
  sprite("poppies", mix(w - 174, .943 * w), near - H * .055 + high * 15, flower * .86, at(5), .13 - high * .45)
  sprite("wheat", w, near - H * .034, flower * 1.1, at(12), -.28)
  sprite("chair", seatX, seatY, seatH, at(23), 0, .14)
  sprite("iris", mix(55, margin * .672), near + H * .012 + mix(53, 0) - high * 39, flower * .955, at(1), -.15)

  // Keep the entire stand and the hanging light at their approved proportions.
  const scale = ledge / art.stand.width
  const shelfY = bottom - 793 * scale
  const postY = topEdge - 178 * scale
  const legScale = Math.max(scale, (H - bottom - scale * 60) / 318)
  const lampH = Math.min(ledge * .27, (H - bottom) * .665)
  const lampX = mid - ledge * .47
  const lampY = bottom + 48 * scale + lampH * .58
  layer("lantern", 1, () => glow(lampX, lampY, lampH, lampH, "#ffa402be"))
  layer("stand", 1, () => {
    const left = mid - ledge / 2
    const feet = shelfY + 859 * scale + 330 * legScale
    glow(mid, feet - 5, ledge * .6, 48, "#0111268c")
    for (const offset of [-368, 0, 364]) {
      const foot = mid + offset * scale
      glow(foot + 25, feet, 116, 20, "#010818ac")
      glow(foot, feet, 43, 9, "#010819eb")
    }
    c.drawImage(art.stand, 0, 0, 1060, 400, left, postY, ledge, 400 * scale)
    c.drawImage(art.stand, 0, 399, 1060, 202, left, postY + 399 * scale, ledge, shelfY - postY + 202 * scale)
    c.drawImage(art.stand, 0, 600, 1060, 260, left, shelfY + 600 * scale, ledge, 260 * scale)
    c.drawImage(art.stand, 0, 859, 1060, 340, left, shelfY + 859 * scale, ledge, 340 * legScale)
  })
  layer("lantern", 1, () => {
    glow(lampX, lampY, lampH * .72, lampH * .75, "#ff9d02b0")
    c.drawImage(art.lantern, lampX - lampH * ratio("lantern") / 2, lampY - lampH * .63, lampH * ratio("lantern"), lampH)
    c.globalCompositeOperation = "screen"
    glow(lampX, lampY, lampH * .32, lampH * .35, "#ffaf03de")
    glow(lampX, lampY, lampH * .23, lampH * .25, "#fff99ccd")
  })
  layer("paper", 1, () => {
    c.shadowColor = "#080713b0"
    c.shadowBlur = 9
    c.shadowOffsetY = 4
    c.drawImage(board, margin, topEdge, pw, ph)
  })
  layer("stand", 1, () => {
    c.drawImage(art.stand, 443, 136, 174, 76, mid - 87 * scale, postY + 136 * scale, 174 * scale, 76 * scale)
  })
  sprite("poppies", mix(17, margin * .235), near + H * .005 + high * 134, .80 * flower, at(18), -.3)
  sprite("iris", mix(130, margin * .81), near + H * .01 + mix(44, 0) - high * 50, flower * .765, at(20), .33)
  sprite("wheat", lampX + ledge * .151, H * 1.038 + extra - high * 58, flower * .74, at(22), -.16 - high * .32)
  sprite("wheat", seatX + seatH * .25, H * 1.034 + extra - high * 67, flower * .84, at(25), -.25)
  sprite("poppies", seatX - seatH * .34, near + H * .06 + high * 33, flower * .785, at(26), .24)
  sprite("wheat", mid + .05 * w - high * 46, H * 1.054 + extra - high * 26, flower * .76, at(28), .08 + high * .28)
  c.translate(0, -extra)
  if (!focus) {
    const shade = c.createRadialGradient(mid, h * .43, .22 * unit, mid, h * .5, Math.hypot(w, h) * .54)
    shade.addColorStop(0, "transparent")
    shade.addColorStop(.7, "#050f2610")
    shade.addColorStop(1, "#03102d80")
    c.fillStyle = shade
    c.fillRect(0, 0, w, h)
  }
  if (guides && !focus) {
    c.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0)
    drawGuides(c, width, height, guides)
  }
}
