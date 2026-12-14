// The marks are measured on the two original paintings. Each pair follows
// the same subject in a different part of the composition.
const vineMarks = [
  null,
  ["M30 816 C39 630 172 594 76 471 Q26 373 161 303 L182 176", 132,
    "M8 529 C97 402 4 315 59 210 Q111 91 250 57", 114],
  ["M159 173 Q78 80 25 86", 150, "M265 46 Q136 0 46 21", 138],
  ["M160 234 Q177 98 363 32", 92, "M159 95 Q294 29 441 86", 103],
  ["M-10 914 Q230 909 642 896", 92, "M-10 1807 Q136 1798 407 1802", 104],
  ["M171 336 Q352 308 438 329", 159, "M497 233 Q596 220 686 237", 96],
  ["M52 796 Q225 850 426 792", 145, "M76 1623 Q195 1660 417 1643", 125],
  ["M-6 304 Q0 37 318 68", 146, "M412 97 Q488 164 368 312", 137],
  ["M112 725 Q175 691 224 716", 92, "M96 1517 Q209 1431 263 1476", 157],
  ["M441 417 Q339 409 155 407", 109, "M467 299 Q628 274 734 291", 87],
  ["M369 138 Q431 197 414 258", 106, "M785 -15 Q722 34 714 112", 114],
  ["M1717 905 Q1450 918 1094 895", 97, "M888 1750 Q602 1748 421 1785", 155],
  ["M134 789 Q79 836 53 897", 150, "M180 1558 Q154 1644 132 1774", 209],
  ["M308 61 Q488 -27 792 20 T1146 28", 77, "M65 269 Q80 137 149 177 Q237 231 167 378", 114],
  ["M359 52 Q507 29 610 79", 163, "M389 17 Q474 36 593 83", 151],
  ["M1180 434 Q1389 475 1615 429", 162, "M696 345 Q545 319 377 355", 146],
  ["M1258 46 Q1251 120 1231 225", 141, "M632 59 Q745 67 851 112", 127],
  ["M178 675 Q331 651 419 749", 154, "M220 1473 Q380 1448 535 1546", 174],
  ["M168 519 Q311 544 433 596", 189, "M883 322 Q725 311 590 393", 160],
  ["M1552 301 Q1491 169 1259 307", 236, "M868 204 Q706 174 499 185", 152],
  ["M1489 815 Q1442 716 1482 544", 233, "M692 1614 Q725 1523 673 1334", 267],
  ["M359 847 L567 855 M1102 845 L1366 826", 151, "M451 1516 Q575 1532 526 1657 T651 1670", 145],
  ["M255 179 Q303 252 278 346", 125, "M273 134 Q337 192 286 310", 212],
]

const limitVintage = value => Math.max(0, Math.min(1, value))
function easeVintage(value) {
  const part = limitVintage(value)
  return part * part * (3 - 2 * part)
}

// Banking swallow with two independent wing outlines and a forked tail.
// The body follows the tangent of the flight and settles into the painted bird.
function glide(context, phone, fraction) {
  const travel = 1 - (1 - fraction) ** 1.65
  const forward = phone ? -1 : 1
  const distance = phone ? 250 : 272
  const sway = phone ? 24 : 47
  const x = (phone ? 618 : 1453) - forward * (1 - travel) * distance
  const y = (phone ? 198 : 305) + sway * Math.sin(travel * Math.PI * 2) * (1 - travel)
  const tangent = sway / distance * (Math.cos(travel * Math.PI * 2) * Math.PI * 2 * (1 - travel) - Math.sin(travel * Math.PI * 2))
  const span = (phone ? 1.26 : 1) * (.58 + .42 * travel)
  const beat = Math.sin(fraction * 26) * Math.max(0, 1 - fraction * 1.43)
  context.save()
  context.globalAlpha = easeVintage(fraction * 8) * (1 - easeVintage((fraction - .84) / .16))
  context.translate(x, y)
  context.scale(span * forward, span)
  context.rotate(Math.atan(tangent))
  context.fillStyle = "#30252a"
  for (const sign of [-1, 1]) {
    const lift = sign * (17 - 10 * beat)
    context.beginPath()
    context.moveTo(6, 0)
    context.quadraticCurveTo(8, lift * .59, -9, lift)
    context.quadraticCurveTo(0, lift * .42, -4, 0)
    context.fill()
  }
  context.fill(new Path2D("M16 -1 Q10 -5 5 -3 L-6 -2 L-20 -6 L-9 0 L-19 6 L-4 2 Q7 5 13 0 Z"))
  context.restore()
}

function vineyard(canvas, format, groundArt, painted) {
  const phone = format === "phone"
  const width = canvas.width = groundArt.naturalWidth
  const height = canvas.height = groundArt.naturalHeight
  const display = canvas.getContext("2d")
  function surface() {
    const layer = document.createElement("canvas")
    layer.width = width
    layer.height = height
    return layer.getContext("2d", { willReadFrequently: true })
  }
  // Keep the coordinates of the original motion study for both editions.
  let art = groundArt
  if (painted) {
    const plate = surface()
    plate.drawImage(painted, 0, 0, width, height)
    art = plate.canvas
  }
  const wall = surface()
  const settled = surface()
  const mask = surface()
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path")
  const wallSample = phone ? [230, 521, 505, 632] : [660, 152, 404, 627]
  wall.drawImage(groundArt, ...wallSample, 0, 0, width, height)
  const loose = new Path2D(phone
    ? "M476 1471 Q569 1464 599 1558 L562 1622 Q681 1648 649 1718 L457 1722 L513 1599 Z"
    : "M391 825 Q457 779 555 848 L541 877 H366 Z")
  if (painted) {
    loose.moveTo(phone ? 389 : 669, phone ? 1710 : 910)
    if (phone) loose.ellipse(327, 1710, 62, 40, .1, 0, Math.PI * 2)
    else loose.ellipse(625, 910, 44, 26, 0, 0, Math.PI * 2)
  }
  // The box stands on the near stone from the outset. The two later
  // strokes extend the sill towards the basket and the copper jug.
  const ledge = surface()
  const edge = phone ? 1705 : 854
  const spread = phone ? 395 : 355
  const fade = ledge.createLinearGradient(width / 2 - spread, 0, width / 2 + spread, 0)
  for (const [stop, color] of [[0,"transparent"], [.22,"black"], [.78,"black"], [1,"transparent"]]) {
    fade.addColorStop(stop, color)
  }
  ledge.fillStyle = fade
  ledge.fillRect(0, edge, width, height - edge)
  ledge.globalCompositeOperation = "source-in"
  ledge.drawImage(art, 0, 0)
  if (painted) {
    ledge.globalCompositeOperation = "destination-out"
    ledge.filter = "blur(9px)"
    ledge.fill(loose)
    ledge.fillRect(0, edge - 40, phone ? 280 : 610, height - edge + 80)
  }
  wall.drawImage(ledge.canvas, 0, 0)
  if (painted) {
    // Set the box, its cast shadow and the two lid supports in the opening.
    // The small grapes at the foot of the box arrive later with the fruit.
    wall.save()
    wall.scale(width / painted.width, height / painted.height)
    // Continue the dark front of the box and the stone under the loose fruit.
    if (phone) wall.drawImage(painted, 177, 754, 33, 56, 117, 754, 62, 56)
    else wall.drawImage(painted, 606, 778, 74, 59, 530, 778, 76, 59)
    wall.clip(new Path2D(phone
      ? "M61 179 Q60 141 75 144 Q89 142 87 179 Z M293 179 L291 146 Q313 133 318 179 Z M71 618 H286 L295 685 L322 677 L311 694 L346 687 L346 695 L311 707 L329 725 V776 L175 790 L163 767 L119 765 L115 730 L79 686 Z"
      : "M572 127 L576 91 Q584 75 605 86 V127 Z M838 125 L839 83 Q864 76 867 97 L872 125 Z M551 657 H932 V704 L1019 687 L1019 699 L981 711 L1046 704 V713 L948 735 L956 755 L958 820 L590 825 L570 790 L548 786 L533 732 L550 705 Z"))
    wall.drawImage(painted, 0, 0)
    wall.restore()
  }
  // The smaller basket in the new upright composition leaves room for
  // a bunch of gold grapes over the rim and a leaf below the paint box.
  const harvest = new Path2D("M67 1545 Q161 1524 180 1644 L165 1687 L119 1651 Z")
  const leaf = new Path2D("M79 1640 L197 1619 L291 1670 L268 1764 L183 1820 L88 1767 Z")
  const bird = phone ? [619, 198, 29, 23] : [1453, 306, 21, 21]
  const jug = new Path2D(phone
    ? "M560 1547 Q562 1471 623 1424 Q644 1320 566 1270 L612 1263 L651 1301 L627 1250 L664 1198 L691 1171 L746 1226 C848 1186 864 1316 802 1412 Q886 1557 794 1632 L804 1677 L602 1686 Z"
    : "M1360 745 Q1351 690 1404 659 Q1459 539 1384 518 L1416 497 L1508 524 L1526 452 C1689 471 1558 638 1598 733 L1581 816 L1550 843 L1563 870 L1393 872 L1395 840 Z")
  const bunch = new Path2D(phone
    ? "M195 120 L287 78 L380 95 L416 161 L385 214 L348 234 L306 360 L264 365 L230 294 L178 185 Z"
    : "M220 204 Q300 183 354 227 L328 374 Q270 389 237 386 L211 257 Z")
  // Paint through the spaces behind the grapes and pitcher. The horizon
  // must still read as a continuous plane before the foreground arrives.
  function ground(shape, sample, target, blur) {
    const layer = surface()
    layer.filter = "blur(" + blur + "px)"
    layer.fill(shape)
    layer.filter = "none"
    layer.globalCompositeOperation = "source-in"
    layer.drawImage(art, ...sample, ...target)
    return layer.canvas
  }
  const basketBehindGrapes = phone && painted
    ? ground(harvest, [0, 1658, 92, 63], [47, 1508, 162, 193], 8)
    : null
  const skyBehindGrapes = phone ? null : ground(bunch, [346, 290, 98, 102], [187, 164, 196, 241], 10)
  const hillBehindJug = phone ? null : ground(jug, [1189, 430, 161, 397], [1301, 396, 344, 500], 9)
  const emptySky = surface()
  emptySky.filter = "blur(4px)"
  emptySky.beginPath()
  emptySky.ellipse(...bird, 0, 0, Math.PI * 2)
  emptySky.fill()
  emptySky.filter = "none"
  emptySky.globalCompositeOperation = "source-in"
  emptySky.drawImage(art, phone ? -53 : -48, 0)
  let completed = -1

  function stroke(mark, thickness, amount, blur = 6) {
    if (amount <= 0) return
    mask.save()
    path.setAttribute("d", mark)
    const length = path.getTotalLength()
    mask.filter = "blur(" + blur + "px)"
    mask.lineCap = "round"
    mask.lineWidth = thickness
    if (amount < 1) mask.setLineDash([amount * length, length + 1])
    mask.stroke(new Path2D(mark))
    mask.restore()
  }

  function arrive(context, step, fraction) {
    const progress = easeVintage(fraction)
    mask.clearRect(0, 0, width, height)
    mask.save()
    if (step < 23) {
      const [wideMark, wideWidth, phoneMark, phoneWidth] = vineMarks[step]
      const mark = phone ? phoneMark : wideMark
      const thickness = phone ? phoneWidth : wideWidth
      if (step === 20 || step === 22) {
        // Trace the foot and handle together, or descend from the stem.
        mask.filter = "blur(6px)"
        const [left, edge, breadth, extent] = step === 20
          ? (phone ? [517, 1696, 353, -561] : [1318, 906, 351, -479])
          : (phone ? [148, 58, 280, 345] : [164, 115, 224, 301])
        mask.fillRect(left, edge, breadth, extent * progress)
      } else {
        const landscape = [5, 9, 15, 18, 19].includes(step)
        stroke(mark, thickness, progress, landscape ? 24 : 6)
      }
      switch (step) {
        case 1:
          stroke(phone ? "M8 257 Q52 162 178 112" : "M26 558 Q-25 375 188 269", 85, progress)
          break
        case 3:
          if (phone) stroke("M58 213 L168 151", 93, progress)
          break
        case 4:
          stroke(phone ? "M-12 1765 L329 1759" : "M4 894 L533 894", 48, progress)
          break
        case 5:
          if (!phone) stroke("M217 302 L406 284", 152, progress, 15)
          break
        case 6:
          stroke(phone ? "M80 1578 L403 1577" : "M57 734 Q147 835 443 745", 64, progress)
          break
        case 7:
          if (!phone) stroke("M35 164 L40 320", 136, progress, 11)
          break
        case 8:
          stroke(phone ? "M50 1530 L201 1432" : "M101 756 L194 715", 94, progress)
          break
        case 10:
          if (!phone) stroke("M377 120 L451 252", 166, progress, 9)
          break
        case 12:
          if (phone) stroke(painted ? "M240 1680 L140 1740" : "M191 1650 L-4 1668", 146, progress)
          else stroke("M1239 817 L1359 801", 100, progress)
          break
        case 13:
          if (phone) stroke("M111 1488 Q152 1356 270 1351", 153, progress)
          else stroke("M1428 18 Q1584 3 1680 174", 138, progress)
          break
        case 14:
          if (!phone) stroke("M1053 29 L1204 26", 124, progress)
          break
        case 16:
          if (!phone) stroke("M1260 48 L1383 188", 158, progress)
          break
        case 17:
          if (phone) stroke(painted ? "M101 1550 L151 1666" : "M367 1494 L431 1655", 106, progress)
          else stroke("M140 692 L342 712", 103, progress)
          break
        case 18:
          if (!phone) stroke("M1204 520 L1334 741", 211, progress, 15)
          break
        case 19:
          if (!phone) stroke("M1651 73 L1386 174", 160, progress, 12)
          break
        case 20:
          if (!phone) stroke("M1605 439 L1530 747", 232, progress, 12)
          break
        case 21:
          if (painted) stroke(phone ? "M352 1715 L282 1700" : "M642 910 L604 909", 94, progress)
          if (phone) stroke("M580 1686 L483 1707", 108, progress)
          else stroke("M1559 815 L1677 699", 191, progress)
          break
      }
      // Reserve the two largest foreground silhouettes for the last quarter.
      mask.globalCompositeOperation = "destination-out"
      mask.filter = "blur(3px)"
      if (phone && painted && step < 12) mask.fill(leaf)
      if (phone && painted && step < 17) mask.fill(harvest)
      if (phone && step < 20) mask.fill(jug)
      if (phone && step < 22) mask.fill(bunch)
      if (step < 21) {
        mask.filter = "blur(7px)"
        mask.fill(loose)
      }
      if (!phone && step < 5) mask.fill(bunch)
    } else {
      // Clear the last haze along the swallow's path.
      mask.globalAlpha = progress
      mask.fillRect(0, 0, width, height)
    }
    mask.restore()
    mask.save()
    mask.globalCompositeOperation = "source-in"
    mask.drawImage(art, 0, 0)
    mask.restore()
    mask.save()
    mask.globalCompositeOperation = "source-atop"
    if (step >= 5 && step < 22 && skyBehindGrapes) mask.drawImage(skyBehindGrapes, 0, 0)
    if (step >= 11 && step < 20 && hillBehindJug) mask.drawImage(hillBehindJug, 0, 0)
    mask.globalAlpha = step === 23 ? 1 - easeVintage((fraction - .84) / .16) : 1
    if (step >= 5) mask.drawImage(emptySky.canvas, 0, 0)
    mask.restore()
    context.save()
    context.globalAlpha = easeVintage(fraction * 4)
    if (basketBehindGrapes && step === 6) {
      context.save()
      context.globalAlpha = progress
      context.drawImage(basketBehindGrapes, 0, 0)
      context.restore()
    }
    context.drawImage(mask.canvas, 0, 0)
    context.restore()
    if (step === 23 && fraction < 1) glide(context, phone, fraction)
  }
  return position => {
    const whole = Math.floor(position)
    if (whole === 23) {
      settled.drawImage(art, 0, 0)
      completed = 23
    }
    if (completed < 0 || completed > whole) {
      settled.drawImage(wall.canvas, 0, 0)
      completed = 0
    }
    while (completed < whole) arrive(settled, ++completed, 1)
    display.drawImage(settled.canvas, 0, 0)
    if (position > whole) arrive(display, whole + 1, position - whole)
  }
}
