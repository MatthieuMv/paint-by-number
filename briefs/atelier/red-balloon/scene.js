register({
  id: "red-balloon",
  title: "Red Balloon",
  setting: "A Walk in Ink",
  aspect: 0.9583333333333334,
  ground: "#584731",
  music: "bars-inventions",
  ambience: "studio-paper",
  surfAt: 1,
  finale: "bars-invention-8",
  chime: "red-balloon-pen",
  chimeAt: 1,
  finaleDuration: 2220,
  elements: {
    linen: "Linen",
    tower: "Tower",
    roof: "Roof",
    arch: "Arch",
    lane: "Lane",
    rest: "Rest",
    desk: "Desk",
    clip: "Clip",
    ink: "Ink",
    pen: "Pen",
    disc: "Disc",
    walker: "Walker",
    poet: "Poet",
    tree: "Tree",
    flag: "Flag",
  },
  rewards: [
    "A sheet and a brass clip",
    "The pen sets out",
    "The first roofs",
    "Through a gate",
    "The path turns",
    "A square window",
    "On the roof",
    "A patch of green",
    "A little walker",
    "Across the square",
    "A second street",
    "A high blue roof",
    "The winding lane",
    "The far tower",
    "A glass pot",
    "The poet",
    "The path turns upwards",
    "A second tree",
    "A flag above the door",
    "The pen comes to rest",
    "The far gate",
    "A meeting on the road",
    "A loose thread",
    "A loop of string",
    "Red Balloon",
  ],
  paint({ c, w, h, x, top, bottom, left, right, pw, ph, mix, at, phase, focus, sprite, strip, shade, wash }) {
    const narrow = 1 - smooth((left - 56) / 263)
    const town = bottom - 53 - narrow * (ph + 16)
    const homeX = mix(x - 163, x - 426),
      farX = mix(x + 84, x + 407)
    const inkX = mix(x - 154, x - 380)
    const fx = mix(x + 130, x + 506),
      fy = top + mix(-201, 33)
    const a = at(24)
    strip("linen", x, h / 2, 1420, 0.5, 0.5, 1, true)
    function block(name, cx, y, size, n, opacity = 0.94) {
      const t = at(n)
      sprite(name, cx, y + 11 * (1 - t), size, t * opacity)
    }
    block("lane", homeX - 75, town + 6, 258, 2)
    block("arch", homeX + 68, town + 2, 142, 3)
    block("tower", homeX - 51, town + 3, 141, 5)
    block("flag", homeX - 54, town - 160, 56, 6)
    block("tree", homeX + 112, town + 6, 72, 7)
    block("lane", farX + 68, town + 1, -209, 10)
    block("roof", farX - 82, town + 1, 174, 11)
    block("tower", farX + mix(198, 175), town + 7, -125, 13)
    block("tree", farX + 56, town + 6, -71, 17)
    block("flag", farX - 101, town - 136, -58, 18)
    block("arch", farX + 114, town + 3, -106, 20)
    const open = smooth((left - 213) / 153)
    const under = bottom + 130 - 173 * open
    const ax = x - 80 - 405 * open,
      bx = x + 109 + 301 * open
    const mid = bx - 64 * at(21)
    const finalY = fy + 28
    const desk = bottom + 24
    strip("desk", x, desk, 1550)
    wash(desk + 61, desk + 245, [
      [0, "#55392100"],
      [1, "#342028cd"],
    ])
    // Draw the whole walk as one pen stroke. Additional vertices break the
    // straight edges into small changes of pressure and direction.
    const points = [
      [-6, town + 6, 0],
      [homeX - 93, town, 1],
      [homeX + 49, town + 2, 1],
      [homeX + 51, town - 49, 4],
      [homeX + 88, town - 51, 4],
      [homeX + 86, town + 2, 4],
      [homeX + 139, town + 1, 8],
      [x - 24, town - 3, 8],
      [x - 3, under, 8],
      [ax - 102, under + 1, 8],
      [ax, under + 1, 8],
      [ax + 144, under - 2, 9],
      [bx + 102, under + 1, 12],
      [bx + 103, town + 2, 12],
      [farX - 74, town + 4, 16],
      [farX - 76, town - 49, 16],
      [farX - 39, town - 48, 16],
      [farX - 38, town + 6, 16],
      [farX + 198, town + 4, 16],
      [farX + 201, town + 25, 16],
      [bx + 104, town + 26, 16],
      [bx + 100, under + 6, 22],
      [bx - 53, under - 5, 22],
      [bx - 56, under - 37, 22],
      [bx - 56, under - 58, 22],
      [fx - 10, finalY + 49, 22],
      [fx + 10, finalY + 20, 23],
      [fx - 8, finalY + 20, 23],
      [fx - 10, finalY + 49, 23],
      [fx + 5, finalY + 26, 23],
      [fx, finalY, 23],
    ]
    if (!focus) {
      c.save()
      c.lineCap = "round"
      c.lineJoin = "round"
      c.strokeStyle = "#251d20bc"
      c.lineWidth = 2.1
      c.beginPath()
      c.moveTo(...points[0].slice(0, 2))
      for (let i = 1; i < points.length; i++) {
        const [px, py] = points[i - 1],
          [dx, dy, n] = points[i]
        const group = points.filter((p) => p[2] === n)
        const fraction = Math.min(1, Math.max(0, at(n) * group.length - group.indexOf(points[i])))
        if (!fraction) break
        const pieces = Math.ceil(Math.hypot(dx - px, dy - py) / 11)
        for (let j = 1; j <= pieces; j++) {
          const t = Math.min(fraction, j / pieces)
          const wobble = 0.82 * Math.sin(i * 17 + j * 1.7)
          c.lineTo(px + (dx - px) * t + wobble, py + (dy - py) * t - wobble)
          if (t === fraction) break
        }
      }
      c.stroke()
      c.restore()
    }
    shade(x, bottom + 48, 288, 23, 0.9)
    sprite("rest", x, bottom + 47, 544)
    sprite("clip", x, top + 15, 83)
    const feet = under + 9
    sprite("walker", ax + 37 * at(21) - 36 * (1 - at(8)), feet, 45, at(8), -0.02)
    sprite("poet", mid + 31 * (1 - at(15)), feet, 51, at(15), 0.015)
    const iy = Math.min(h - 21, desk + mix(187, 61))
    shade(inkX, iy - 6, 86, 16, 0.91 * at(14))
    sprite("ink", inkX, iy - 28 * (1 - at(14)), 92, at(14))
    const penX = x + 71 + 312 * open,
      penY = Math.min(h - 13, desk + 183 - 104 * open)
    shade(penX, penY - 8, 161, 13, 0.75 * at(19))
    sprite("pen", penX + 53 * (1 - at(19)), penY - 8, 289, at(19), -0.08 - 0.27 * (1 - at(19)))
    sprite("disc", fx + 16 * Math.sin(a * Math.PI), fy + 16 * (1 - a), 87, Math.min(1, 3 * a), -0.33 * (1 - a), 0.5, 0.5)
  },
})
