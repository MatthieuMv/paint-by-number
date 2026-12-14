// Fixed registration on the print. Only rigid pieces move, and all positions
// are derived anew from the same color count on resize or scrubbing.
function render(canvas, art, board, width, height, phase, focus, guides) {
  const c = canvas.getContext("2d")
  const plan = composition(width, height, get("home").checked)
  const { w, h, top, bottom, side, floor, feet, child, server, tray, horizon, mountain, above } = plan
  const at = step => smooth(step - 1, step, phase)
  const span = (key, size = sizes[key]) => size * art[key].width / art[key].height
  c.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0)
  c.fillStyle = focus ? "#162d37" : "#f1dfbf"
  c.fillRect(0, 0, w, h)

  function layer(key, opacity, paint) {
    if (opacity <= 0) return
    c.save()
    c.globalAlpha = opacity * (focus && focus !== key ? .1 : 1)
    paint()
    c.restore()
  }
  function shadow(x, y, radius, depth) {
    c.fillStyle = "#39242052"
    c.beginPath()
    c.ellipse(x, y, radius, depth, 0, 0, Math.PI * 2)
    c.fill()
  }
  function place(key, x, y, opacity, size = sizes[key], angle = 0, pivot = 1) {
    layer(key, opacity, () => {
      const length = span(key, size)
      c.translate(x, y)
      c.rotate(angle)
      c.drawImage(art[key], -length / 2, -size * pivot, length, size)
    })
  }
  // Alternate adjacent lengths of the same timber, meeting at the same grain.
  function repeat(key, x, y, length, size) {
    const run = span(key, size)
    for (let i = 0; i * run < length; i++) {
      c.save()
      c.translate(x + (i + i % 2) * run, y)
      if (i % 2) c.scale(-1, 1)
      c.drawImage(art[key], 0, 0, run + .5, size)
      c.restore()
    }
  }

  layer("bay", 1, () => {
    const depth = art.bay.height
    const base = horizon - 472
    // Continue only the outermost bands of sky and water. Reflecting the
    // whole image would put a second horizon below the paper on a phone.
    function wash(y, height, alpha, sky) {
      c.save()
      c.beginPath()
      c.rect(0, y, w, height)
      c.clip()
      c.globalAlpha *= alpha
      repeat("bay", 0, base, w, depth)
      const band = 122
      for (let edge = sky ? base : base + depth, flip = -1;
        sky ? edge > 0 : edge < floor; edge += sky ? -band : band, flip *= -1) {
        c.save()
        c.translate(0, edge + (sky ? -band : 0) + (flip < 0 ? band : 0))
        c.scale(1, flip)
        c.beginPath()
        c.rect(0, -.5, w, band + 1)
        c.clip()
        repeat("bay", 0, sky ? 0 : band - depth, w, depth)
        c.restore()
      }
      c.restore()
    }
    wash(0, horizon, .15 + .85 * at(6), true)
    wash(horizon, h - horizon, .15 + .85 * at(4), false)
  })
  place("fuji", mountain, horizon + 2 + 23 * (1 - at(9)), at(9) * .84)
  place("cape", span("cape") / 2 - 46 * (1 - at(7)), horizon + 119, at(7))
  place("pine", span("pine") / 2 - 14 - 70 * (1 - at(8)), plan.pineBase, at(8))
  const boatY = horizon + 47 + above * 17
  place("sail", plan.sail - (1 - at(5)) * 66, boatY, at(5))
  place("sail", plan.sail - 62 - (1 - at(10)) * 50, boatY - 14, at(10), 27)
  place("sail", plan.sail - 109 - (1 - at(10)) * 73, boatY - 16, at(10), 23)
  const bow = Math.sin(at(20) * Math.PI)
  place("plovers", plan.birdX - 115 * (1 - at(19)) - 42 * (1 - at(20)), plan.sky, at(19))
  place("plovers", plan.birdX - 116 - 90 * (1 - at(20)), plan.sky + 15, at(20), 27, .33)

  layer("rail", at(3), () => repeat("rail", 0, floor - sizes.rail + 3 + 40 * (1 - at(3)), w, sizes.rail))
  layer("deck", 1, () => {
    for (let y = floor; y < h; y += sizes.deck - 1) repeat("deck", 0, y, w, sizes.deck)
  })
  layer("beam", 1, () => {
    c.save()
    c.rotate(Math.PI / 2)
    repeat("beam", 0, -30, floor + 12, 32)
    c.restore()
    repeat("beam", 0, -1, w, sizes.beam)
  })
  const wind = at(13)
  const curtainX = plan.curtain + span("curtain") / 2
  layer("curtain", at(11), () => {
    const rod = art.curtain
    c.drawImage(rod, 0, 0, rod.width, 30, plan.curtain, 41, span("curtain"), 12)
  })
  layer("curtain", at(12), () => {
    c.beginPath()
    c.rect(0, 41, w, 12 + at(12) * 220)
    c.clip()
    c.translate(curtainX, 41)
    c.transform(1, 0, .13 * (1 - wind) + .035 * bow, 1, 0, 0)
    c.drawImage(art.curtain, -span("curtain") / 2, 0, span("curtain"), sizes.curtain)
  })

  const childX = child - (1 - at(1)) * 97
  layer("child", at(1), () => shadow(childX - 7, feet - 7, 85, 8))
  place("child", childX, feet, at(1), sizes.child, -.11 * (1 - at(2)) + .07 * bow)
  const serverX = server + (1 - at(14)) * 128
  layer("server", at(14), () => shadow(serverX + 9, feet - 5, 151, 11))
  place("server", serverX, feet, at(14), sizes.server, -.065 * (1 - at(18)))

  layer("paper", 1, () => {
    c.shadowColor = "#42231065"
    c.shadowOffsetY = 3
    c.shadowBlur = 6
    c.drawImage(board, side, top, paperWidth, paperHeight)
  })
  layer("beam", 1, () => {
    c.fillStyle = "#51331e"
    c.fillRect(side - 10, bottom - 1, paperWidth + 20, 20)
    c.drawImage(art.beam, side - 9, bottom, paperWidth + 18, 18)
    c.fillStyle = "#47251140"
    c.fillRect(side - 9, bottom + 7, paperWidth + 18, 11)
  })
  for (const x of [side + 67, w - side - 67]) {
    layer("clip", 1, () => {
      c.fillStyle = "#27353b"
      c.fillRect(x - 1.6, 14, 3.2, top - 31)
      for (const y of [15, 41, top - 25]) {
        c.beginPath()
        c.arc(x, y, 4, 0, 2 * Math.PI)
        c.fill()
      }
    })
    place("clip", x, top + 7, 1)
  }

  const teaY = feet - 15
  layer("tray", at(15), () => shadow(tray, teaY - 7, 78, 13))
  place("tray", tray + 48 * (1 - at(15)), teaY, at(15))
  place("cup", tray + 9, teaY - 37 - 22 * (1 - at(16)), at(16))
  place("cup", tray - 32, teaY - 24 - 18 * (1 - at(16)), at(16))
  place("cup", tray + 24, teaY - 18 - 22 * (1 - at(17)), at(17))
  if (guides && !focus) {
    c.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0)
    drawGuides(c, width, height, guides)
  }
}
