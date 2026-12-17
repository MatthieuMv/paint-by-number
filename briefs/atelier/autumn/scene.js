register({
  id: "autumn",
  artFolder: "/paintings/autumn/scene/",
  title: "Autumn",
  setting: "The Last Vintage",
  aspect: 0.8177777777777778,
  ground: "#372014",
  music: "dulcimer-innsbruck",
  ambience: "swinging-leaves",
  surfAt: 2,
  finale: "dulcimer-innsbruck-dance",
  finaleDuration: 2800,
  elements: {
    vista: "Vista",
    arch: "Arch",
    vine: "Vine",
    spray: "Spray",
    grapes: "Grapes",
    leaf: "Leaf",
    knot: "Knot",
    stand: "Stand",
    sill: "Sill",
    basket: "Basket",
    empty: "Empty basket",
    loose: "Loose",
    ewer: "Ewer",
    swallow: "Swallow",
  },
  rewards: [
    "The bare trestle",
    "The valley clears",
    "A stem takes root",
    "First leaves",
    "Light on the cypresses",
    "Lower leaves",
    "A hanging bunch",
    "Clouds turn to gold",
    "A second spray",
    "Wicker on stone",
    "A leaf on the sill",
    "A darker bunch",
    "Rows of vines",
    "Fruit fills the basket",
    "The first grape rolls free",
    "Leaves over the arch",
    "A copper ewer",
    "The last of the mist",
    "A tendril on the right",
    "A heavy cluster",
    "Fruit at the foot of the stand",
    "A leaf falls by the jug",
    "A distant swallow",
    "The swallows come home",
  ],
  paint({ c, w, h, x, top, bottom, left, right, pw, ph, mix, at, phase, focus, sprite, strip, shade, wash }) {
    const table = bottom + 94,
      horizon = top + mix(-256, 197)
    strip("vista", mix(x - 80, 218), horizon, 1340, 0.14, 0.44, 1, true)
    wash(horizon - 365, horizon - 150, [
      [0, "#563420"],
      [1, "#56342000"],
    ])
    c.save()
    c.globalAlpha = 0.22 * (1 - at(1)) + 0.16 * (1 - at(4)) + 0.16 * (1 - at(7)) + 0.14 * (1 - at(12)) + 0.12 * (1 - at(17))
    wash(horizon - 160, horizon + 280, [
      [0, "#4f2e23"],
      [0.38, "#e8b46c"],
      [1, "#542d1a"],
    ])
    c.restore()
    const span = 550
    for (let i = -Math.ceil(w / 850); i <= Math.ceil(w / 850); i++) sprite("arch", x + i * 447, table, span)
    const stem = mix(left - 53, x - 470)
    sprite("vine", stem, table + 5, 314, at(2), -0.09)
    sprite("spray", stem + 36, table - 426 - 18 * at(3), 195, at(3), 0.15)
    sprite("spray", stem + 35, table - 227 - 20 * at(5), -155, at(5), -0.45)
    sprite("grapes", stem + mix(39, 73), table - mix(449, 347) + 14 * at(6), 98, at(6), 0.2)
    sprite("spray", stem + mix(102, 142), table - mix(554, 499), 170, at(8), -0.2)
    sprite("grapes", stem + mix(104, 133), table - mix(531, 430) + 15 * at(11), -90, at(11))
    sprite("spray", stem + mix(162, 234), table - mix(622, 551), 161, at(15), 0.19)
    const corner = mix(right + 1, x + 473)
    sprite("spray", corner, table - 492, -206, at(18), 0.45)
    sprite("grapes", corner + 17, table - 426 + 18 * at(19), -84, at(19))
    const f = at(23)
    sprite("swallow", mix(x + 82, x + 384) - 38 * (1 - at(22)), top + mix(-281, 120), 41, at(22), -0.18)
    sprite(
      "swallow",
      mix(x + 41, x + 343) - 350 * (1 - f),
      top + mix(-244, 156) - 85 * Math.sin(f * 3.14),
      55,
      f,
      -0.36 + f * 0.42,
    )
    strip("sill", x, table - 30, 1630)
    wash(table + 44, table + 113, [
      [0, "#2c140500"],
      [1, "#25130a"],
    ])
    shade(x, table + 14, 244, 20)
    sprite("stand", x, table + 19, 466)
    sprite("knot", x, top + 41, 162)
    const bx = mix(left - 17, x - 354),
      by = table + mix(74, 5)
    shade(bx, by - 5, 145, 22, 0.86 * at(9))
    sprite("empty", bx, by - 30 * (1 - at(9)), 242, focus === "empty" ? 1 : at(9) * (1 - at(13)))
    sprite("basket", bx, by, 244, at(13))
    sprite("leaf", bx + 95, by + 9, 93, at(10), -0.3)
    const ex = mix(right + 22, x + 366),
      ey = table + mix(85, 1)
    shade(ex, ey - 6, 124, 20, 0.89 * at(16))
    sprite("ewer", ex, ey - 32 * (1 - at(16)), 159, at(16))
    for (const [n, dx, y] of [
      [14, -49, 19],
      [20, 70, 2],
    ]) {
      const cx = x + dx - 46 * (1 - at(n)),
        cy = table + mix(73, 28) + y
      shade(cx, cy - 3, 46, 9, 0.9 * at(n))
      sprite("loose", cx, cy, 75, at(n), -0.32 * (1 - at(n)))
    }
    sprite("leaf", ex - 64 + 30 * (1 - at(21)), ey + 34 - 96 * (1 - at(21)), 101, at(21), 0.55 * at(21))
  },
})
