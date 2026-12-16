register({
  id: "large-blue-horses",
  artFolder: "/paintings/large-blue-horses/scene/",
  title: "The Large Blue Horses",
  setting: "The Sleeping Hill",
  aspect: 1.7557251908396947,
  banks: ["green", "gold", "red", "dusk"],
  ground: "#312332",
  music: "borodin-notturno",
  ambience: "mountain-air",
  surfAt: 2,
  finale: "borodin-andante-end",
  finaleDuration: 2450,
  elements: {
    alps: "Alps",
    foal: "Foal",
    stand: "Stand",
    red: "Red",
    green: "Green",
    gold: "Gold",
    dusk: "Dusk",
    poplar: "Poplar",
    crown: "Crown",
    fan: "Fan",
    lily: "Lily",
  },
  rewards: [
    "A curve in the hill",
    "The foal’s back and mane",
    "The closed eye",
    "A ridge of carmine",
    "The lower fold",
    "One pale trunk",
    "A bank of green",
    "The first crown",
    "Gold in the hollow",
    "Leaves at the hoof",
    "A second trunk",
    "The near hill",
    "A smaller crown",
    "A field of ochre",
    "Leaves at the right foot",
    "A high red pass",
    "The low branches",
    "The first lily",
    "A second fan",
    "The distant treetops",
    "A violet fold",
    "A pair of lilies",
    "Green tips",
    "The last flowers",
    "The hills breathe together",
  ],
  paint({ c, w, h, x, top, bottom, left, right, pw, ph, mix, at, phase, focus, sprite, strip, shade, wash }) {
    const tall = smooth((h - 780) / 780)
    const floor = bottom + 146
    const hx = x - 70 - 440 * smooth((left - 40) / 174),
      hy = floor + 5 + tall * 245
    const breath = Math.sin(Math.PI * at(24))
    const sky = top + 167 - 378 * tall
    strip("alps", x, sky, 1670, 0.5, 0.5, 1, true)
    wash(sky - 455, sky - 285, [
      [0, "#f7d8a4"],
      [1, "#f7d8a400"],
    ])
    // Continue each painted strip below the crest with deeper bands of the
    // same pigment. All parts move together when the last wave arrives.
    function hill(name, dx, y, n, lift = 33) {
      const a = n ? at(n) : 1
      strip(name, x + dx, y + lift * (1 - a), 1510, 0.5, 0, a, false, true)
    }
    hill("red", 180, sky - 71, 3)
    hill("green", -120, sky + 4, 4)
    hill("gold", 96, sky - 47, 8)
    hill("red", -149, sky - 89 - 17 * breath, 15)
    wash(sky + 155, sky + 284, [
      [0, "#ca714000"],
      [1, "#b45042"],
    ])
    const treeY = top + mix(-17, 361) - 86 * tall
    const tx = mix(x - 235, x - 539),
      rx = mix(x + 262, x + 534)
    sprite("poplar", tx, treeY + 34 * (1 - at(5)), 160, at(5), 0.09)
    sprite("crown", tx + 26, treeY - 267 - 31 * at(7), 330, at(7))
    sprite("poplar", rx, treeY + 19 + 35 * (1 - at(10)), -150, at(10), -0.11)
    sprite("crown", rx - 40, treeY - 211 - 41 * at(12), -264, at(12))
    sprite("crown", rx + 64, treeY - 142 - 24 * at(16), 223, at(16))
    sprite("crown", tx - 81, treeY - 173 - 23 * at(19), 205, at(19))
    hill("green", 55, treeY - 77 - 22 * breath, 6)
    hill("dusk", 0, treeY - 43, 5)
    wash(treeY, treeY + 95, [
      [0, "#343e2e00"],
      [1, "#354938"],
    ])
    hill("gold", -233, floor - 266 - 11 * breath, 13)
    hill("dusk", -40, floor - 195, 11)
    wash(floor - 132, floor - 33, [
      [0, "#41213400"],
      [1, "#402436"],
    ])
    hill("green", 26, floor - 68, 0)
    hill("dusk", -173, floor - 16, 0)
    hill("gold", mix(204, 0), hy - 151, 0)
    shade(x, floor - 7, 461, 28, 0.68)
    sprite("stand", x, floor, 921)
    const rise = 8 * breath
    const body = at(1)
    shade(hx, hy - 12, 178, 28, 0.76 * body)
    const show = at(2)
    sprite("foal", hx, hy - rise, 285, body * (0.93 + 0.07 * show), 0, 0.5, 1, 0.75 + 0.51 * show)
    hill("green", 121, hy - 86 + 36 * show - 10 * breath, 0)
    wash(hy + 21, hy + 140, [
      [0, "#1a3b3800"],
      [1, "#183332"],
    ])
    hill("dusk", -92, hy - 23 - 17 * breath, 20)
    const edge = mix(x + 206, x + 518)
    sprite("fan", hx - 130, hy + 72 - 33 * at(9), 117, at(9), 0.4)
    sprite("fan", edge, hy + 84 - 41 * at(14), -237, at(14), 0.12)
    sprite("lily", edge + 42, hy - 52 - 28 * at(17), 148, at(17), 0.16)
    sprite("fan", edge - 78, hy + 127 - 46 * at(18), 170, at(18), -0.16)
    sprite("lily", hx - 114, hy + 25 - 31 * at(21), -122, at(21))
    sprite("fan", hx + 203, hy + 89 - 58 * at(22), -134, at(22))
    sprite("lily", hx + 144, hy + 63 - 55 * at(23), 88, at(23), -0.36)
    hill("red", 318, hy + 140 - 56 * at(24) - 25 * breath, 24)
    sprite("lily", hx + 249, hy + 28 - 36 * at(24), -118, at(24), -0.15)
  },
})
