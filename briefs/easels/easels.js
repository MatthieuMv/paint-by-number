// Layout origins are the middle of the canvas's top edge. In every drawing
// its width is 400 units. The leg lengths follow the surfaces in each study.
const easels = {
  studio: { aspect: 3760 / 4460, width: 30.78, draw: tableEasel },
  tripod: { aspect: 920 / 1387, width: 24.15, draw: studioTripod },
  suspended: { aspect: 920 / 923, width: 36.3, draw: hangingCradle },
  box: { aspect: 920 / 1125, width: 29.79, draw: fieldBox },
}

function placeEasel(scene, design) {
  const { aspect, width, draw } = easels[design]
  const phone = scene.classList.contains("phone")
  const span = 400 / (phone ? .94 : width / 100)
  const rise = span * (phone ? 844 / 390 : 9 / 16)
  const panel = 400 / aspect
  const headroom = rise * (phone ? .4727 : .468056) - panel / 2
  const canvas = document.createElement("canvas")
  canvas.className = "easel"
  canvas.setAttribute("aria-hidden", "true")
  canvas.width = phone ? 900 : 2048
  canvas.height = Math.round(canvas.width * rise / span)
  scene.insertBefore(canvas, scene.querySelector("img"))
  const context = canvas.getContext("2d")
  context.scale(canvas.width / span, canvas.height / rise)
  context.translate(span / 2, headroom)
  context.lineJoin = "round"
  draw(workshop(context), panel, phone, headroom)
}

function tableEasel(tools, bottom, phone) {
  const { wood, walnut, gold, iron, beam, rod, pin, oval, shade, ledge, brush } = tools
  const foot = bottom + (phone ? 76 : 14)
  const halfBase = phone ? 85 : 149
  const mast = phone ? -95 : -75
  // The back prop lands farther up the tabletop than the two runners.
  shade(18, foot - 4, halfBase * 1.49, phone ? 16 : 7)
  beam(0, 98, 36, foot - 12, 21, walnut, .54)
  beam(-halfBase, foot - 15, halfBase, foot - 15, 13, walnut, .28)
  for (const sign of [-1, 1]) {
    const x = sign * halfBase
    shade(x + 6, foot, 32, 5)
    beam(sign * 46, 61, x, foot - 5, 15, wood, sign > 0 ? .27 : 0)
    beam(x * .72, foot - 19, x, foot - 5, 16, walnut)
    beam(x - 15, foot - 4, x + 15, foot - 4, 9, wood)
    pin(x, foot - 6, 2, iron)
  }
  beam(-73, 72, 73, 72, 19, walnut)
  beam(0, mast, 0, bottom - 2, 30, wood)
  beam(0, mast + 11, 0, 92, 7, walnut, .7)
  for (const y of [72, bottom - 4]) pin(0, y, 4, iron)
  shade(4, -6, 57, 14)
  beam(-43, -7, 43, -7, 19, walnut)
  beam(-48, -1, 48, -1, 7, wood)
  pin(0, -11, 6, gold)
  rod(-10, -15, 10, -8, 3)
  for (const sign of [-1, 1]) {
    oval(sign * 9, -11.5 + sign * 3.3, 3, 2.5, "#a67132", "#4b2514")
    pin(sign * 39, -5, 1.6, iron)
  }
  if (phone) {
    beam(-87, foot - 20, 87, foot - 20, 12, walnut)
    for (const sign of [-1, 1]) pin(sign * 81, foot - 20, 2.2, gold)
  }
  ledge(bottom, phone ? 144 : 176, phone ? 14 : 9, wood, ["#214570","#cdad61","#e0d6b7","#59401c"])
  brush(-125, bottom + 5, 14, bottom + 3, phone ? 4 : 3.2, "#31578b")
}

function studioTripod(tools, bottom, phone) {
  const { walnut, wood, gold, iron, beam, rod, pin, oval, shade, ledge, brush } = tools
  const floor = bottom + 94
  const spread = phone ? 177 : 228
  const apex = phone ? -84 : -111
  shade(12, floor - 8, spread * 1.18, 30)
  shade(-26, floor - 27, 61, 8)
  beam(0, apex + 24, -26, floor - 29, 27, walnut, .55)
  for (const sign of [-1, 1]) {
    const x = spread * sign
    shade(x + 4, floor + 1, 52, 8)
    beam(sign * 10, apex + 18, x, floor, 26, walnut, sign > 0 ? .25 : 0)
    beam(x - 14, floor - 3, x + 14, floor - 3, 7, iron)
    for (let distance = 25; distance < 68; distance += 14) {
      const along = (floor - distance - apex - 18) / (floor - apex - 18)
      oval(sign * (10 + (spread - 10) * along), floor - distance, 2.6, 3, "#180d08", "#a26737")
    }
  }
  // A fixed stretcher takes the winch, and two pegs lock the shelf in place.
  const brace = bottom + 47
  const half = spread - 9
  beam(-half, brace, half, brace, 23, walnut)
  beam(0, apex + 8, 0, brace, 17, wood)
  for (const sign of [-1, 1]) {
    for (const y of [brace, bottom + 12]) pin(sign * (spread - (y === brace ? 22 : 34)), y, 4.5, gold, true)
  }
  beam(-30, apex + 13, 30, apex + 13, 21, wood)
  pin(0, apex + 12, 6, iron)
  rod(-24, apex - 1, 24, apex - 1, 6, iron)
  beam(-43, -3, 43, -3, 12, walnut)
  for (const sign of [-1, 1]) pin(sign * 28, -5, 3)
  ledge(bottom, phone ? 193 : 228, 17, wood, ["#643327","#d8b27c","#171f1b","#839069"])
  brush(11, bottom + 5, 158, bottom + 3, 4.6, "#994630")
  const hub = bottom + 50
  shade(6, hub + 8, 46, 40)
  oval(0, hub, 30, 30, "#20140d", "#120803", 4)
  for (let tooth = 0; tooth < 24; tooth++) {
    const angle = tooth * Math.PI / 12
    const x = Math.cos(angle), y = Math.sin(angle)
    rod(x * 29, hub + y * 29, x * 35, hub + y * 35, 5, walnut)
    if (tooth % 4 === 0) rod(0, hub, x * 27, hub + y * 27, 6, gold)
  }
  oval(0, hub, 27, 27, null, "#8f5329", 7)
  oval(0, hub, 30, 30, null, "#dbab61", 1.4)
  pin(0, hub, 9)
  rod(0, hub, 35, hub + 16, 5, iron)
  pin(0, hub, 4)
  pin(35, hub + 16, 7, wood)
}

function hangingCradle(tools, bottom, phone, headroom) {
  const { iron, gold, green, along, rod, pin, oval, line, beam, shade } = tools
  const half = 147
  function chain(x, y, endX, endY) {
    along(x, y, endX, endY, length => {
      const links = Math.max(4, Math.round(length / 7))
      const pitch = length / links
      for (let link = 0; link < links; link++) {
        const center = pitch * (link + .5)
        const height = link % 2 ? 1 : 3
        oval(center, 0, pitch * .68, height, null, "#371b06", 3.5)
        oval(center, 0, pitch * .68, height, null, "#c79947", 1.9)
        line([[center - 2, -height],[center + 1.5, -height]], "#ffdf89", 1.3)
      }
    })
  }
  for (const sign of [-1, 1]) {
    const x = sign * half
    const anchorX = sign * (phone ? 125 : 216)
    const anchorY = -headroom + (phone ? 70 : 29)
    oval(anchorX, anchorY, 8, 11, null, "#4e2d0b", 6)
    oval(anchorX, anchorY - 1, 8, 11, null, "#e5ba65", 2)
    chain(anchorX, anchorY + 9, x, -27)
    rod(x, -19, x, bottom + 8, 12, gold)
    rod(x, 21, -x, bottom - 15, 4, iron)
    rod(x, 21, -x, bottom - 15, 1.5, gold)
    oval(x, -22, 6, 7, null, "#c69543", 3)
    beam(x - 21, -4, x + 21, -4, 14, gold)
    pin(x, -9, 10, gold)
    pin(x, -9, 6, green)
    pin(x - 1, -10, 2.3, gold)
  }
  pin(0, bottom / 2 + 3, 7, gold)
  beam(-182, bottom + 5, 182, bottom + 5, 15, green)
  rod(-180, bottom + 1, 180, bottom + 1, 4)
  rod(-176, bottom + 11, 176, bottom + 11, 3)
  for (const sign of [-1, 1]) {
    const x = sign * half
    shade(x, bottom + 15, 19, 10)
    for (const offset of [-21, -14, 14, 21]) pin(x + offset, bottom + 6, 2.3)
    pin(x, bottom + 6, 8)
    chain(x, bottom + 12, x, bottom + 28)
    oval(x, bottom + 35, 5, 10, "#174941", "#d9ad47", 2)
    pin(x, bottom + 44, 3)
  }
}

function fieldBox(tools, bottom, phone) {
  const { wood, walnut, iron, copper, beam, polygon, rod, oval, pin, shade, ledge, brush, gradient } = tools
  const base = bottom + (phone ? 182 : 104)
  const half = phone ? 102 : 158
  const rim = base - 54
  shade(9, base + 2, half * 1.36, 16)
  const top = phone ? -44 : -52
  // The lid slides up the rails. Leave the space below it open to the fruit.
  for (let plank = -2; plank <= 2; plank++) {
    beam(plank * 39, 15, plank * 39, bottom + 7, 39, walnut, .22)
  }
  for (const sign of [-1, 1]) {
    const x = sign * 69
    beam(x, top, x, rim - 8, 19, wood)
    beam(x, bottom - 106, sign * (half - 12), rim, 10, walnut)
    pin(x, bottom - 106, 4, copper)
    beam(x - 19, -6, x + 19, -6, 15, walnut)
    pin(x, -9, 5, copper, true)
    for (const y of [top + 9,top + 20,bottom + 31]) pin(x, y, 2, iron)
  }
  ledge(bottom, phone ? 128 : 173, 15, wood, ["#482514","#c8a667","#6c3a21","#714637"])
  beam(-half + 12, rim - 23, half - 12, rim - 23, 16, wood)
  polygon([[-half + 10,rim - 22],[half - 10,rim - 22],[half,rim],[-half,rim]], "#23150b", "#935526", 3)
  // Brushes and a copper dipper sit in the open well.
  for (const [index, color] of ["#b78338","#873e17","#605132","#ffdc87"].entries()) {
    const x = half * .46 + index * 6
    brush(x, rim + 8, x + (index - .65) * 13, rim - (phone ? 60 : 38) - index % 2 * 11, 4 + index % 2, color)
  }
  const cup = half * .57
  const metal = gradient(cup - 20, rim, cup + 19, rim, [[0,copper[0]],[.29,copper[2]],[.4,copper[3]],[.56,copper[1]],[1,copper[0]]])
  polygon([[cup - 18,rim - 24],[cup + 18,rim - 24],[cup + 15,rim + 4],[cup - 15,rim + 4]], metal)
  oval(cup,rim - 24,18,3.8,null,"#d39358",2)
  for (const [index, color] of ["#7b2c14","#c48233","#a39257","#bfa57a"].entries()) {
    const x = -half + 27 + index * 22
    oval(x, rim - 10, 10, 5, color, "#40291a", 1)
    oval(x - 3, rim - 12, 4, 1, "#ffffff50")
  }
  for (let plank = 0; plank < 2; plank++) {
    const size = (base - rim) / 2
    beam(-half, rim + size * (plank + .5), half, rim + size * (plank + .5), size + 1, wood)
  }
  for (const sign of [-1,1]) {
    const x = sign * (half - 11)
    rod(x, rim - 4, x, base, 14, copper)
    for (const y of [rim + 5,base - 7]) pin(x,y,2.7,copper)
    pin(sign * 26,rim + 22,5,copper)
  }
  oval(0,rim + 22,25,11,null,"#2b1306",5)
  oval(0,rim + 21,25,11,null,"#b47842",2)
  beam(-half - 4, rim, half + 4, rim, 7, walnut)
}
