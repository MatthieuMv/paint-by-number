// Continue the vertical grain between the two edges of the shutter. Blend
// into the original wood above and below the ironwork in the source image.
let bareShutter
function shutterGrain(source) {
  if (bareShutter) return bareShutter
  const strip = document.createElement("canvas")
  strip.width = 170
  strip.height = 140
  const c = strip.getContext("2d")
  const fade = c.createLinearGradient(0, 0, 0, strip.height)
  fade.addColorStop(0, "transparent")
  fade.addColorStop(.22, "black")
  fade.addColorStop(.76, "black")
  fade.addColorStop(1, "transparent")
  c.fillStyle = fade
  c.fillRect(0, 0, strip.width, strip.height)
  c.globalCompositeOperation = "source-in"
  c.drawImage(source, -190, -310)
  bareShutter = strip
  return strip
}

// Trace the fittings in source pixels so each reveal follows the painted edges.
const vessel = new Path2D(`M138 107 Q222 113 313 105
  C298 165 296 201 319 231 C403 321 388 432 319 499
  Q318 529 207 526 Q110 526 107 499 C58 445 51 366 77 308
  C107 245 161 229 138 107 Z`)
const openJug = new Path2D(`M0 125 L94 125 Q103 105 138 107 Q222 113 318 104
  L388 218 L388 535 L0 535 Z`)
const lid = new Path2D(`M90 123 Q85 96 114 92 L106 10 L159 5 L151 83
  Q241 11 319 96 L319 107 Q224 116 144 111 L149 142 L112 151 L112 132 Z`)

// Follow the hem over the fold and back under the turned corner.
const border = new Path2D(`M165 194 C219 181 257 211 300 201
  C330 194 346 226 373 225 S414 193 454 194
  C489 196 510 181 542 181 S597 173 612 147 Q630 123 662 138`)

// Treat the front of the table, the feet and the strand as separate planes.
// The occlusion under the shelf is painted before the beads catch the light.
function render(canvas, art, board, width, height, phase, focus, guides) {
  const c = canvas.getContext("2d")
  const plan = composition(width, height, get("home").checked)
  const { w, h, top, bottom, side, ledge, front, sill, jug, foot, hem, pearls, necklace } = plan
  const at = n => smooth(phase - n + 1)
  const mid = w / 2
  c.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0)
  c.fillStyle = "#211b13"
  c.fillRect(0, 0, w, h)
  function layer(key, opacity, paint) {
    if (opacity <= 0) return
    c.save()
    c.globalAlpha = opacity * (focus && focus !== key ? .1 : 1)
    paint()
    c.restore()
  }
  function clip(x, y, width, height) {
    c.beginPath()
    c.rect(x, y, width, height)
    c.clip()
  }
  function pool(x, y, rx, ry, color = "#100701db") {
    c.save()
    c.translate(x, y)
    c.scale(rx, ry)
    const paint = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    paint.addColorStop(0, color)
    paint.addColorStop(1, color.slice(0, 7) + "00")
    c.fillStyle = paint
    c.fillRect(-1, -1, 2, 2)
    c.restore()
  }
  function image(key, x, y, size) {
    const piece = art[key]
    c.drawImage(piece, x, y - size, size * piece.width / piece.height, size)
  }
  const day = .55 + at(2) * .1 + at(6) * .18 + at(17) * .06 + at(24) * .11
  layer("plaster", day, () => {
    const scale = Math.max(1, w / art.plaster.width, (bottom + 36) / art.plaster.height)
    c.drawImage(art.plaster, 0, 0, art.plaster.width * scale, art.plaster.height * scale)
    pool(w * .88, bottom * .58, w * .82, bottom * .93, "#170e09a0")
    pool(mid + 119, top + 247, 301, 426, "#180e098e")
    // The soft shadow of the mullion crosses just the lit part of the wall.
    c.globalAlpha *= at(6)
    c.rotate(.52)
    pool(346, -76, 254, 21, "#24191178")
    pool(312, 115, 267, 23, "#24191154")
  })
  const windowSize = 528, left = plan.windowX
  layer("window", at(1), () => {
    const start = left + 143
    const light = at(2)
    clip(start - 15 - light * 129, sill - windowSize, 15 + light * 129 + at(4) * 131, windowSize - 54 + at(3) * 54)
    image("window", left, sill, windowSize)
    if (at(4) > 0 && at(5) < 1) {
      c.save()
      c.translate(left, sill - windowSize)
      c.scale(windowSize / art.window.height, windowSize / art.window.height)
      c.globalAlpha *= 1 - at(5)
      c.drawImage(shutterGrain(art.window), 190, 421)
      c.restore()
    }
  })
  const back = bottom + 7
  layer("oak", 1, () => {
    const length = Math.max(w, 1300)
    const depth = length / 3
    c.fillStyle = "#170f09"
    c.fillRect(0, back, w, h - back)
    c.globalAlpha *= .56 + .25 * at(7) + .19 * at(8)
    clip(0, back, w, h - back)
    // Keep the grain at the same scale as the feet, even on a deeper table.
    const texture = art.oak
    const lip = depth * .35
    // Reflect only the flat surface. The rounded front lip appears once.
    const plank = depth * .29
    for (let edge = front - lip, flip = -1; edge > back; edge -= plank, flip *= -1) {
      c.save()
      c.translate(0, edge - (flip > 0 ? plank : 0))
      c.scale(1, flip)
      c.drawImage(texture, 0, 0, texture.width, texture.height * .29, 0, 0, length, plank + 1)
      c.restore()
    }
    c.drawImage(texture, 0, front - lip, length, depth)
    pool(mid + 70, ledge + 55, 306, 44)
    for (const offset of [-170, 170]) pool(mid + offset + 13, ledge + 65, 75, 12)
  })
  layer("velvet", at(15), () => {
    const x = plan.velvetX + (1 - at(15)) * 94
    pool(x + 154, hem - 13, 206, 41)
    const size = 694, material = art.velvet
    // Continue the dark folds to the ceiling with the same grain.
    const length = material.width * size / material.height
    const join = hem - size + 27
    if (join > 0) {
      c.drawImage(material, 0, 28, material.width, 24, x, 0, length, join + 1)
    }
    clip(x, join, length, size)
    image("velvet", x, hem, size)
  })
  const standWidth = 433, standScale = standWidth / 937
  const standY = ledge - 1134 * standScale
  layer("stand", 1, () => {
    // Slide the top clamp up the mast so that it clears every numbered region.
    clip(0, top, w, h)
    c.drawImage(art.stand, mid - standWidth / 2, standY, standWidth, 1300 * standScale)
    if (at(17)) {
      // Grazing light picks out the worn bevel and the heads of the brass pins.
      c.globalAlpha *= at(17)
      c.translate(mid - standWidth / 2, standY)
      c.scale(standWidth / art.stand.width, 1300 * standScale / art.stand.height)
      c.globalCompositeOperation = "screen"
      pool(295, 982, 277, 10, "#ffd797a0")
      pool(242, 998, 232, 24, "#eab76947")
      for (const x of [110, 402, 696]) {
        pool(x - 2, 997, 8, 7, "#f7b4529c")
        pool(x - 2, 997, 3, 3, "#fff3c9")
      }
    }
  })
  layer("stand", 1, () => {
    const clampY = top - 186 * standScale
    clip(mid - 35, clampY, 70, top - clampY)
    c.drawImage(art.stand, mid - standWidth / 2, clampY, standWidth, 1300 * standScale)
  })
  layer("paper", 1, () => {
    c.shadowColor = "#1b1009c9"
    c.shadowOffsetX = 3
    c.shadowBlur = 6
    c.drawImage(board, side, top, panelWidth, panelHeight)
  })
  layer("jug", at(11), () => {
    const x = jug - 78, y = foot - 213
    pool(jug + 43, foot - 5, 147, 18)
    pool(jug + 7, foot - 5, 62, 8)
    c.save()
    c.translate(x, y)
    c.scale(213 / art.jug.height, 213 / art.jug.height)
    function piece(outline, amount, lift = 0) {
      if (!amount) return
      c.save()
      c.globalAlpha *= amount
      c.translate(0, -lift * (1 - amount))
      c.clip(outline)
      c.drawImage(art.jug, 0, 0)
      c.restore()
    }
    if (at(12) < 1) piece(vessel, 1)
    piece(openJug, at(12))
    piece(lid, at(13), 40)
    c.restore()
    // The painted reflection is on the left shoulder, facing the window.
    c.globalAlpha *= at(14)
    pool(jug - 17, foot - 90, 19, 23, "#fff6deac")
  })
  layer("linen", at(9), () => {
    const y = plan.linenY, x = plan.linenX - 56 * (1 - at(10))
    pool(x + 158, y - 24, 226, 36)
    c.globalAlpha *= .8
    image("linen", x, y, 125)
    if (at(16)) {
      c.translate(x, y - 125)
      c.scale(125 / art.linen.height, 125 / art.linen.height)
      c.globalAlpha *= .7 * at(16)
      c.globalCompositeOperation = "multiply"
      c.strokeStyle = "#214571"
      c.lineWidth = 7
      c.stroke(border)
      c.translate(0, 10)
      c.lineWidth = 3
      c.stroke(border)
    }
  })
  function brush(step, size, angle, offset) {
    layer("brush", at(step), () => {
      c.translate(plan.brushX, plan.brushY + offset - 24 * (1 - at(step)))
      c.rotate(angle)
      c.scale(size, size)
      pool(18, 5, 125, 6)
      image("brush", -110, 5, 12)
    })
  }
  brush(18, .77, -.05, -13)
  brush(19, 1, -.115, 0)
  layer("strand", at(20), () => {
    c.translate(pearls, necklace)
    const path = t => Math.sin(t * 6.28 + .84) * -8 + Math.sin(t * 12.56 + .45) * -2
    const length = 214
    c.beginPath()
    for (let i = 0; i <= 80 * at(20); i++) c.lineTo((i / 80 - .5) * length, path(i / 80))
    c.strokeStyle = "#e0b87d"
    c.lineWidth = 1.4
    c.stroke()
    for (let i = 0; i <= 19; i++) {
      const t = i / 19, clasp = i === 19
      const roll = clasp ? at(22) : smooth(at(21) * 3 - t * 2)
      if (!roll) continue
      const x = length * (t - .5), y = path(t) - (1 - roll) * 15
      c.save()
      c.globalAlpha *= roll
      pool(x + 4, y + 5, 10, 4)
      const glow = c.createRadialGradient(x - 2, y - 2, .5, x, y, 6)
      glow.addColorStop(0, "#fffef8")
      glow.addColorStop(.4, clasp ? "#ffdc7f" : "#fff3d8")
      glow.addColorStop(.82, clasp ? "#b17528" : "#c2a887")
      glow.addColorStop(1, "#82674b")
      c.fillStyle = glow
      c.beginPath()
      c.ellipse(x, y, 5.85, 5.4, 0, 0, 2 * Math.PI)
      c.fill()
      if (at(23) > 0 && at(23) < 1) {
        c.globalAlpha *= Math.max(0, 1 - 9 * Math.abs(t - at(23)))
        pool(x - 1, y - 1, 12, 9, "#fff3cdd6")
      }
      c.restore()
    }
    // The light travels along the strand as the drop settles on the table.
    const drop = at(23)
    if (drop) {
      // Keep the drop by the clasp, clear of the last paint pot.
      c.translate(length / 2, path(1))
      c.globalAlpha *= drop
      c.rotate(.36 + .28 * (1 - drop))
      c.strokeStyle = "#e6af56"
      c.lineWidth = 2
      c.beginPath()
      c.ellipse(0, 7, 2.5, 3, 0, 0, 2 * Math.PI)
      c.stroke()
      pool(4, 23, 16, 5)
      const glow = c.createRadialGradient(-3, 14, 1, 0, 17, 10)
      glow.addColorStop(0, "#fffcf0")
      glow.addColorStop(.42, "#f7e6c6")
      glow.addColorStop(.8, "#bba081")
      glow.addColorStop(1, "#755339")
      c.fillStyle = glow
      c.beginPath()
      c.moveTo(0, 9)
      c.bezierCurveTo(-6, 9, -14, 25, 0, 25)
      c.bezierCurveTo(14, 25, 6, 9, 0, 9)
      c.fill()
    }
  })
  if (guides && !focus) {
    c.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0)
    drawGuides(c, width, height, guides)
  }
}
