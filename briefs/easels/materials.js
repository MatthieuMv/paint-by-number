// Distances are along and across each timber so the grain follows the cut.
// A repeatable seed keeps the knots in place between the two panel views.
function workshop(context) {
  let seed = 1856
  function random() {
    seed = seed * 16807 % 2147483647
    return seed / 2147483647
  }
  const wood = ["#231309", "#733f1d", "#b57f48", "#e3b974"]
  const walnut = ["#180f08", "#4b2514", "#945933", "#d5985b"]
  const iron = ["#100e0b", "#36302a", "#83735b", "#cdbda1"]
  const gold = ["#2f1608", "#955414", "#eab854", "#fff3b1"]
  const copper = ["#2d1005", "#813815", "#df8444", "#ffdaa0"]
  const green = ["#021010", "#0a2922", "#2c7462", "#9dba8c"]

  function gradient(x, y, endX, endY, stops) {
    const color = context.createLinearGradient(x, y, endX, endY)
    for (const [at, shade] of stops) color.addColorStop(at, shade)
    return color
  }
  function polygon(points, color, outline, weight = .7) {
    context.beginPath()
    for (const [x, y] of points) context.lineTo(x, y)
    context.closePath()
    context.fillStyle = color
    context.fill()
    if (outline) {
      context.strokeStyle = outline
      context.lineWidth = weight
      context.stroke()
    }
  }
  function line(points, color, weight) {
    context.beginPath()
    for (const [x, y] of points) context.lineTo(x, y)
    context.lineWidth = weight
    context.strokeStyle = color
    context.stroke()
  }
  function oval(x, y, width, height, paint, outline, weight = .7) {
    context.beginPath()
    context.ellipse(x, y, width, height, 0, 0, Math.PI * 2)
    if (paint) {
      context.fillStyle = paint
      context.fill()
    }
    if (outline) {
      context.lineWidth = weight
      context.strokeStyle = outline
      context.stroke()
    }
  }
  function shade(x, y, width, height, density = .8) {
    context.save()
    context.translate(x, y)
    context.scale(width, height)
    const shade = context.createRadialGradient(0, 0, 0, 0, 0, 1)
    shade.addColorStop(0, "#0b0402")
    shade.addColorStop(.54, "#0b040287")
    shade.addColorStop(1, "#0b040200")
    context.globalAlpha *= density
    context.fillStyle = shade
    context.fillRect(-1, -1, 2, 2)
    context.restore()
  }
  function pin(x, y, radius, metal = gold, slotted = false) {
    oval(x + .35, y + .8, radius * 1.18, radius * 1.16, "#120904b8")
    const metalLight = context.createRadialGradient(x - radius * .34, y - radius * .4, 0, x, y, radius)
    for (const [stop, value] of [[0, 3], [.25, 2], [.62, 1], [.9, 0], [1, 2]]) metalLight.addColorStop(stop, metal[value])
    oval(x, y, radius, radius, metalLight, metal[0])
    if (slotted) line([[x - radius * .52,y + radius * .5],[x + radius * .5,y - radius * .52]], metal[0], radius * .28)
  }
  function along(x, y, endX, endY, draw) {
    context.save()
    context.translate(x, y)
    context.rotate(Math.atan2(endY - y, endX - x))
    draw(Math.hypot(endX - x, endY - y))
    context.restore()
  }
  function rod(x, y, endX, endY, width, material = gold) {
    along(x, y, endX, endY, length => {
      const radius = width / 2
      context.fillStyle = gradient(0, -radius, 0, radius, [[0,material[0]],[.17,material[2]],[.28,material[3]],[.5,material[1]],[.82,material[0]],[1,material[2]]])
      context.fillRect(0, -radius, length, width)
    })
  }
  function beam(x, y, endX, endY, width, material = wood, shadow = 0) {
    // Orient the highlighted bevel toward the upper left of the studio.
    if (endY - y > endX - x) return beam(endX, endY, x, y, width, material, shadow)
    along(x, y, endX, endY, length => {
      const [edge, dark, middle, light] = material
      context.translate(0, -width / 2)
      const cross = gradient(0, 0, 0, width, [
        [0,edge], [.06,light], [.14,middle], [.2,dark], [.26,middle], [.65,dark], [.79,dark], [.83,edge], [.96,edge], [1,middle],
      ])
      context.fillStyle = cross
      context.fillRect(0, 0, length, width)
      context.beginPath()
      context.rect(0, 0, length, width)
      context.clip()
      for (let mark = 0; mark < width * length * .045; mark++) {
        const start = random() * length - 26
        const reach = 6 + random() * 75
        const depth = random() * width
        context.strokeStyle = random() < .5 ? "#2e0e0380" : "#ffd58e46"
        context.lineWidth = .16 + random() * .8
        context.beginPath()
        context.moveTo(start, depth)
        context.quadraticCurveTo(start + reach * .6, depth + random() * 3 - 1.5, start + reach, depth + random() - .5)
        context.stroke()
      }
      context.fillStyle = gradient(0, 0, length, 0, [[0,"#0c03034d"],[.28,"#fbd99e0e"],[.75,"#230f094c"],[1,"#17090070"]])
      context.fillRect(0, 0, length, width)
      context.strokeStyle = edge
      context.lineWidth = 1.3
      context.strokeRect(0, 0, length, width)
      context.globalAlpha *= shadow
      context.fillStyle = "#0e0804"
      context.fillRect(0, 0, length, width)
    })
  }
  function brush(x, y, endX, endY, width, stain) {
    along(x, y, endX, endY, length => {
      rod(0, 0, length * .69, 0, width, walnut)
      rod(length * .69, 0, length * .83, 0, width * 1.3, iron)
      rod(length * .72, 0, length * .745, 0, width * 1.4, gold)
      const hair = gradient(length * .82, 0, length, 0, [[0,"#201108"],[.46,"#a37948"],[.76,stain],[1,"#35200d"]])
      polygon([[length * .83, -width * .53],[length * .89, -width * .82],[length, 0],[length * .9, width * .8],[length * .83, width * .6]], hair)
      line([[length * .85, -width * .46],[length * .94, -width * .34]], "#f7e3b282", .5)
    })
  }
  function ledge(y, half, height, material, pigments) {
    polygon([[-half + 6,y - 6],[half - 6,y - 6],[half,y + 3],[-half,y + 3]], material[2], material[0])
    beam(-half, y + height / 2 + 2, half, y + height / 2 + 2, height, material)
    // Dried remnants on the working edge, kept off the picture.
    for (let mark = 0; mark < 100; mark++) {
      const x = (random() - .5) * half * 1.95
      if (Math.sin(x * .1) < -.3) continue
      oval(x, y + 3 + random() * height * .38, random() * 2.8, .25 + random() * .84, pigments[mark % pigments.length])
    }
  }
  return { wood, walnut, iron, gold, copper, green, gradient, polygon, line, oval, shade, pin, along, rod, beam, brush, ledge }
}
