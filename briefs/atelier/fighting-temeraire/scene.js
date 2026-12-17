register({
  id: "fighting-temeraire",
  artFolder: "/paintings/fighting-temeraire/scene/",
  title: "The Fighting Temeraire",
  setting: "The Last Mooring",
  aspect: 1.3469985358711567,
  ground: "#402c24",
  music: "scottish-adagio",
  ambience: "tide",
  surfAt: 1,
  finale: "hebrides-opening",
  chime: "bell-eight",
  finaleDuration: 3700,
  elements: {
    estuary: "Estuary",
    trestle: "Trestle",
    dock: "Dock",
    post: "Post",
    lamp: "Lamp",
    coil: "Coil",
    bell: "Bell",
    tender: "Tender",
    sail: "Sail",
    port: "Port",
    gulls: "Gulls",
  },
  rewards: [
    "On the landing",
    "Mist over the Thames",
    "The distant shore",
    "First piling",
    "Marks on the water",
    "A small sail",
    "The light opens",
    "An old mooring rope",
    "The far wharf",
    "Gulls above the river",
    "A mooring on the right",
    "The near tide",
    "A brass bell",
    "A path of gold",
    "The tender",
    "A second coil",
    "Gulls turn inland",
    "A lamp on the jetty",
    "The sail passes",
    "Ripples astern",
    "The tender comes away",
    "The wick brightens",
    "The last veil lifts",
    "Gulls over the wake",
    "Eight bells",
  ],
  paint({ c, w, h, x, top, bottom, left, right, pw, ph, mix, at, phase, focus, sprite, strip, shade, wash }) {
    const tall = smooth((h - 759) / 312)
    const tight = smooth((184 - left) / 149)
    const sun = x + pw / 2 + left * 0.44 - tall * 216
    const horizon = top + 221 - tall * (221 + top * 0.55)
    const air = Math.min(1, horizon / 172)
    const waterline = horizon + 18
    const deck = bottom + 25
    const end = at(24)
    strip("estuary", sun, horizon, 1620, 0.786, 0.605, 1, true)
    wash(horizon + 233, horizon + 470, [
      [0, "#68544c00"],
      [1, "#503f37c4"],
    ])
    c.save()
    c.globalAlpha = 0.21 * (1 - at(1)) + 0.18 * (1 - at(6)) + 0.16 * (1 - at(13)) + 0.15 * (1 - at(22))
    wash(horizon - 328, horizon + 262, [
      [0, "#bbc0c1"],
      [0.56, "#d4c3b4"],
      [1, "#59636a"],
    ])
    c.restore()
    sprite("port", mix(x - 212, x - 485), waterline + 6, 341, 0.54 * at(2))
    sprite("port", mix(x + 303, x + 658), waterline + 2, -216, 0.46 * at(8))
    const passage = at(18)
    sprite("sail", mix(x - 143, x - 394) + 49 * passage, waterline + 26, 82, at(5) * 0.81)
    sprite("gulls", mix(x - 112, x - 485) + 95 * (1 - at(9)), horizon - 102 * air, 71, 0.84 * at(9), -0.04)
    sprite("gulls", mix(x + 199, x + 522) - 76 * (1 - at(16)), horizon - 144 * air, -61, at(16) * 0.79, 0.15)
    sprite("gulls", mix(x + 29, x + 355) + 72 * (1 - at(23)), horizon - 59 * air, 44, at(23), -0.16)
    function glints(cx, y, n, alpha, color, spread) {
      if (focus || !alpha) return
      c.save()
      c.fillStyle = color
      for (let i = 0; i < n; i++) {
        const t = i / n
        c.globalAlpha = alpha * (0.54 + 0.35 * Math.cos(i * 17))
        c.beginPath()
        c.ellipse(
          cx + (Math.sin(i * 37) + 0.33 * Math.cos(i * 74)) * spread * (t + 0.36),
          y + t * 50,
          (4 + 7 * t) * alpha,
          0.5 + t,
          0.02,
          0,
          Math.PI * 2,
        )
        c.fill()
      }
      c.restore()
    }
    glints(mix(x - 148, x - 460), horizon + 36, 36, at(4) * 0.69, "#5b5452", 89)
    glints(mix(x + 79, x + 445), horizon + 97, 45, at(11) * 0.85, "#ffdfae", 43)
    glints(sun, horizon + 14, 63, at(13), "#fff0bd", 15)
    const boat = mix(x - 191, x - 466) + 37 * at(20) + mix(105, 41) * end
    const by = waterline + 80 - 21 * end
    glints(boat - 69, by - 17, 32, at(19) * 0.77, "#f8e1c4", 43)
    glints(boat - 130, by - 12, 44, end, "#fbe2bb", 73)
    sprite("tender", boat, by, 144, at(14))
    const nearPost = left - left * 0.73 + 52 * tight
    const postY = deck + 18 + tight * Math.max(0, h - deck - 6)
    const rightPost = right + left * 0.81 - 32 * tight
    strip("dock", x, deck, 1750)
    wash(deck + 134, deck + 344, [
      [0, "#2e181000"],
      [1, "#281914cc"],
    ])
    shade(x, bottom + 64, 427, 25, 0.86)
    sprite("trestle", x, bottom + 61, 738)
    shade(nearPost, postY - 6, 104, 17, 0.96 * at(3))
    shade(rightPost, postY - 9, 79, 12, 0.95 * at(10))
    sprite("post", nearPost, postY + 21 * (1 - at(3)), 183, at(3))
    sprite("post", rightPost, postY, -127, at(10))
    const hookY = postY - 215
    if (!focus && at(12)) {
      c.save()
      c.globalAlpha = at(12)
      c.fillStyle = "#453227"
      c.fillRect(nearPost - 4, hookY - 15, 8, 24)
      c.fillStyle = "#ce9056"
      c.fillRect(nearPost - 3, hookY - 14, 2, 23)
      c.restore()
    }
    sprite("bell", nearPost, hookY, 71, at(12), Math.sin(8 * Math.PI * end) * 0.24 * (1 - end), 0.5, 0.04)
    const ropeX = mix(x - 111, x - 468),
      ropeY = deck + mix(174, 67)
    shade(ropeX, ropeY - 14, 172, 26, at(7) * 0.89)
    sprite("coil", ropeX, ropeY - 18 * (1 - at(7)), 260, at(7))

    // Place the visible bases on the boards. Both cutouts have transparent
    // space below them, and the mirrored coil has a loose end on the left.
    const lampX = mix(x + 154, x + 461)
    const lampFoot = deck + mix(246, 75)
    const coilX = lampX - 112
    const coilFoot = lampFoot - 17
    shade(coilX + 16, coilFoot - 2, 102, 14, 0.95 * at(15))
    shade(coilX - 59, coilFoot + 3, 42, 6, 0.76 * at(15))
    sprite("coil", coilX, coilFoot + 12, -192, at(15))
    shade(lampX - 5, lampFoot - 4, 88, 14, 0.9 * at(17))
    sprite("lamp", lampX, lampFoot + 6, 130, at(17))

    // Keep the flame inside the glass.
    if (!focus && at(21)) {
      c.save()
      c.translate(lampX - 3, lampFoot - 48)
      c.globalCompositeOperation = "screen"
      c.globalAlpha = 0.72 * at(21)
      const flame = c.createRadialGradient(0, 0, 0, 0, 0, 33)
      flame.addColorStop(0, "#fff8cb")
      flame.addColorStop(0.35, "#ffb052a8")
      flame.addColorStop(1, "#ff8a2700")
      c.fillStyle = flame
      c.fillRect(-33, -33, 66, 66)
      c.restore()
    }
  },
})
