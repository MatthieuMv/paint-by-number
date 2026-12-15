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
  const day = .55 + at(2) * .1 + at(6) * .18 + at(18) * .06 + at(24) * .11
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
    c.fillStyle = "rgba(40,22,10," + .53 * (1 - at(5)) + ")"
    c.fillRect(start, sill - 211, 131, 80)
    for (const [step,y] of [[17, 179], [18, 213]]) {
      c.save()
      c.globalAlpha *= 1 - at(step)
      pool(left + 102, sill - windowSize + y, 44, 34, "#e5d7c6f0")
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
    const x = plan.velvetX + (1 - at(16)) * 40 + (1 - at(15)) * 54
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
    clip(x, y + 42, 162, 171)
    image("jug", x, foot, 213)
    c.globalAlpha *= 1 - at(12)
    pool(jug - 49, foot - 110, 53, 89, "#4c2b13a0")
    c.restore()
    c.save()
    c.globalAlpha *= at(13)
    c.translate(0, -16 * (1 - at(13)))
    clip(x, y, 162, 42.5)
    image("jug", x, foot, 213)
    c.restore()
    // Carry the colors of the little panes down to the pot when the high
    // part of the window lies outside the phone crop.
    c.globalAlpha *= at(14)
    pool(jug - 17, foot - 90, 19, 23, "#fff6deac")
    c.save()
    c.globalAlpha *= at(17)
    pool(jug + 43, foot - 74, 26, 44, "#354b80a6")
    c.restore()
    c.globalAlpha *= at(18)
    pool(jug + 6, foot - 112, 22, 38, "#f5b04a91")
  })
  layer("linen", at(9), () => {
    const y = plan.linenY, x = plan.linenX - 56 * (1 - at(10))
    pool(x + 158, y - 24, 226, 36)
    c.globalAlpha *= .8
    image("linen", x, y, 125)
  })
  layer("brush", at(19), () => {
    c.translate(plan.brushX, plan.brushY - 24 * (1 - at(19)))
    c.rotate(-.115)
    pool(18, 5, 125, 6)
    image("brush", -110, 5, 12)
  })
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
  })
  if (guides && !focus) {
    c.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0)
    drawGuides(c, width, height, guides)
  }
}
