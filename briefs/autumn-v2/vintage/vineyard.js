// The same color can uncover different details in the two compositions.
// In the upright view the basket is out of shot. Follow the vine over the
// lashing, then spill the fruit between the feet of the easel.
const vintageWide = [
  ["M31 731 C20 593 157 523 83 417 Q19 304 147 250 Q212 165 159 99", 116],
  ["M148 158 Q95 41 13 71", 138],
  ["M141 225 Q181 58 344 36", 103],
  ["M0 802 Q214 820 497 798", 77],
  ["M142 346 Q283 254 388 302", 158],
  ["M82 705 Q211 750 364 697", 120],
  ["M46 190 Q0 25 262 34", 109],
  ["M112 649 Q165 631 228 635", 85],
  ["M387 361 Q273 346 142 390", 108],
  ["M327 124 Q391 130 371 238", 94],
  ["M1519 793 Q1328 830 976 795", 98],
  ["M1061 746 Q1180 706 1261 742", 119],
  ["M223 57 Q419 14 668 85 T1020 61", 94],
  ["M317 41 Q523 136 586 0", 145],
  ["M1100 428 Q1300 381 1447 404", 173],
  ["M1099 20 Q1087 110 1102 207", 148],
  ["M158 608 Q244 564 345 657", 145],
  ["M98 505 Q273 472 392 552", 205],
  ["M1398 243 Q1269 127 1112 295", 246],
  ["M1311 775 Q1310 556 1368 454", 218],
  ["M397 777 L476 775 M685 785 L819 771 M1119 786 L1199 782", 103],
  ["M232 162 Q238 218 258 334", 127],
]
const vintagePhone = [
  ["M22 179 Q0 82 90 40", 46],
  ["M96 35 Q56 22 17 10", 40],
  ["M68 43 Q121 0 168 19", 33],
  ["M-6 789 L89 792", 54],
  ["M288 80 L341 83", 33],
  ["M-3 829 L130 835", 48],
  ["M141 12 L179 39", 33],
  ["M7 654 L17 730", 51],
  ["M379 131 Q344 124 302 133", 26],
  ["M310 5 Q329 24 326 50", 49],
  ["M397 794 L305 796", 53],
  ["M224 59 Q271 34 301 62", 27],
  ["M201 13 Q243 0 274 30", 38],
  ["M197 38 Q187 66 191 49", 56],
  ["M390 100 Q370 93 349 103", 32],
  ["M382 5 Q367 36 360 65", 63],
  ["M96 810 Q181 835 391 831", 58],
  ["M314 162 L396 151", 42],
  ["M273 122 Q303 102 352 115 M291 68 Q349 49 390 82", 39],
  ["M375 758 L373 624", 62],
  ["M132 767 Q191 760 247 779", 94],
  ["M263 64 Q274 93 258 137", 56],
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
  const distance = phone ? 77 : 228
  const sway = phone ? 7 : 43
  const x = (phone ? 312 : 1295) - forward * (1 - travel) * distance
  const y = (phone ? 109 : 274) + sway * Math.sin(travel * Math.PI * 2) * (1 - travel)
  const tangent = sway / distance * (Math.cos(travel * Math.PI * 2) * Math.PI * 2 * (1 - travel) - Math.sin(travel * Math.PI * 2))
  const span = (phone ? .56 : .94) * (.58 + .42 * travel)
  const beat = Math.sin(fraction * 26) * Math.max(0, 1 - fraction * 1.43)
  context.save()
  context.globalAlpha = easeVintage(fraction * 8) * (phone ? 1 : 1 - easeVintage((fraction - .84) / .16))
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

// The mask compiler supplies solid colors in place of the art. Red is the
// vineyard, green the view behind the foreground silhouettes.
function vineyard(canvas, format, art, undercoat, compiling = false) {
  const phone = format === "phone"
  const width = canvas.width = phone ? 390 : 1488
  const height = canvas.height = phone ? 844 : 837
  const display = canvas.getContext("2d", { willReadFrequently: true })
  function surface() {
    const layer = document.createElement("canvas")
    layer.width = width
    layer.height = height
    return layer.getContext("2d", { willReadFrequently: true })
  }
  const settled = surface()
  const wash = surface()
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path")
  const marks = phone ? vintagePhone : vintageWide
  const bird = new Path2D()
  bird.ellipse(1295, 274, 19, 19, 0, 0, Math.PI * 2)
  const grapes = new Path2D(phone
    ? "M251 60 Q289 53 290 87 L270 137 L254 142 L242 101 Z"
    : "M192 175 Q251 141 308 197 L279 311 L253 348 L229 331 Z")
  const jug = new Path2D(phone
    ? "M352 617 H390 V771 H350 L335 711 Z"
    : "M1200 677 Q1184 620 1236 581 C1281 478 1263 476 1223 467 L1225 453 Q1255 439 1285 464 L1331 462 L1334 401 L1366 390 L1397 423 C1446 428 1456 567 1396 603 L1427 696 L1396 794 L1220 794 Z")
  const fruit = new Path2D(phone
    ? "M124 719 H252 V807 H124 Z"
    : "M370 742 H483 V808 H370 Z M687 733 H799 V807 H687 Z M1116 741 H1204 V800 H1116 Z")

  function stroke(mark, thickness, amount, blur = 6) {
    path.setAttribute("d", mark)
    const length = path.getTotalLength()
    wash.save()
    wash.lineCap = "round"
    wash.lineWidth = thickness
    wash.filter = "blur(" + blur + "px)"
    if (amount < 1) wash.setLineDash([amount * length, length + 1])
    wash.stroke(new Path2D(mark))
    wash.restore()
  }

  function beneath(shape, sample, target) {
    wash.save()
    wash.globalCompositeOperation = "source-atop"
    wash.clip(shape)
    if (compiling) wash.drawImage(undercoat, ...target)
    else wash.drawImage(art, ...sample, ...target)
    wash.restore()
  }

  function arrive(context, step, fraction) {
    const progress = easeVintage(fraction)
    wash.clearRect(0, 0, width, height)
    wash.save()
    if (step === 0) {
      // Trace the tied branches, the shelf and the square stance. The front
      // edge of the stone runs beneath both feet even before the first color.
      wash.fill(new Path2D(phone
        ? "M103 182 Q116 127 155 108 L101 65 L132 42 L187 81 L238 49 L256 74 L219 105 Q249 129 270 182 Z M26 619 H363 V648 H310 L355 775 H292 L269 648 H121 L94 775 H39 L74 648 H26 Z"
        : "M632 127 L675 96 L611 58 L623 35 L711 76 L781 34 L799 59 L753 96 L785 127 Z M535 658 H955 V682 H915 L957 783 H887 L858 682 H639 L607 783 H549 L593 682 H535 Z"))
      stroke(phone ? "M58 766 H332" : "M534 784 H993", phone ? 73 : 105, 1, 13)
    } else if (step < 23) {
      const [mark, thickness] = marks[step - 1]
      stroke(mark, thickness, progress, phone ? 2 : 7)
      if (!phone && step === 18) stroke("M1109 477 L1246 712", 221, progress, 19)
      if (!phone && step === 19) stroke("M1188 104 Q1360 11 1510 87", 203, progress, 12)
      if (!phone && step === 20) stroke("M1450 718 L1414 481", 159, progress)
      if (step === 20) stroke(phone ? "M365 739 L374 658" : "M1235 689 L1355 706", phone ? 65 : 174, progress)
      if (step === 22) stroke(phone ? "M268 66 L265 115" : "M266 174 L236 295", phone ? 58 : 104, progress)
    } else {
      wash.globalAlpha = progress
      wash.fillRect(0, 0, width, height)
    }
    wash.globalCompositeOperation = "destination-out"
    wash.filter = phone ? "blur(2px)" : "blur(4px)"
    if (phone && step < 20) wash.fill(jug)
    if (phone && step < 22) wash.fill(grapes)
    wash.restore()
    wash.save()
    wash.globalCompositeOperation = "source-in"
    wash.drawImage(art, 0, 0, width, height)
    wash.restore()
    if (step < 21) {
      if (phone) beneath(fruit, [100, 719, 34, 88], [124, 719, 128, 88])
      else {
        for (const x of [370, 687, 1116]) beneath(fruit, [486, 733, 55, 75], [x, 733, 113, 75])
      }
    }
    if (!phone && step < 20) beneath(jug, [1082, 382, 114, 324], [1171, 377, 305, 433])
    if (!phone && step < 22) beneath(grapes, [311, 275, 84, 70], [180, 122, 147, 234])
    if (!phone && (step < 23 || fraction < 1)) {
      wash.save()
      wash.globalAlpha = step === 23 ? 1 - easeVintage((fraction - .84) / .16) : 1
      beneath(bird, [1320, 253, 41, 43],
        [1274, 253, 41, 43])
      wash.restore()
    }
    context.save()
    context.globalAlpha = easeVintage(fraction * 4)
    context.drawImage(wash.canvas, 0, 0)
    context.restore()
    if (!compiling && step === 23 && (phone || fraction < 1)) glide(context, phone, fraction)
  }

  let completed = -1
  return position => {
    const whole = Math.floor(position)
    if (completed < 0 || completed > whole) {
      if (compiling) settled.fillRect(0, 0, width, height)
      else settled.drawImage(undercoat, ...(phone ? [115, 657, 154, 61] : [640, 694, 201, 49]), 0, 0, width, height)
      arrive(settled, 0, 1)
      completed = 0
    }
    while (completed < whole) arrive(settled, ++completed, 1)
    display.drawImage(settled.canvas, 0, 0)
    if (position > whole) arrive(display, whole + 1, position - whole)
  }
}
