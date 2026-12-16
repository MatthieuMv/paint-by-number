register({
  id: "the-swing",
  artFolder: "/paintings/the-swing/scene/",
  title: "The Swing",
  setting: "A Ribbon in the Leaves",
  aspect: 0.7883461868037703,
  ground: "#152320",
  music: "couperin-preludes",
  ambience: "swinging-leaves",
  surfAt: 2,
  finale: "couperin-last-prelude",
  finaleDuration: 1800,
  elements: {
    vista: "Vista",
    canopy: "Canopy",
    bed: "Bed",
    bough: "Bough",
    rope: "Rope",
    seat: "Seat",
    dove: "Dove",
    trail: "Trail",
    spray: "Spray",
    roses: "Roses",
  },
  stripFades: { canopy: [0.38, 0], bed: [0.84, 1] },
  clip: {
    canopy(c, width, height) {
      // The next row of the source sheet peeks through below the left leaves.
      // Clip in local coordinates so the same gap stays clear in mirrored repeats.
      c.beginPath()
      c.rect(-1, -1, width + 2, height + 2)
      c.rect(-1, height * 0.83, width * 0.26, height * 0.18 + 1)
      c.clip("evenodd")
    },
  },
  rewards: [
    "A swing above the pool",
    "Mist thins over the water",
    "The pool comes into view",
    "Buds on the right rope",
    "Leaves close overhead",
    "The garden floor",
    "A marble dove",
    "First white flowers",
    "Sun on the far trees",
    "A garland on the left",
    "A flowering thorn",
    "A climbing spray",
    "The first blush",
    "A rose at the plinth",
    "An opening in the trees",
    "A stem on the right",
    "A second cluster",
    "White roses trail down",
    "The bank in flower",
    "A spray by the seat",
    "A tangle of leaves",
    "Roses by the brass ring",
    "A curling stem",
    "Last roses",
    "The last veil of mist lifts",
  ],
  paint({ c, w, h, x, top, bottom, left, right, pw, ph, mix, at, phase, focus, sprite, strip, shade, wash }) {
    const crown = top - mix(233, 98)
    const ground = bottom + mix(220, 130)
    strip("vista", mix(x - 51, x - 351), mix(top - 134, top + 105), 1390, 0.2, 0.3, 1, true)
    wash(bottom - 90 - 185 * (1 - at(2)), ground, [
      [0, "#0a1c2000"],
      [1, "#122022cc"],
    ])
    c.save()
    c.globalAlpha = 0.23 * (1 - at(1)) + 0.15 * (1 - at(8)) + 0.1 * (1 - at(14)) + 0.09 * (1 - at(24))
    wash(top - 150, bottom + 30, [
      [0, "#26322c"],
      [0.5, "#7a9993"],
      [1, "#1b3337"],
    ])
    c.restore()
    const post = mix(right + 38, x + 428)
    shade(post, ground - 41, 152, 34, 0.5 * at(6))
    sprite("dove", post, ground - 45 + 18 * (1 - at(6)), -221, at(6))
    const hanger = pw / 2 + 35
    strip("bough", x, crown + 64, 1450, 0.5, 1, 1, false, true)
    for (const side of [-1, 1]) {
      const rx = x + side * hanger
      c.save()
      c.beginPath()
      c.rect(rx - 27, crown - 16, 54, bottom - crown + 11)
      c.clip()
      sprite("rope", rx, bottom, 745, 1, -Math.PI / 2, 0, 0.5)
      c.restore()
    }
    sprite("seat", x, bottom + 32, 468)
    strip("canopy", x, crown + 103 + 16 * at(4), 1520, 0.5, 1, at(4), false, true)
    sprite("trail", x + hanger + 5, crown + 132 + 33 * at(3), 105, at(3), -0.12)
    sprite("trail", x - hanger - 18, crown + 107 + 31 * at(9), -89, at(9), 0.17)
    sprite("trail", x + hanger + 24, crown + 243 + 30 * at(17), 93, at(17), 0.18)
    sprite("spray", post + 6, ground - 54, -248, at(7))
    sprite("roses", post - 13, ground - 160, 81, at(13), 0.27)
    const bank = mix(x - 209, x - 504)
    sprite("spray", bank, ground - 44 - 35 * at(10), 266, at(10), -0.27)
    sprite("spray", bank + 61, ground - 10 - 25 * at(11), 176, at(11), 0.26)
    sprite("roses", bank - 13, ground - 167, 96, at(12))
    sprite("spray", x + mix(107, 314), ground + mix(95, 21) - 23 * at(15), -168, at(15), 0.17)
    sprite("roses", x + mix(103, 301), ground - mix(15, 35), 94, at(16), -0.47)
    strip("bed", x, ground + 109 - 30 * at(5), 1490, 0.5, 1, at(5), false, true)
    strip("bed", x - 55, ground + 128 - 42 * at(18), 1240, 0.5, 1, at(18), false, true)
    wash(ground + 24, ground + 78, [
      [0, "#111e1b00"],
      [1, "#111e1ba8"],
    ])
    sprite("spray", x - mix(120, 302), ground + mix(97, 33) - 17 * at(19), 177, at(19), 0.14)
    sprite("spray", x + mix(161, 391), ground + 85 - 35 * at(20), -207, at(20), -0.22)
    sprite("roses", x + mix(205, 266), bottom + 47, 72, at(21), 0.34)
    const tx = mix(x - 117, x - 448),
      ty = top + mix(-81, 173)
    sprite("spray", tx - 58, ty + mix(158, 191) - 32 * at(22), 190, at(22), -0.4)
    sprite("roses", tx - 67, ty + 62, 69, at(23), 0.24)
  },
})
