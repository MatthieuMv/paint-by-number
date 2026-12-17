register({
  id: "red-balloon",
  title: "Red Balloon",
  setting: "The First Star",
  aspect: 23 / 24,
  ground: "#12203c",
  artFolder: "/paintings/red-balloon/scene/",
  music: "bars-inventions",
  ambience: "studio-paper",
  surfAt: 1,
  finale: "bars-invention-8",
  chime: "red-balloon-pen",
  chimeAt: 11,
  finaleDuration: 2750,
  elements: {
    sky: "Twilight", chimneys: "Chimneys", tower: "Belfry", pair: "Neighbors", house: "The first house",
    tiles: "Slate roof", easel: "Butterfly screws", child: "The child", cat: "The cat", star: "The first star",
  },
  rewards: [
    "Above the town", "A light comes on", "Chimney pots", "The neighbors", "A second light",
    "The belfry", "Gold in the tower", "Smoke on the evening air", "Two swifts",
    "The last of the sun", "A child on the ridge", "A fine thread", "Someone to sit with",
    "The thread catches the wind", "Above the chimneys", "Flecks of gold",
    "Gold at the end of the thread", "The thread unspools", "Dust of the Milky Way", "Higher than the roofs",
    "A scattering of sparks", "Above the paper", "Ultramarine", "The thread goes taut", "The first star",
  ],
  paint({ c, x, w, h, top, bottom, left, right, at, focus, sprite, strip, wash, shade }) {
    const across = smooth((left - 94) / 57)
    const childX = x + 24 + across * (Math.min(w / 2 - 94, right - x + 140) - 24)
    // Keep both heads below the ledge until there is room beside it.
    const wide = smooth((childX - right - 46) / 26)
    const mix = (small, large) => small + (large - small) * wide
    const ridge = bottom + mix(167, 21)
    const slope = mix(-0.027, -0.095)
    const roofY = (cx) => ridge + (cx - x) * slope
    const skyline = mix(top + 14, ridge + 55)
    const seat = roofY(childX) + 4
    const childWidth = 87
    const handX = childX + childWidth * 0.45
    const handY = seat - childWidth * 1.24
    const starX = mix(x + 158, right + left * 0.46)
    const starY = Math.max(78, top * 0.38)
    const end = at(24)

    strip("sky", x, ridge + 25, Math.max(1420, w + 4, (ridge + 25) * 2.12), 0.5, 0.86, 1, true)
    if (!focus) {
      c.save()
      c.globalAlpha = 0.25 * (1 - at(9))
      wash(0, ridge, [[0, "#39405c"], [1, "#45304a"]])
      c.globalAlpha = at(22) * 0.42
      wash(0, ridge, [[0, "#090725"], [0.6, "#13204788"], [1, "#152b4700"]])
      c.restore()
    }

    function halo(cx, cy, radius, alpha) {
      if (focus || !alpha) return
      c.save()
      c.globalCompositeOperation = "screen"
      c.globalAlpha = alpha
      const light = c.createRadialGradient(cx, cy, 0, cx, cy, radius)
      light.addColorStop(0, "#ffe892")
      light.addColorStop(0.25, "#ffae3895")
      light.addColorStop(1, "#f7751800")
      c.fillStyle = light
      c.fillRect(cx - radius, cy - radius, 2 * radius, 2 * radius)
      c.restore()
    }
    function pane(cx, cy, width, height, amount, opacity) {
      if (focus || !opacity) return
      c.save()
      c.globalCompositeOperation = "multiply"
      c.globalAlpha = (1 - amount) * 0.89 * opacity
      c.fillStyle = "#31334e"
      c.fillRect(cx - width / 2, cy - height / 2, width, height)
      c.restore()
      halo(cx, cy, width * 2.1, amount * opacity * 0.45)
    }

    const houseX = mix(x - 226, Math.max(-10, x - 585))
    const pairX = mix(x - 13, Math.max(198, x - 350))
    const towerX = mix(x - 103, Math.min(left * 0.62, pairX - 14))
    const towerY = mix(skyline + 16, skyline - 148)
    const pairY = skyline + 19
    const houseY = skyline + mix(13, 30)
    const chimneyBase = skyline + mix(20, 33) - 87 * at(3)
    const distantX = mix(x - 96, pairX - 134)

    sprite("chimneys", distantX, chimneyBase, 436, at(2) * 0.88)
    function belfry() {
      sprite("tower", towerX, towerY + 22 * (1 - at(5)), 91, at(5))
      halo(towerX + 9, towerY - 103, 55, 0.74 * at(6))
    }
    if (wide > 0.5) belfry()
    sprite("pair", pairX, pairY + 15 * (1 - at(3)), 287, at(3))
    pane(pairX - 39, pairY - 101 + 15 * (1 - at(3)), 26, 38, at(4), at(3))
    pane(pairX + 97, pairY - 70 + 15 * (1 - at(3)), 18, 27, at(15), at(3))
    sprite("house", houseX, houseY, 316)
    pane(houseX + 41, houseY - 82, 50, 62, at(1), 1)
    if (wide <= 0.5) belfry()
    // On tall screens the upper street continues behind the left edge of the sheet.
    if (wide < 1) {
      c.save()
      c.beginPath()
      c.rect(0, skyline - 10, left + 6, h)
      c.clip()
      for (let y = skyline - 10; y < ridge + 45; y += 180) {
        strip("tiles", x, y, 1500, 0.5, 0, 1, false, true)
      }
      wash(skyline, bottom, [[0, "#10204300"], [1, "#10102ab0"]])
      c.restore()
    }
    if (!focus) {
      const chimneyX = pairX - 52
      const chimneyY = pairY - 268
      c.save()
      c.globalAlpha = at(7) * 0.23
      c.lineCap = "round"
      for (let line = 0; line < 21; line++) {
        c.beginPath()
        c.strokeStyle = "#f4d6ae29"
        c.lineWidth = 1 + (line % 4)
        for (let index = 0; index <= 60 * at(7); index++) {
          const t = index / 60
          const drift = t * t * (28 + line * 2.8 + 14 * at(14)) + 8 * Math.sin(9 * t + line / 9)
          c.lineTo(chimneyX + drift, chimneyY - t * (63 + line * 1.8))
        }
        c.stroke()
      }
      c.restore()

      function swifts(cx, cy, count, amount) {
        if (!amount) return
        c.save()
        c.lineCap = "round"
        c.strokeStyle = "#dbab66"
        for (let index = 0; index < count; index++) {
          c.save()
          c.globalAlpha = amount * 0.85
          c.translate(cx + index * 36 - 127 * (1 - amount), cy + 14 * Math.sin(index * 9) - 6 * index)
          c.rotate(-0.27 + index * 0.16)
          const wing = 7 + 4 * Math.cos(13 * amount + index)
          c.beginPath()
          c.moveTo(-12, -wing)
          c.quadraticCurveTo(-3, -6, 0, 0)
          c.quadraticCurveTo(5, -6, 14, -wing * 0.6)
          c.lineWidth = 2.45
          c.stroke()
          c.translate(0, -0.75)
          c.strokeStyle = "#10162b"
          c.lineWidth = 1.8
          c.stroke()
          c.restore()
        }
        c.restore()
      }
      swifts(mix(x - 146, left * 0.25), mix(top * 0.18, top + 32), 2, at(8))
      swifts(mix(x + 13, left * 0.6), mix(top * 0.23, top + 7), 3, at(14))
    }

    // One sloping seam, with every contact point measured along it.
    c.save()
    c.translate(x, ridge)
    c.rotate(Math.atan(slope))
    c.translate(-x, -ridge)
    const tileWidth = 1670
    const pitch = tileWidth * 224 / 1754
    for (let y = ridge - 9; y < h + w * Math.abs(slope); y += pitch) {
      strip("tiles", x, y, tileWidth, 0.5, 0, 1, false, true)
    }
    c.restore()
    sprite("easel", x, bottom - 6, 515, 1, 0, 0.5, 0)
    // The lower edge of the easel disappears behind the next course of tiles.
    if (bottom + 166 < h) strip("tiles", x, bottom + 156, 1690)
    wash(bottom + 116, bottom + 349, [[0, "#08132900"], [1, "#080c20dc"]])

    const catX = childX + 66
    shade(childX - 3, seat - 1, 50, 7, 0.84 * at(10))
    shade(catX + 3, roofY(catX) + 2, 26, 5, 0.9 * at(12))
    sprite("cat", catX, roofY(catX) + 4, 45, at(12))
    sprite("child", childX, seat, childWidth, at(10))

    if (!focus) {
      // The filament goes round the paper, never over a region or a number.
      const bend = Math.max(right + left * 0.5, handX + 16)
      const clear = smooth((handX - right) / 44)
      const turnY = bottom - 4 + clear * (handY - 116 - bottom)
      const reach = 0.055 * at(11) + 0.12 * at(13) + 0.21 * at(17) + 0.27 * at(19) + 0.19 * at(21) + 0.14 * at(23)
      const points = []
      const curve = (a, b, d, e, t) => a * (1 - t) ** 3 + 3 * b * (1 - t) ** 2 * t + 3 * d * (1 - t) * t ** 2 + e * t ** 3
      for (let index = 0; index <= 160; index++) {
        const t = index / 160
        const arc = curve(handX, handX + Math.min(left * 0.26, 71), starX + 68, starX, t)
        let side = bend + Math.min(20, left * 0.15) * Math.sin(Math.PI * smooth((t - 0.16) / 0.57))
        if (t < 0.16) side = curve(handX, handX + Math.min(47, (bend - handX) * 0.8), bend, bend, t / 0.16)
        if (t > 0.73) side = curve(bend, bend, starX + 42, starX, (t - 0.73) / 0.27)
        const rise = t < 0.16
          ? curve(handY, handY - 49, turnY + 75 - 38 * clear, turnY, t / 0.16)
          : turnY + (starY - turnY) * (t - 0.16) / 0.84
        points.push([mix(side, arc), mix(rise, handY - (handY - starY) * t)])
      }
      const last = Math.round(Math.min(1, reach) * 160)
      if (last) {
        c.save()
        c.lineWidth = 1.35
        c.strokeStyle = "#664120a0"
        c.beginPath()
        for (let index = 0; index <= last; index++) c.lineTo(...points[index])
        c.stroke()
        c.lineWidth = 1.16
        c.strokeStyle = "#ffe09a"
        c.stroke()
        c.restore()
        halo(...points[last], 16, at(16) * 0.94)
      }
      function dust(cx, cy, count, amount, radius = 128) {
        if (!amount) return
        c.save()
        c.fillStyle = "#ffe6ac"
        for (let index = 0; index < count; index++) {
          const dx = Math.sin(31 * index) * radius
          const dy = 52 * Math.cos(index * 13.7) - 0.29 * dx
          c.globalAlpha = amount * (0.65 + 0.32 * Math.cos(index))
          c.beginPath()
          c.arc(cx + dx, cy + dy, 0.5 + (index % 7) * 0.18, 0, Math.PI * 2)
          c.fill()
        }
        c.restore()
      }
      dust(mix(childX - 80, childX + 65), seat - 55, 13, at(15), 46)
      dust(mix(x - 108, left * 0.43), mix(top * 0.28, 71), 32, at(18))
      dust(starX, starY + 36, 27, at(20))
    }
    halo(starX, starY, 86, 0.56 * end + 0.39 * Math.sin(end * Math.PI))
    sprite("star", starX, starY, 49, end, -0.48 * (1 - end), 0.5, 0.47)
  },
})
