// The ochre road and the silver river are opposite banks of the same painted valley.
// Soft edges let them meet under the screw even when most of the view is above the sitter.
const terrainScale = 1280 / 1672
function surface(w, h) {
  const sheet = document.createElement("canvas")
  sheet.width = Math.ceil(w)
  sheet.height = Math.ceil(h)
  return sheet.getContext("2d")
}

const planted = new WeakMap()
const views = new WeakMap()
const banks = new Map()
const strokes = new Map()
function softStroke(path, thickness, blur, t) {
  let stroke = strokes.get(path)
  if (!stroke) {
    const line = document.createElementNS("http://www.w3.org/2000/svg", "path")
    line.setAttribute("d", path)
    stroke = { length: line.getTotalLength(), path: new Path2D(path), mask: surface(418, 236) }
    strokes.set(path, stroke)
  }
  if (stroke.t !== t) {
    const m = stroke.mask
    m.clearRect(0, 0, 418, 236)
    m.save()
    m.scale(0.25, 0.25)
    m.lineCap = m.lineJoin = "round"
    m.lineWidth = thickness
    m.filter = "blur(" + blur / 4 + "px)"
    if (t < 1) m.setLineDash([t * stroke.length, 3000])
    m.stroke(stroke.path)
    m.restore()
    stroke.t = t
  }
  return stroke.mask.canvas
}
function terrain(art, phase, east) {
  let bank = banks.get(east)
  if (!bank) {
    bank = { c: surface(1000, 941) }
    banks.set(east, bank)
  }
  const time = Math.min(phase, 13)
  if (bank.time === time) return bank.c.canvas
  const c = bank.c
  c.clearRect(0, 0, 1000, 941)
  c.save()
  c.translate(east ? -672 : 0, 0)
  function wash(step, path, thickness, blur) {
    const t = smooth(time - step + 1)
    if (!t || time === 13) return
    c.save()
    c.globalAlpha = Math.min(1, t * 3)
    c.drawImage(softStroke(path, thickness, blur, t), 0, 0, 1672, 944)
    c.restore()
  }
  if (east) {
    wash(2, "M1248 379 Q1182 400 1287 414 Q1320 425 1216 458", 68, 13)
    wash(3, "M1216 458 Q1190 478 1290 501 Q1342 520 1260 560", 105, 19)
    wash(5, "M776 291 Q995 256 1152 360", 204, 30)
    wash(9, "M1589 227 Q1480 325 1404 466 L1592 582", 218, 28)
    wash(10, "M1299 524 Q1274 571 1205 617 Q1178 672 1492 746", 154, 22)
  } else {
    wash(4, "M46 246 Q141 169 257 262 L333 338", 195, 28)
    wash(5, "M361 279 Q556 382 937 295", 223, 38)
    wash(6, "M127 343 Q380 374 228 412 Q154 439 404 444", 92, 14)
    wash(8, "M402 441 C348 462 61 471 281 528 Q424 580 520 666", 115, 20)
    wash(11, "M38 435 Q62 630 381 674 L655 790", 260, 40)
  }
  c.globalAlpha = 0.42 * smooth(time) + 0.58 * smooth(time - 12)
  const fog = c.createLinearGradient(0, 130, 0, 410)
  fog.addColorStop(0, "#000")
  fog.addColorStop(1, time >= 13 ? "#000" : "rgba(0,0,0," + smooth(time - 12) + ")")
  c.fillStyle = fog
  c.fillRect(0, 0, 1672, 941)
  c.globalAlpha = 1
  c.globalCompositeOperation = "source-in"
  c.drawImage(art.valley, 0, 0)
  c.restore()
  bank.time = time
  return c.canvas
}

function render(canvas, art, board, width, height, phase, focus, guides) {
  const { w, h, mid, top, bottom, side, river, road, crossing, up, near, lip, column, scroll, herb } = composition(
    width,
    height,
    get("home").checked,
  )
  const c = canvas.getContext("2d")
  const at = (n) => smooth(phase - n + 1)
  c.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0)
  c.fillStyle = "#302813"
  c.fillRect(0, 0, w, h)
  function layer(key, opacity, draw) {
    if (!opacity) return
    c.save()
    c.globalAlpha = opacity * (focus && key !== focus ? 0.09 : 1)
    draw()
    c.restore()
  }
  function clip(x, y, width, height) {
    c.beginPath()
    c.rect(x, y, width, height)
    c.clip()
  }
  function shadow(x, y, rx, ry, alpha = 0.72) {
    c.save()
    c.translate(x, y)
    c.scale(rx, ry)
    const shade = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    shade.addColorStop(0, "rgba(23,11,2," + alpha + ")")
    shade.addColorStop(1, "rgba(23,11,2,0)")
    c.fillStyle = shade
    c.fillRect(-1, -1, 2, 2)
    c.restore()
  }
  // Reflect the outer terrain at its native scale on extra-wide displays.
  function extend(t, image, x, y, length, rise) {
    t.drawImage(image, x, y, length, rise)
    for (const dir of [-1, 1]) {
      for (
        let edge = dir < 0 ? x : x + length, flip = true;
        dir < 0 ? edge > 0 : edge < w;
        edge += length * dir, flip = !flip
      ) {
        t.save()
        t.translate(edge + (dir < 0 ? -length : 0) + (flip ? length : 0), y)
        t.scale(flip ? -1 : 1, 1)
        t.drawImage(image, 0, 0, length + 0.4, rise)
        t.restore()
      }
    }
  }
  function place(key, x, y, size) {
    const item = art[key],
      length = (size * item.width) / item.height
    // Fade planted edges into the underlying rock instead of exposing a cutout base.
    if (key === "cypresses" || key === "crags") {
      if (!planted.has(item)) {
        const field = surface(item.width, item.height)
        field.drawImage(item, 0, 0)
        field.globalCompositeOperation = "destination-in"
        const edge = field.createLinearGradient(0, item.height * 0.74, 0, item.height * 0.99)
        edge.addColorStop(0, "black")
        edge.addColorStop(1, "transparent")
        field.fillStyle = edge
        field.fillRect(0, 0, item.width, item.height)
        planted.set(item, field.canvas)
      }
      c.drawImage(planted.get(item), x - length / 2, y - size, length, size)
    } else c.drawImage(item, x - length / 2, y - size, length, size)
  }

  const back = bottom + 47
  function drawBanks(key, draw) {
    // Reuse each view's backing stores during replay and while dragging the width.
    let scene = views.get(canvas)
    if (!scene || scene.width !== w || scene.height !== back) {
      scene = { width: w, height: back, bank: surface(w, back), right: surface(w, back) }
      views.set(canvas, scene)
    }
    if (scene.key !== key) {
      for (const ctx of [scene.bank, scene.right]) {
        ctx.globalCompositeOperation = "source-over"
        ctx.clearRect(0, 0, w, back)
      }
      draw(scene.bank, scene.right)
      scene.key = key
    }
    c.drawImage(scene.bank.canvas, 0, 0)
  }
  const scale = terrainScale
  layer("mist", 1, () => {
    const y = (top - 104) * (1 - up) - up * 125
    // Continue the washes at the edges without scaling the mountain range.
    c.fillStyle = "#302e18"
    c.fillRect(0, 0, w, back)
    c.save()
    c.translate(0, y)
    c.scale(1, -1)
    extend(c, art.mist, mid - 640, 0, 1280, 941 * scale)
    c.restore()
    extend(c, art.mist, mid - 640, y - 0.6, 1280, 941 * scale + 0.6)
    const dark = Math.min(back, y + 940 * scale)
    const dusk = c.createLinearGradient(0, dark - 300, 0, dark)
    dusk.addColorStop(0, "#20231400")
    dusk.addColorStop(1, "#22210fff")
    c.fillStyle = dusk
    c.fillRect(0, 0, w, back)
  })
  layer("valley", 1, () => {
    drawBanks(Math.min(phase, 13), (bank, right) => {
      const y = crossing - 555 * scale
      const join = right.createLinearGradient(mid - 53, 0, mid + 53, 0)
      join.addColorStop(0, "transparent")
      join.addColorStop(1, "black")
      for (const east of [false, true]) {
        const t = east ? right : bank
        const x = east ? river - (1283 - 672) * scale : road - 308 * scale
        extend(t, terrain(art, phase, east), x, y, 1000 * scale, 941 * scale)
        if (east) {
          t.globalCompositeOperation = "destination-in"
          t.fillStyle = join
          t.fillRect(0, 0, w, back)
        }
      }
      bank.drawImage(right.canvas, 0, 0)
      bank.globalCompositeOperation = "destination-in"
      const fade = bank.createLinearGradient(0, Math.max(0, y), 0, y + 940 * scale)
      fade.addColorStop(0, "transparent")
      fade.addColorStop(0.1 + 0.12 * up, "black")
      fade.addColorStop(0.71, "black")
      fade.addColorStop(1, "transparent")
      bank.fillStyle = fade
      bank.fillRect(0, 0, w, back)
    })
    // Keep the landscape a step quieter than the flesh and gilded screw.
    c.fillStyle = "rgba(50,45,21,.18)"
    c.fillRect(0, 0, w, back)
  })
  if (w > 1280) {
    const reach = (w - 1280) / 2
    for (const edge of [0, w]) {
      shadow(edge, back - 89, reach + 216, back * 0.9, 0.76)
      layer("woods", at(edge ? 19 : 11), () => {
        for (let x = 74; x < reach + 130; x += 260) place("woods", edge ? w - x : x, back + 14, 391)
      })
    }
  }
  layer("cypresses", at(7), () => {
    place("cypresses", road + 92, crossing - 30 + 18 * (1 - at(7)), 100)
  })
  layer("crags", at(18), () => {
    place("crags", river + 150, crossing - 22 + 18 * (1 - at(18)), 221)
  })
  layer("woods", at(11), () => {
    if (up) {
      c.save()
      c.globalAlpha *= up * 0.86
      place("woods", road - 64, back + 13, 422)
      c.restore()
    }
    place("woods", road - 161, back + 57, 276)
    place("woods", road + 77, back + 66, 180)
  })
  layer("woods", at(19), () => {
    if (up) {
      c.save()
      c.globalAlpha *= up * 0.73
      place("woods", river + 87, back + 21, 382)
      c.restore()
    }
    place("woods", river + 146, back + 35, 201)
  })
  layer("bridge", at(21), () => {
    const { bridge } = art
    const x = river - 74,
      y = crossing - 34
    const height = (148 * bridge.height) / bridge.width
    const arches = at(23)
    shadow(river, crossing, 88, 6, 0.45)
    // Build the masonry from the waterline and close the arches last.
    c.save()
    clip(x, y + height * (0.67 - 0.67 * arches), 148, height)
    c.globalAlpha *= 0.8
    c.drawImage(bridge, x, y, 148, height)
    c.restore()
    if (arches) {
      const light = c.globalAlpha * arches * 0.45
      for (let i = 0; i < 24; i += 2) {
        c.globalAlpha = light * (1 - i / 24)
        c.drawImage(
          bridge,
          0,
          bridge.height - 15 - i * 5,
          bridge.width,
          6,
          x + 2 * Math.sin(i * 9),
          crossing + i,
          148,
          1.3,
        )
      }
    }
  })
  layer("sill", 1, () => {
    clip(0, back, w, h - back)
    const stone = art.sill,
      size = 1350,
      rise = lip - (size / 3) * 0.476
    extend(c, stone, mid - size / 2, rise, size, size / 3)
    const tone = c.createLinearGradient(0, back, 0, lip + 138)
    tone.addColorStop(0, "#221605a3")
    tone.addColorStop(0.35, "#34200b44")
    tone.addColorStop(1, "#170e08bb")
    c.fillStyle = tone
    c.fillRect(0, back, w, h - back)
  })
  for (const east of [false, true]) {
    const base = at(east ? 19 : 14),
      shaft = at(east ? 20 : 15)
    layer("column", base, () => {
      const y = back + 49 - 20 * near
      const x = east ? w - column : column
      shadow(x + 12, y - 8, 161, 22)
      c.translate(x, y)
      if (east) c.scale(-1, 1)
      clip(-150, -129 - shaft * (y - 129), 300, y + 4)
      // The base and shaft share one original. Extend the unbroken shaft upwards.
      c.drawImage(art.column, 0, 81, 264, 860, -99, -645, 198, 645)
      for (let edge = 645, flip = true; edge < y; edge += 225, flip = !flip) {
        c.save()
        c.translate(-99, -edge)
        if (flip) c.scale(1, -1)
        c.drawImage(art.column, 0, 81, 264, 300, 0, flip ? -0.5 : -225, 198, 225.5)
        c.restore()
      }
    })
  }
  const forward = 1 - smooth((side - 174) / 100)
  layer("scroll", at(12), () => {
    const y = bottom + 105 + forward * 95 - 17 * (1 - at(12))
    shadow(scroll + 11, y - 9, 99, 15)
    place("scroll", scroll, y, 54)
  })
  layer("rosemary", at(16), () => {
    const y = bottom + 92 + forward * 102
    shadow(herb - 25 + 31 * at(22), y - 6, 75 + 44 * at(22), 10, 0.27 + 0.29 * at(17))
    c.translate(herb, y)
    c.rotate(-0.08)
    // The small flowering stem forks below the main shoot. Trace that fork so
    // both branches have natural ends, including when a player stops at 17.
    const scale = 46 / art.rosemary.height
    c.scale(scale, scale)
    c.translate(-art.rosemary.width / 2, -art.rosemary.height)
    c.lineCap = "round"
    c.strokeStyle = "#5b391c"
    c.lineWidth = 12
    const stem = new Path2D("M23 124 C142 119 269 95 433 32")
    c.stroke(stem)
    c.strokeStyle = "#ba9659"
    c.lineWidth = 3
    c.stroke(stem)
    c.save()
    c.globalAlpha *= at(17)
    c.clip(new Path2D("M0 0 H478 V48 L404 61 L389 87 L338 98 L314 102 L307 145 H0 Z"))
    c.drawImage(art.rosemary, 0, 0)
    c.restore()
    c.globalAlpha *= at(22)
    c.drawImage(art.rosemary, 0, 0)
  })
  layer("lift", 1, () => {
    const feet = bottom + 136
    shadow(mid + 32, feet - 40, 235, 66)
    for (const offset of [-99, 99]) shadow(mid + offset + 7, feet - 4, 56, 11, 0.96)
    // The stiles run behind the portrait. Both jaws meet the panel exactly.
    const size = 0.4
    c.save()
    clip(mid - 170, 0, 340, top + 1)
    c.drawImage(art.lift, mid - 402 * size, top - 229 * size, 804 * size, 1536 * size)
    c.restore()
    c.drawImage(art.lift, 0, 1180, 804, 356, mid - 402 * size, bottom - 1, 804 * size, 356 * size)
  })
  layer("paper", 1, () => {
    c.shadowColor = "#1f140ac0"
    c.shadowBlur = 7
    c.shadowOffsetX = 3
    c.drawImage(board, side, top, panelWidth, panelHeight)
  })
  if (guides && !focus) {
    c.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0)
    drawGuides(c, width, height, guides)
  }
}
