// The aperture is exactly the existing panel. The mitres and the shadow
// extend outwards, with a shallower profile on narrow screens.
const mounts = {
  ebony: {
    aspect: 3760 / 4460, width: 30.78, rail: 34,
    colors: ["100d0b","695441","191410","433629","151414","302c29","130f0a","957b58","e1cda8","201810"],
  },
  walnut: {
    aspect: 920 / 1387, width: 24.15, rail: 49,
    colors: ["170f09","b88a51","4d2d18","a8723c","684125","3d2213","81562b","241505","b98842","e4bb6a","341f10"],
  },
  brass: {
    aspect: 920 / 923, width: 36.3, rail: 32,
    colors: ["241603","edc672","795020","c49743","b88434","936322","e3ba65","593615","e0b766","251603"],
  },
  oak: {
    aspect: 920 / 1125, width: 29.79, rail: 45,
    colors: ["190e08","ae7140","55311a","8d5427","714223","8f582e","482010","28170b","ca8546","f4bf72","361c0a"],
  },
}

function makeMount(scene, kind) {
  const { aspect, width, rail, colors } = mounts[kind]
  const phone = scene.classList.contains("phone")
  const depth = phone ? Math.min(rail, 26) : rail
  const side = kind === "brass" ? 23 : depth
  const span = 1000 + side * 2
  const rise = Math.round(1000 / aspect) + depth * 2
  const canvas = document.createElement("canvas")
  canvas.className = "mount"
  canvas.setAttribute("aria-hidden", "true")
  canvas.width = span
  canvas.height = rise
  canvas.style.width = (phone ? 94 : width) * span / 1000 + "%"
  scene.insertBefore(canvas, scene.querySelector("img"))
  const brush = canvas.getContext("2d")
  let seed = 314
  function random() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  function dot(x, y, radius, color) {
    brush.fillStyle = color
    brush.beginPath()
    brush.arc(x, y, radius, 0, Math.PI * 2)
    brush.fill()
  }
  function rivet(x, y, radius) {
    dot(x, y + 1, radius * 1.15, "#210f08")
    dot(x, y, radius, "#995122")
    dot(x - radius * .22, y - radius * .25, radius * .7, "#db9148")
    dot(x - radius * .32, y - radius * .37, radius * .32, "#ffe0a2")
  }
  function copper(x, thickness) {
    const band = brush.createLinearGradient(0, 0, 0, thickness)
    for (const [at, color] of [[0,"#492111"],[.12,"#ffc58c"],[.34,"#c87a44"],[.67,"#8c3d1c"],[.92,"#d88646"],[1,"#331408"]]) {
      band.addColorStop(at, color)
    }
    brush.fillStyle = "#2b1107"
    brush.fillRect(x - thickness * .43, 0, thickness * .86, thickness)
    brush.fillStyle = band
    brush.fillRect(x - thickness * .36, 0, thickness * .72, thickness)
    rivet(x, thickness * .47, thickness * .16)
  }
  function railAt(edge, length, thickness, joint) {
    brush.save()
    brush.translate(edge === 1 || edge === 2 ? span : 0, edge >= 2 ? rise : 0)
    brush.rotate(edge * Math.PI / 2)
    brush.beginPath()
    brush.moveTo(0, 0)
    brush.lineTo(length, 0)
    brush.lineTo(length - joint, thickness)
    brush.lineTo(joint, thickness)
    brush.closePath()
    brush.clip()
    const profile = brush.createLinearGradient(0, 0, 0, thickness)
    colors.forEach((color, index) => profile.addColorStop(index / (colors.length - 1), "#" + color))
    brush.fillStyle = profile
    brush.fillRect(0, 0, length, thickness)
    if (kind === "brass") {
      // Small, overlapping hammer marks catch different amounts of light.
      for (let mark = 0; mark < length * 1.8; mark++) {
        dot(random() * length, random() * thickness, 1 + random() * 4, random() > .5 ? "#ffed983f" : "#391a0750")
      }
      const tiles = ["#231b13","#eec265","#234441","#ffdc8d","#512d17"]
      for (let index = 0; index < 11; index++) {
        const size = thickness * .41
        brush.fillStyle = tiles[index % tiles.length]
        brush.fillRect(length / 2 + (index - 5.5) * size, thickness * .29, size - .8, size)
      }
    } else {
      for (let grain = 0; grain < 650; grain++) {
        const x = random() * length
        const y = random() * thickness
        brush.strokeStyle = random() > .52 ? "#f8c58428" : "#1109074d"
        brush.lineWidth = .4 + random() * 1.2
        brush.beginPath()
        brush.moveTo(x, y)
        brush.quadraticCurveTo(x + 33, y + random() * 6 - 3, x + random() * 185, y + random() * 4 - 2)
        brush.stroke()
      }
      if (kind === "ebony") {
        for (let x = 0; x < length; x += 6) {
          brush.fillStyle = "#e9cfa92b"
          brush.fillRect(x, thickness * .26, 2, thickness * .38)
        }
      }
      if (kind === "walnut") {
        for (let x = joint; x < length - joint; x += 12) {
          dot(x, thickness * .63, 3.8, "#261304")
          dot(x - 1, thickness * .6, 2.7, "#d4a25d")
        }
      }
      if (kind === "oak") {
        copper(joint * 1.59, thickness)
        copper(length - joint * 1.59, thickness)
      }
    }
    // Top and left catch the light. The inner lip faces the other way.
    brush.fillStyle = edge === 1 || edge === 2 ? "#12080043" : "#ffda8b0b"
    brush.fillRect(0, 0, length, thickness * .74)
    brush.strokeStyle = "#1a0d0695"
    brush.lineWidth = 2
    brush.stroke()
    brush.restore()
  }
  brush.fillStyle = "#190f09"
  brush.fillRect(0, 0, span, rise)
  for (let edge = 0; edge < 4; edge++) {
    if (edge % 2) railAt(edge, rise, side, depth)
    else railAt(edge, span, depth, side)
  }
  if (kind === "brass" || kind === "walnut") {
    for (const x of [side / 2, span - side / 2]) for (const y of [depth / 2, rise - depth / 2]) {
      const radius = side * .45
      if (kind === "brass") {
        brush.fillStyle = "#312111"
        brush.fillRect(x - radius, y - radius, radius * 2, radius * 2)
        dot(x, y, radius * .84, "#f5c762")
        dot(x, y, radius * .61, "#174c48")
      } else {
        for (let petal = 0; petal < 8; petal++) {
          const angle = Math.PI * petal / 4
          rivet(x + Math.cos(angle) * radius * .69, y + Math.sin(angle) * radius * .69, radius * .24)
        }
      }
      rivet(x, y, radius * .29)
    }
  }
  brush.clearRect(side + 1, depth + 1, 998, rise - depth * 2 - 2)
}
