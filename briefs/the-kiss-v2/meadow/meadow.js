// The lines follow the gilded edge of the turf and the two mosaic boughs.
// The phone has a taller canopy and a separate drawing of the hanging flowers.
const gardens = {
  phone: {
    seam: [1334, 1326, 1358, 1361, 1382, 1398, 1398, 1374, 1350, 1360, 1405, 1391, 1360, 1354, 1363, 1372, 1353, 1329],
    moon: [426, 190],
    trunkLeft: "M-8 347 Q21 240 86 208 Q116 160 198 152",
    trunkRight: "M856 347 Q826 230 762 192 Q711 158 646 151",
    leavesLeft: "M28 257 Q72 150 102 58 M79 157 L13 48",
    olivesLeft: "M53 125 Q145 41 249 32 M115 56 L180 112",
    leavesRight: "M803 242 Q793 94 717 35 M768 115 L843 37",
    olivesRight: "M752 138 Q710 63 601 38",
    reachLeft: "M162 157 Q254 127 323 132 L393 97",
    reachRight: "M677 157 Q564 130 501 104 L466 100",
    crescent: ["M387 194 Q408 214 430 209", "M461 157 Q461 201 430 209"],
    chain: "M544 1500 C544 1580 524 1644 577 1644 Q635 1645 644 1514",
  },
  wide: {
    seam: [633, 643, 667, 720, 756, 750, 703, 695, 727, 771, 754, 700, 647, 670, 624, 620, 646, 621],
    moon: [834, 44],
    trunkLeft: "M-8 393 Q23 242 103 170 Q140 139 205 138",
    trunkRight: "M1621 441 Q1709 250 1611 174 Q1554 116 1441 122",
    leavesLeft: "M20 220 Q47 78 111 25 M43 119 L5 32",
    olivesLeft: "M50 92 Q148 24 237 24 M100 47 L159 103",
    leavesRight: "M1644 227 Q1621 74 1547 26 M1615 125 L1665 35",
    olivesRight: "M1565 112 Q1476 59 1416 6",
    reachLeft: "M175 143 Q322 66 395 85 T636 51",
    reachRight: "M1493 122 Q1361 111 1293 64 T1064 79",
    crescent: ["M798 51 Q816 69 838 65", "M869 14 Q869 59 838 65"],
    chain: "M1118 741 C1153 901 1272 900 1311 738",
  },
}

function meadow(canvas, format, painting, maskBackground) {
  const view = gardens[format]
  const phone = format === "phone"
  const width = canvas.width = painting.naturalWidth
  const height = canvas.height = painting.naturalHeight
  const display = canvas.getContext("2d")
  function surface() {
    const layer = document.createElement("canvas")
    layer.width = width
    layer.height = height
    return layer.getContext("2d", { willReadFrequently: true })
  }
  const sky = surface()
  const settled = surface()
  const mask = surface()
  // Borrow the unbroken brushwork between the branches, above the meadow.
  const source = phone ? [35, 361, 780, 710] : [320, 180, 1030, 267]
  sky.drawImage(maskBackground || painting, ...source, 0, 0, width, height)
  const [moonX, moonY] = view.moon
  const limit = value => Math.max(0, Math.min(1, value))
  const ease = value => limit(value) ** 2 * (3 - 2 * limit(value))
  const stroke = document.createElementNS("http://www.w3.org/2000/svg", "path")
  const chord = 2050 / 3000
  let completed = -1

  function line(path, thickness, fraction, blur = 4, cap = "round") {
    if (fraction <= 0) return
    stroke.setAttribute("d", path)
    const length = stroke.getTotalLength()
    mask.save()
    mask.filter = "blur(" + blur + "px)"
    mask.lineCap = cap
    mask.lineWidth = thickness
    if (fraction < 1) mask.setLineDash([length * fraction, length + 1])
    mask.stroke(new Path2D(path))
    mask.restore()
  }

  // Follow the undulations of the shelf, including the lobes beneath the flowers.
  function edge(x) {
    const along = limit(x / width) * (view.seam.length - 1)
    const index = Math.floor(along)
    const low = view.seam[index]
    return low + ((view.seam[index + 1] ?? low) - low) * (along - index)
  }
  function turf(start, stop, fraction, top, bottom) {
    const taper = top > 100 ? 165 : 78
    const left = width * Math.min(start, stop)
    const right = width * Math.max(start, stop)
    const spread = start < stop ? 1 : -1
    const front = width * (start + (stop - start) * fraction)
    mask.save()
    mask.filter = "blur(4px)"
    mask.beginPath()
    for (let x = left; x <= right; x += 3) {
      const along = spread * (front - x)
      const reach = ease((along + 45) / taper)
      const fringe = 8 * Math.sin(x * .19) + 6 * Math.sin(x * .52) + 5 * Math.cos(x * .093)
      mask.lineTo(x, edge(x) - (top + fringe) * reach)
    }
    for (let x = right; x >= left; x -= 3) {
      const reach = ease((spread * (front - x) + 45) / taper)
      mask.lineTo(x, edge(x) + (bottom + 7 * Math.sin(x * .105)) * reach)
    }
    mask.closePath()
    mask.fill()
    mask.restore()
  }
  function pendants(start, stop, fraction) {
    mask.save()
    mask.filter = "blur(3px)"
    const first = Math.round(start * width)
    const last = Math.round(stop * width)
    mask.beginPath()
    for (let x = first; x <= last; x++) mask.lineTo(x, edge(x) + 13)
    for (let x = last; x >= first; x--) {
      // Vary the length and timing of adjacent stems under gravity.
      const offset = .07 * (1 + Math.cos(x * .07)) + .05 * (1 + Math.sin(x * .17))
      const distance = limit((fraction - offset) / (1 - offset))
      const origin = edge(x) + 13
      mask.lineTo(x, origin + (height - origin + 12) * distance ** 1.4)
    }
    mask.closePath()
    mask.fill()
    mask.restore()
  }

  function arrive(context, stage, fraction) {
    const progress = ease(fraction)
    mask.clearRect(0, 0, width, height)
    mask.save()
    switch (stage) {
      case 1: turf(-.05, .26, progress, 60, 39); break
      case 2: pendants(-.03, phone ? .18 : .175, progress); break
      case 3: turf(-.05, .215, progress, phone ? 360 : 288, 29); break
      case 4: turf(1.05, .73, progress, 60, 39); break
      case 5: pendants(.82, 1.03, progress); break
      case 6:
        line(view.trunkLeft, 63, progress)
        line(phone ? "M27 280 L129 269" : "M12 312 L127 253", 86, ease((fraction - .45) * 2))
        break
      case 7: turf(1.05, .80, progress, phone ? 316 : 270, 28); break
      case 8: line(view.leavesLeft, 125, progress); break
      case 9: turf(.19, .56, progress, 76, 47); break
      case 10: turf(.09, .42, progress, 310, 28); break
      case 11: pendants(.158, .30, progress); break
      case 12: pendants(.73, .84, progress); break
      case 13:
        line(view.trunkRight, 92, progress)
        if (!phone) line("M1658 338 L1597 307", 104, progress)
        line(phone ? "M821 258 L712 248" : "M1653 241 L1544 223", 92, ease((fraction - .4) * 2))
        break
      case 14:
        line(view.olivesLeft, 129, progress)
        line(phone ? "M109 181 L254 208" : "M123 166 L237 197", 100, progress)
        break
      case 15: turf(.82, .45, progress, 68, 48); break
      case 16:
        line(view.reachLeft, 161, progress)
        line(phone ? "M201 109 L293 38" : "M261 90 L386 2", 112, progress)
        break
      case 17:
        turf(.91, .3, progress, 280, 26)
        line(phone ? "M305 122 L404 93" : "M360 60 L637 28", 126, progress)
        break
      case 18:
        line(view.leavesRight, 145, progress)
        line(view.olivesRight, 109, progress)
        break
      case 19:
        pendants(.285, .46, progress)
        break
      case 20:
        line(view.reachRight, 166, progress)
        line(phone ? "M654 165 L546 182" : "M1405 99 L1294 142", 97, progress)
        break
      case 21: pendants(.44, phone ? .641 : .667, progress); break
      case 22: {
        const meeting = ease(fraction / chord)
        // The two arcs meet as the glass voices resolve. Finish the last
        // pocket of hanging flowers and draw the original gold chain through it.
        pendants(phone ? .627 : .65, .755, meeting)
        line(view.chain, 56, meeting, 3)
        mask.globalAlpha = progress
        mask.fillRect(0, 0, width, height)
        break
      }
    }
    mask.restore()
    // Leave room between the leaves for the final crescent.
    if (stage === 16 || stage === 17 || stage === 20 || stage === 22) {
      mask.save()
      mask.globalCompositeOperation = "destination-out"
      if (stage === 22) mask.globalAlpha = 1 - ease((fraction - chord) / (1 - chord))
      for (const arc of view.crescent) line(arc, 28, 1, 2)
      mask.restore()
    }
    if (stage === 22) {
      for (const arc of view.crescent) line(arc, 24, limit(fraction / chord), 1, "butt")
    }
    mask.save()
    mask.globalCompositeOperation = "source-in"
    mask.drawImage(painting, 0, 0)
    mask.restore()
    context.save()
    context.globalAlpha = ease(fraction * 4)
    context.drawImage(mask.canvas, 0, 0)
    if (!maskBackground && stage === 22 && fraction < 1) {
      const glint = ease((fraction - .42) / (chord - .42)) * ease((1 - fraction) / (1 - chord))
      const light = context.createRadialGradient(moonX, moonY + 19, 0, moonX, moonY + 19, 85)
      light.addColorStop(0, "#ffda8c")
      light.addColorStop(1, "#f7b34800")
      context.globalCompositeOperation = "screen"
      context.globalAlpha = glint * .6
      context.fillStyle = light
      context.fillRect(moonX - 85, moonY - 66, 170, 170)
      context.strokeStyle = "#ffda8c"
      context.lineWidth = 2
      context.shadowBlur = 7
      context.shadowColor = "#ffb741"
      context.stroke(new Path2D(view.chain))
    }
    context.restore()
  }

  return position => {
    const whole = Math.floor(position)
    if (whole === 22) {
      settled.drawImage(painting, 0, 0)
      completed = 22
    }
    if (completed < 0 || completed > whole) {
      settled.drawImage(sky.canvas, 0, 0)
      completed = 0
    }
    while (completed < whole) arrive(settled, ++completed, 1)
    display.drawImage(settled.canvas, 0, 0)
    if (whole !== position) arrive(display, whole + 1, position - whole)
  }
}
