// The two drawings have their own perspective. Coordinates are in the original paintings.
const views = {
  wide: {
    horizon: "M454 230 Q720 241 915 252 T1300 240",
    spring: "M1230 387 C1440 409 1080 439 1272 481",
    pool: "M1191 449 Q1268 481 1298 503",
    bluff: "M103 255 Q147 184 265 278",
    fields: "M355 325 Q750 378 1140 336",
    upper: "M119 330 C554 383 40 400 327 415",
    lower: "M327 415 C660 430 -6 461 389 542",
    crags: "M1568 264 Q1448 311 1372 425",
    trees: "M268 303 Q536 475 694 519 M901 555 Q1074 449 1155 471",
    west: "M70 542 Q217 672 487 655",
    east: "M1531 634 Q1370 717 1060 694",
    grove: "M525 648 Q775 756 1087 677",
    bank: "M1570 522 Q1482 460 1350 481",
    stream: "M1280 473 C1375 552 1090 581 1380 649 L1450 660",
    sill: 794, shaft: 104, base: 165, foot: 659,
    sprig: ["M126 843 Q209 823 317 785", "M155 830 L314 784", "M214 821 L423 833"],
    bridge: [1192, 493, 184, 45],
  },
  phone: {
    horizon: "M260 118 Q383 143 601 103",
    spring: "M574 180 C721 201 431 215 602 243",
    pool: "M532 220 Q607 241 627 258",
    bluff: "M60 168 Q132 111 192 179",
    fields: "M221 166 Q349 186 543 162",
    upper: "M64 206 C433 258 15 268 202 279",
    lower: "M202 279 C388 290 -4 309 236 383",
    crags: "M790 110 Q732 97 662 212",
    trees: "M155 177 Q238 268 306 266 M379 260 Q477 197 520 230",
    west: "M40 1182 Q107 1490 300 1458",
    east: "M798 1100 Q791 1405 642 1478",
    grove: "M192 1376 Q431 1510 656 1381",
    bank: "M793 230 Q727 200 669 238",
    stream: "M610 232 C710 276 540 310 565 350",
    sill: 1552, shaft: 56, base: 142, foot: 1330,
    sprig: ["M47 1619 Q172 1590 308 1526", "M95 1606 L301 1522", "M170 1590 L429 1603"],
    bridge: [541, 250, 155, 32],
  },
}

const bound = x => Math.max(0, Math.min(1, x))

function surface(width, height) {
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  return canvas.getContext("2d", { willReadFrequently: true })
}

function landscape(canvas, format, dawn, valley, art) {
  const phone = format === "phone"
  const v = views[format]
  const width = canvas.width = art.naturalWidth
  const height = canvas.height = art.naturalHeight
  const view = canvas.getContext("2d", { willReadFrequently: true })
  const settled = surface(width, height)
  const mask = surface(width, height)
  const scale = phone ? 0.53 : 1
  const [bx, by, bw, bh] = v.bridge
  let completed = -1

  const brush = document.createElementNS("http://www.w3.org/2000/svg", "path")
  function stroke(path, thickness, blur, fraction) {
    brush.setAttribute("d", path)
    const length = brush.getTotalLength()
    mask.save()
    mask.lineCap = "round"
    mask.lineWidth = thickness
    mask.setLineDash([length * fraction, length + 1])
    if (blur) mask.filter = "blur(" + blur + "px)"
    mask.stroke(new Path2D(path))
    mask.restore()
  }

  // Match the pigments of the final landscape from the start. Keep open
  // water at the crossing and trees where the columns will stand.
  const background = surface(width, height)
  background.drawImage(valley, 0, 0)
  mask.save()
  mask.filter = "blur(13px)"
  const inset = v.shaft + 46
  mask.fillRect(inset, -45, width - inset * 2, v.sill - 30)
  mask.globalCompositeOperation = "destination-out"
  mask.fillRect(bx - 36, by - 36, bw + 72, bh + 72)
  mask.filter = "none"
  mask.globalCompositeOperation = "source-in"
  mask.drawImage(art, 0, 0)
  mask.restore()
  background.drawImage(mask.canvas, 0, 0)
  const land = background.canvas

  // Paint through the same strokes on both layouts. The open valley sits
  // underneath the architecture, so the river can run before the crossing.
  function reveal(ctx, n, t) {
    if (!t) return
    const p = t * t * (3 - 2 * t)
    const wash = (path, size, fuzz) => stroke(path, size * scale, fuzz * scale, p)
    function layer(source, draw) {
      mask.clearRect(0, 0, width, height)
      mask.save()
      draw()
      mask.restore()
      mask.save()
      mask.globalCompositeOperation = "source-in"
      mask.drawImage(source, 0, 0)
      mask.restore()
      ctx.save()
      ctx.globalAlpha = bound(t * 3)
      ctx.drawImage(mask.canvas, 0, 0)
      ctx.restore()
    }
    function base(right) {
      const bottom = v.sill + 49
      const rise = (bottom - v.foot) * p
      mask.filter = "blur(2px)"
      if (!right) {
        mask.beginPath()
        mask.rect(0, 0, width, height)
        mask.moveTo(v.base + 4, v.sill + 12)
        mask.lineTo(v.base + 4, v.sill + 60)
        mask.lineTo(phone ? 28 : 91, v.sill + 60)
        mask.closePath()
        mask.clip("evenodd")
      }
      mask.fillRect(right ? width - v.base - 2 : 0, bottom - rise, v.base + 2, rise)
    }
    function column(right) {
      const side = v.shaft + 6
      const bottom = v.foot + 3
      const top = bottom * (1 - p)
      mask.filter = "blur(2px)"
      mask.fillRect(right ? width - side : 0, top, side, bottom - top)
      if (top < 90) mask.fillRect(right ? width - side - 26 : 0, top, side + 26, 90 - top)
    }
    switch (n) {
      case 1: layer(land, () => wash(v.horizon, 162, 38)); break
      case 2: layer(land, () => wash(v.spring, 102, 21)); break
      case 3: layer(land, () => wash(v.pool, 164, 32)); break
      case 4: layer(land, () => wash(v.bluff, 164, 29)); break
      case 5: layer(land, () => wash(v.fields, 182, 38)); break
      case 6: layer(land, () => wash(v.upper, phone ? 108 : 142, 17)); break
      case 7: layer(land, () => wash(v.trees, 101, 23)); break
      case 8: layer(land, () => wash(v.lower, phone ? 207 : 166, 21)); break
      case 9: layer(land, () => wash(v.bank, 206, 29)); break
      case 10:
        layer(land, () => {
          wash(v.stream, 183, 23)
          if (phone) stroke("M474 260 Q550 286 651 287", 111, 21, p)
        })
        break
      case 11: layer(land, () => stroke(v.west, phone ? 318 : 237, 42, p)); break
      case 12: layer(land, () => stroke(v.grove, phone ? 314 : 255, 45, p)); break
      case 13:
        layer(land, () => {
          mask.filter = "blur(65px)"
          mask.globalAlpha = p
          mask.fillRect(-180, -180, width * .62, v.sill + 280)
        })
        break
      case 14:
        layer(art, () => {
          mask.save()
          base(false)
          mask.restore()
          stroke(phone ? "M0 1640 L130 1651" : "M0 865 L167 864", 60, 16, p)
        })
        break
      case 15: layer(art, () => column(false)); break
      case 16:
        layer(art, () => {
          stroke(v.sprig[0], phone ? 31 : 24, 2, p)
          if (!phone) stroke("M153 849 Q335 876 607 846", 80, 19, p)
        })
        break
      case 17:
        layer(art, () => {
          stroke(v.sprig[1], phone ? 68 : 49, 3, p)
          if (!phone) stroke("M480 826 L1040 839", 81, 15, p)
          mask.filter = "blur(26px)"
          mask.globalAlpha = p
          mask.fillRect(-80, v.sill + 65, width * .72, height - v.sill)
        })
        break
      case 18: layer(land, () => wash(v.crags, 247, 37)); break
      case 19:
        layer(land, () => stroke(v.east, phone ? 416 : 348, 55, p))
        layer(art, () => base(true))
        break
      case 20: layer(art, () => column(true)); break
      case 21:
        layer(land, () => {
          mask.filter = "blur(32px)"
          mask.globalAlpha = p
          mask.fillRect(width * .36, -65, width * .64 - v.shaft - 72, v.foot)
        })
        layer(art, () => {
          mask.filter = "blur(1px)"
          mask.translate(bx, by)
          mask.scale(bw, bh)
          mask.fillRect(-.08, -.04, .29 * p, 1.24)
          mask.fillRect(1.08 - .29 * p, -.04, .29 * p, 1.24)
          for (const x of [.395, .62]) mask.fillRect(x - .035, 1.24 - .68 * p, .07, .68 * p)
        })
        break
      case 22:
        layer(art, () => {
          stroke(v.sprig[2], phone ? 92 : 56, 4, p)
          mask.filter = "blur(22px)"
          mask.globalAlpha = p
          mask.fillRect(width * .48, v.sill + 14, width, height - v.sill)
        })
        break
      case 23:
        // Grow the arches toward the central span before its reflection settles.
        layer(art, () => {
          mask.filter = "blur(2px)"
          const reach = .53 * bw * bound(t * 1.65)
          mask.fillRect(bx, by - 3, reach, bh + 5)
          mask.fillRect(bx + bw - reach, by - 3, reach, bh + 5)
        })
        ctx.save()
        ctx.globalAlpha = p
        ctx.drawImage(art, 0, 0)
        ctx.restore()
        reflection(ctx, bound((t - .5) * 2))
        break
    }
  }

  function reflection(ctx, p) {
    // Broken horizontal strokes let the inverted arch dissolve downstream.
    ctx.save()
    const depth = Math.round(bh * .77)
    for (let i = 0; i < depth * p; i++) {
      const sway = Math.sin(i * 2.8 + 14 * p) * (1 + i * .12)
      ctx.globalAlpha = .39 * (1 - i / depth) * p
      ctx.drawImage(art, bx + bw * .21, by + bh * .88 - i, bw * .49, 1,
        bx + bw * .21 + sway, by + bh + i, bw * .49, 1)
    }
    ctx.restore()
  }

  // During a transition only the incoming object needs to be drawn again.
  return (position) => {
    const whole = Math.floor(position)
    if (whole === 23 && completed !== 23) {
      settled.drawImage(art, 0, 0)
      reflection(settled, 1)
      completed = 23
    } else if (whole < completed || completed < 0) {
      settled.drawImage(dawn, 0, 0, width, height)
      completed = 0
    }
    while (completed < whole) reveal(settled, ++completed, 1)
    view.drawImage(settled.canvas, 0, 0)
    if (whole < position) reveal(view, whole + 1, position - whole)
  }
}
