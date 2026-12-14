// The two drawings have their own perspective. Coordinates are in the original paintings.
const views = {
  wide: {
    horizon: "M368 234 Q570 226 800 254 T1360 240",
    spring: "M1230 387 C1440 409 1080 439 1272 481",
    pool: "M1220 461 Q1268 486 1298 482",
    bluff: "M103 255 Q147 184 265 278",
    fields: "M355 325 Q750 378 1140 336",
    road: "M119 330 C554 383 40 400 327 415 S9 470 389 542",
    crags: "M1568 264 Q1448 311 1372 425",
    trees: "M268 303 Q536 475 694 519 M901 555 Q1074 449 1155 471",
    woods: "M121 626 Q450 735 739 732 T1557 727",
    stream: "M1280 473 C1375 552 1090 581 1380 649 L1450 660",
    sill: 794, shaft: 104, base: 165, joint: 754, foot: 659,
    sprig: ["M126 843 Q209 823 317 785", "M155 830 L314 784", "M214 821 L423 833"],
    flower: [330, 820], bridge: [1192, 493, 184, 45],
  },
  phone: {
    horizon: "M218 118 Q383 143 636 103",
    spring: "M574 180 C721 201 431 215 602 243",
    pool: "M570 232 Q607 241 627 243",
    bluff: "M60 168 Q132 111 192 179",
    fields: "M221 166 Q349 186 543 162",
    road: "M64 206 C433 258 15 268 202 279 S-4 309 236 383",
    crags: "M790 110 Q732 97 662 212",
    trees: "M155 177 Q238 268 306 266 M379 260 Q477 197 520 230",
    woods: "M82 1242 Q350 1460 756 1350",
    stream: "M610 232 C710 276 540 310 565 350",
    sill: 1552, shaft: 56, base: 142, joint: 1466, foot: 1330,
    sprig: ["M47 1619 Q172 1590 308 1526", "M95 1606 L301 1522", "M170 1590 L429 1603"],
    flower: [322, 1584], bridge: [541, 250, 155, 32],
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
  const [fx, fy] = v.flower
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

  function reveal(ctx, n, t) {
    if (!t) return
    const p = t * t * (3 - 2 * t)
    const country = n <= 10
    mask.clearRect(0, 0, width, height)
    mask.save()
    const wash = (path, size, fuzz) => stroke(path, size * scale, fuzz * scale, p)
    switch (n) {
      case 1: wash(v.horizon, 235, 44); break
      case 2: wash(v.spring, 75, 12); break
      case 3: wash(v.pool, 149, 27); break
      case 4: wash(v.bluff, 243, 32); break
      case 5: wash(v.fields, 205, 40); break
      case 6: wash(v.road, 138, 19); break
      case 7: wash(v.crags, 254, 28); break
      case 8: wash(v.trees, 158, 19); break
      case 9: stroke(v.woods, phone ? 554 : 424, 55, p); break
      case 10:
        wash(v.stream, 147, 15)
        mask.globalAlpha = p
        mask.fillRect(0, 0, width, height)
        break
      case 11:
      case 12:
      case 13:
      case 14: {
        const top = n === 11 ? v.joint : n === 12 ? v.foot : 0
        const bottom = n === 11 ? v.sill + 49 : n === 12 ? v.joint + 4 : v.foot + 3
        const side = n <= 12 ? v.base + 2 : v.shaft + 6
        const rise = (bottom - top) * p
        mask.filter = "blur(2px)"
        if (n === 11) {
          mask.beginPath()
          mask.rect(0, 0, width, height)
          mask.moveTo(v.base + 4, v.sill + 12)
          mask.lineTo(v.base + 4, v.sill + 60)
          mask.lineTo(phone ? 28 : 91, v.sill + 60)
          mask.closePath()
          mask.clip("evenodd")
        }
        if (n !== 14) mask.fillRect(0, bottom - rise, side, rise)
        if (n !== 13) mask.fillRect(width - side, bottom - rise, side, rise)
        if (n >= 13 && bottom - rise < 90) {
          mask.fillRect(n === 13 ? 0 : width - side - 26, bottom - rise, side + 26, 90 - bottom + rise)
        }
        break
      }
      case 15: stroke(v.sprig[0], 16, 2, p); break
      case 16: stroke(v.sprig[1], phone ? 68 : 49, 3, p); break
      case 17:
        stroke(v.sprig[2], phone ? 92 : 56, 4, p)
        mask.globalCompositeOperation = "destination-out"
        mask.filter = "blur(3px)"
        mask.beginPath()
        mask.ellipse(fx + 4, fy, phone ? 48 : 34, 20, 0, 0, 2 * Math.PI)
        mask.fill()
        break
      case 18:
      case 19:
      case 20:
      case 21:
        mask.filter = "blur(1px)"
        mask.translate(bx, by)
        mask.scale(bw, bh)
        if (n === 18) {
          mask.fillRect(-.08, -.04, .29 * p, 1.24)
          mask.fillRect(1.08 - .29 * p, -.04, .29 * p, 1.24)
        }
        if (n === 19) {
          for (const x of [.395, .62]) mask.fillRect(x - .035, 1.24 - .68 * p, .07, .68 * p)
        }
        if (n === 20) mask.fillRect(.18, 1.24 - 1.07 * p, .64, 1.07 * p)
        if (n === 21) mask.fillRect(-.1, -.28, 1.2 * p, 1.65)
        break
      case 22:
        mask.filter = "blur(2px)"
        mask.beginPath()
        mask.arc(fx, fy, 64 * p, 0, Math.PI * 2)
        mask.fill()
        break
      case 23:
        // Finish the contact shadows and the soft margins of the terrace.
        mask.fillRect(0, 0, width, height)
        break
    }
    mask.restore()
    mask.save()
    mask.globalCompositeOperation = "source-in"
    mask.drawImage(country ? valley : art, 0, 0)
    mask.restore()
    ctx.save()
    ctx.globalAlpha = n === 23 ? p : bound(t * 3)
    ctx.drawImage(mask.canvas, 0, 0)
    ctx.restore()
    if (n === 23) reflection(ctx, p)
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
    } else if (whole >= 10 && (whole < completed || completed < 10)) {
      settled.drawImage(valley, 0, 0)
      completed = 10
    } else if (whole < completed || completed < 0) {
      settled.drawImage(dawn, 0, 0, width, height)
      completed = 0
    }
    while (completed < whole) reveal(settled, ++completed, 1)
    view.drawImage(settled.canvas, 0, 0)
    if (whole < position) reveal(view, whole + 1, position - whole)
  }
}
