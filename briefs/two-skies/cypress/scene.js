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

function composition(w, h) {
  // Match the camera's two fit limits. Scale the margins down for very short previews.
  const inset = Math.min(1, h / 580)
  const pw = Math.min(.94 * w, .86 * (h - 178 * inset) * 920 / 726)
  const ph = pw * 726 / 920
  const side = (w - pw) / 2
  const top = h / 2 - 23 * inset - ph / 2
  const bottom = top + ph
  const t = smooth(.035, .255, side / w)
  const mix = (narrow, wide) => narrow + t * (wide - narrow)
  // Below the board on a phone, alongside it when the flanks open up.
  const apron = h - bottom
  const field = mix(bottom + apron * .24, .685 * h)
  const unit = Math.min(w, h)
  const ledge = pw * .94
  return { pw, ph, side, top, bottom, mix, apron, field, unit, ledge }
}

function smooth(a, b, x) {
  const v = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return v * v * (3 - 2 * v)
}

function render(canvas, art, board, w, h, phase, focus, guides) {
  const c = canvas.getContext("2d")
  const { pw, ph, side, top, bottom, mix, apron, field, unit, ledge } = composition(w, h)
  const mid = w / 2
  const at = step => smooth(step - 1, step, phase)
  const ratio = name => art[name].width / art[name].height
  c.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0)
  c.fillStyle = "#0a1831"
  c.fillRect(0, 0, w, h)
  // Isolating a layer leaves its neighbors as faint registration marks.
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
  const ridge = field - (h - field) * .46
  const coilX = mix(.36 * w, .162 * w)
  const coilY = mix(top * .488, h * .237)
  // Register the eye in the painted sky at (16%, 35%). Keep blue under the whole ridge.
  const skyWidth = Math.max(w, coilX / .16, (ridge + .105 * h - coilY) / .65 * ratio("sky"))
  const skyHeight = skyWidth / ratio("sky")
  layer("sky", 1, () => {
    const x = Math.max(w - skyWidth, coilX - skyWidth * .16)
    const y = Math.min(0, coilY - skyHeight * .35)
    c.drawImage(art.sky, x, y, skyWidth + 1, skyHeight)
    c.globalCompositeOperation = "overlay"
    c.fillStyle = "#3166d764"
    c.fillRect(0, 0, w, h)
    c.globalCompositeOperation = "source-over"
    c.fillStyle = "rgba(4,17,51," + (.46 - .18 * at(9) - .13 * at(30)) + ")"
    c.fillRect(0, 0, w, h)
    // Let the wind brighten in two passes as colors are completed.
    c.globalCompositeOperation = "screen"
    c.globalAlpha *= .48 * at(6) + .52 * at(19)
    c.drawImage(art.sky, x, y, skyWidth + 1, skyHeight)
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
  const sun = mix(Math.min(.22 * w, top * .37), .178 * h)
  light("star", 3, mix(w * .612, w * .294), mix(top * .152, h * .054), sun * .52)
  light("star", 7, mix(w * .085, w * .032), mix(top * .318, h * .47), sun * .68)
  light("star", 13, mix(w * .725, w * .764), mix(top * .746, h * .37), sun * .42)
  light("star", 15, mix(w * .314, w * .205), mix(top * .79, h * .403), sun * .36)
  light("star", 15, mix(w * .232, w * .234), mix(top * .675, h * .355), sun * .23)
  light("star", 21, mix(w * .933, w * .951), mix(top * .79, h * .35), sun * .53)
  light("star", 27, mix(w * .205, w * .686), mix(top * .13, h * .078), sun * .37)
  light("moon", 29, mix(w * .779, w * .894), mix(top * .411, h * .196), sun)

  layer("ground", 1, () => {
    // Hedge at 45% of the strip. Let the wheat run off both sides of the viewport.
    const gh = (h - field) / .55
    const gw = Math.max(w, gh * ratio("ground"))
    c.drawImage(art.ground, mid - gw / 2, h - gh, gw, gh)
    const shade = c.createLinearGradient(0, ridge, 0, h)
    shade.addColorStop(0, "transparent")
    shade.addColorStop(.33, "rgba(6,21,44," + (.65 - .26 * at(4)) + ")")
    shade.addColorStop(1, "rgba(1,11,26," + (.74 - .13 * at(28) - .12 * at(30)) + ")")
    c.fillStyle = shade
    c.fillRect(0, ridge, w, h - ridge)
  })
  const villageH = mix(Math.min(.24 * apron, .176 * w), Math.min(.215 * h, side * .56))
  const villageX = mix(.915 * w, .91 * w) - villageH * .65
  sprite("village", villageX, field + .021 * h, villageH, at(8) * (.67 + .33 * at(24)))
  layer("village", at(24), () => {
    glow(villageX + .66 * villageH, field + .021 * h - .36 * villageH, .18 * villageH, .23 * villageH, "#ffbd48e6")
  })
  sprite("hay", mix(.371 * w, side * .81), field + h * .059, mix(.19 * apron, .108 * h), at(10), 0, .17)
  const treeBase = field + mix(.06, .146) * h
  const treeHeight = treeBase - mix(top * .56, h * .084)
  const treeX = mix(.074 * w, side * .39)
  const crown = mix(
    .31 * at(11) + .41 * at(14) + .18 * at(16) + .1 * at(17),
    .31 * at(11) + .21 * at(14) + .28 * at(16) + .2 * at(17),
  )
  sprite("cypress", treeX, treeBase, treeHeight * crown, at(11), 0, .13)
  const seatH = mix(Math.min(.382 * apron, w * .29), .26 * h)
  const seatX = mix(.869 * w, w - side * .613)
  // On square screens the shelf still reaches over the chair. Keep the hat below it.
  const clearance = 1 - smooth(-.12, .04, (seatX - mid - ledge / 2) / seatH)
  const seatY = Math.max(mix(bottom + apron * .698, .94 * h), bottom + clearance * (ledge * .064 + seatH))
  const flower = mix(Math.min(.44 * apron, w * .33), h * .218)
  sprite("wheat", mix(w * .31, side * .35), h * .94, flower * .79, at(2), -.26)
  sprite("poppies", mix(.665 * w, .943 * w), h * .945, flower * .86, at(5), .13)
  sprite("wheat", w, h * .966, flower * 1.1, at(12), -.28)
  sprite("chair", seatX, seatY, seatH, at(23), 0, .14)
  sprite("iris", mix(w * .12, side * .672), h * 1.012, flower * .955, at(1), -.15)

  // Two anchors on one stand. Hide the joint behind the paper so the clamp and shelf
  // follow the top and bottom regardless of the ratio between the sheet and the screen.
  const scale = ledge / art.stand.width
  const shelfY = bottom - 793 * scale
  const postY = top - 178 * scale
  const legScale = Math.max(scale, (h - bottom - scale * 60) / 318)
  const lampH = Math.min(ledge * .27, apron * .665, unit * .235)
  const lampX = mid - ledge * .47
  const lampY = bottom + 48 * scale + lampH * .58
  layer("lantern", 1, () => glow(lampX, lampY, lampH, lampH, "#ffa402be"))
  layer("stand", 1, () => {
    const left = mid - ledge / 2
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
    c.drawImage(board, side, top, pw, ph)
  })
  layer("stand", 1, () => {
    c.drawImage(art.stand, 443, 136, 174, 76, mid - 87 * scale, postY + 136 * scale, 174 * scale, 76 * scale)
  })
  sprite("poppies", mix(.935 * w, side * .235), h * 1.005, .80 * flower, at(18), -.3)
  sprite("iris", mix(w * .292, side * .81), h * 1.01, flower * .765, at(20), .33)
  sprite("wheat", lampX + ledge * .151, h * 1.038, flower * .74, at(22), -.16)
  sprite("wheat", seatX + seatH * .25, h * 1.034, flower * .84, at(25), -.25)
  sprite("poppies", seatX - seatH * .34, h * 1.06, flower * .785, at(26), .24)
  sprite("wheat", mid + .05 * w, h * 1.054, flower * .76, at(28), .08)
  if (!focus) {
    const shade = c.createRadialGradient(mid, h * .43, .22 * unit, mid, h * .5, Math.hypot(w, h) * .54)
    shade.addColorStop(0, "transparent")
    shade.addColorStop(.7, "#050f2610")
    shade.addColorStop(1, "#03102d80")
    c.fillStyle = shade
    c.fillRect(0, 0, w, h)
  }
  if (guides && !focus) drawGuides(c, w, h, guides)
}
