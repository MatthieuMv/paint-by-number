// Paint the gilded bead once. The pendants repeat it hundreds of times per frame.
const gildedBead = document.createElement("canvas")
gildedBead.width = gildedBead.height = 32
{
  const c = gildedBead.getContext("2d"),
    x = 16,
    y = 16,
    size = 16
  const metal = c.createRadialGradient(x - 0.32 * size, y - 0.39 * size, 0.08 * size, x, y, size)
  metal.addColorStop(0, "#fff8cb")
  metal.addColorStop(0.32, "#efc260")
  metal.addColorStop(0.78, "#966020")
  metal.addColorStop(1, "#573112")
  c.fillStyle = metal
  c.beginPath()
  c.arc(x, y, size, 0, Math.PI * 2)
  c.fill()
}

// Reuse a single work surface per strip while the growing edge crosses it.
const strips = new WeakMap()
function bankMask(image, edge) {
  let mask = strips.get(image)
  if (!mask) {
    const sheet = document.createElement("canvas")
    sheet.width = image.width
    sheet.height = image.height
    mask = sheet.getContext("2d")
    strips.set(image, mask)
  }
  mask.globalCompositeOperation = "copy"
  mask.drawImage(image, 0, 0)
  mask.globalCompositeOperation = "destination-in"
  const fade = mask.createLinearGradient(edge - 108, 0, edge + 48, 0)
  fade.addColorStop(0, "black")
  fade.addColorStop(1, "transparent")
  mask.fillStyle = fade
  mask.fillRect(0, 0, image.width, image.height)
  return mask.canvas
}

// The canopy, banks and easel all use the same reference pixels as the paper.
function render(canvas, art, board, width, height, phase, focus, guides) {
  const view = composition(width, height, get("home").checked)
  const { w, h, top, bottom, mid, side, hook, boughX, boughY, turf, high, close } = view
  const c = canvas.getContext("2d", { willReadFrequently: true })
  const at = (step) => smooth(phase - step + 1)
  c.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0)
  c.fillStyle = "#021513"
  c.fillRect(0, 0, w, h)
  function group(x, y, angle, draw, flip = false) {
    c.save()
    c.translate(x, y)
    if (flip) c.scale(-1, 1)
    c.rotate(angle)
    draw()
    c.restore()
  }
  function layer(key, opacity, draw) {
    if (!opacity) return
    c.save()
    c.globalAlpha *= opacity * (focus && focus !== key ? 0.07 : 1)
    draw()
    c.restore()
  }
  function place(key, x, y, length, opacity = 1, angle = 0, anchorX = 0, anchorY = 0, flip = false) {
    if (!opacity) return
    const picture = art[key],
      rise = (length * picture.height) / picture.width
    layer(key, opacity, () =>
      group(
        x,
        y,
        angle,
        () => {
          c.drawImage(picture, -length * anchorX, -rise * anchorY, length, rise)
        },
        flip,
      ),
    )
  }
  function pool(x, y, radius, colour) {
    const light = c.createRadialGradient(x, y, 0, x, y, radius)
    light.addColorStop(0, colour)
    light.addColorStop(1, colour.slice(0, 7) + "00")
    c.fillStyle = light
    c.fillRect(x - radius, y - radius, 2 * radius, 2 * radius)
  }
  // Reflect the same swatch of the original painted field at its edges.
  layer("sky", 0.94, () => {
    const tile = 1550,
      row = (tile * art.sky.height) / art.sky.width
    for (let column = 0; column <= Math.ceil(w / tile / 2); column++) {
      for (let line = 0; line * row < h; line++) {
        for (const sign of column ? [1, -1] : [1]) {
          group(
            mid + sign * column * tile,
            (line + 0.5) * row,
            0,
            () => {
              if (line % 2) c.scale(1, -1)
              c.drawImage(art.sky, -tile / 2, -row / 2, tile + 0.5, row + 0.5)
            },
            column % 2,
          )
        }
      }
    }
    const shade = c.createLinearGradient(0, 0, 0, h)
    shade.addColorStop(0, "#000b0aad")
    shade.addColorStop(0.47, "#001b1a24")
    shade.addColorStop(1, "#000407bc")
    c.fillStyle = shade
    c.fillRect(0, 0, w, h)
    let seed = 1931
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    for (let i = 0; i < 460; i++) {
      const x = mid + (random() - 0.5) * 2300,
        y = random() * 490 - 64
      const size = 0.35 + 1.65 * random() ** 4
      c.fillStyle = i % 4 ? "#d9ad5077" : "#f9cf70cc"
      c.fillRect(x, y, size, size * 0.8)
    }
  })

  function pearl(x, y, size) {
    c.drawImage(gildedBead, x - size, y - size, size * 2, size * 2)
  }

  // A straight run of links carries the weight. The little fastener touches
  // the top edge of the panel so the numbers underneath stay accessible.
  function suspension(x, y, toX, toY) {
    layer("bough", 1, () => {
      const length = Math.hypot(toX - x, toY - y)
      const links = Math.max(2, Math.round(length / 7))
      group(x, y, Math.atan2(x - toX, toY - y), () => {
        for (let index = 0; index < links; index++) {
          const center = ((index + 0.5) * length) / links
          c.beginPath()
          c.ellipse(0, center, index % 2 ? 2.45 : 1.5, (length / links) * 0.67, 0.15, 0, Math.PI * 2)
          c.lineWidth = 2.7
          c.strokeStyle = "#4a2b11"
          c.stroke()
          c.lineWidth = 1.6
          c.strokeStyle = index % 2 ? "#cd953c" : "#f5cb6b"
          c.stroke()
          c.beginPath()
          c.ellipse(0, center, 2, 4, 0, Math.PI, 4.53)
          c.strokeStyle = "#fff0b0"
          c.lineWidth = 0.85
          c.stroke()
        }
      })
      pearl(x, y, 3.8)
      for (const angle of [-1.22, -0.62, 0, 0.62, 1.22]) {
        group(toX, toY, angle, () => {
          c.scale(0.55, 1)
          pearl(0, -6, 6)
        })
      }
      pearl(toX, toY - 2, 4)
    })
  }
  for (const east of [false, true])
    group(
      east ? w : 0,
      0,
      0,
      () => {
        const shift = east ? 4 : 0
        const y = boughY + shift
        place("bough", boughX, y, 620)
        const emerge = at(east ? 13 : 6),
          crown = at(east ? 18 : 8),
          fruit = at(east ? 18 : 14),
          reach = at(east ? 20 : 16)
        function twig(x, dy, size, angle, amount, flip = false) {
          place("leaves", boughX + x, y + dy, size, amount, angle + 0.23 * (1 - amount), 0.03, 0.96, flip)
        }
        // The branch forks are registered against the same 620px master at all widths.
        twig(92, 118, 126, -0.25, 1)
        twig(175, 99, 148, -0.12, emerge)
        twig(280, 76, 108, 0.16, crown)
        twig(410, 59, 126, east ? -0.19 : -0.07, 1)
        twig(208, 93, 105, 0.83, 1, true)
        twig(431, 61, 112, 0.82 + close * (east ? 0.45 : 0.22), emerge)
        twig(484, 46, 114, east ? 0.09 : -0.16, crown)
        twig(526, 46, 99, 0.58, reach)
        twig(570 - 24 * close, 49, 78, east ? 0.79 : 0.61, reach)
        twig(326, 76, 101, 1.08, reach, true)
        function olives(x, dy, size, amount, angle = 0) {
          place("olives", boughX + x, y + dy, size, amount, angle - 0.18 * (1 - amount), 0.975, 0.61)
        }
        olives(225, 91, 97, emerge, -0.22)
        olives(386, 59, 86, crown, 0.24)
        olives(509, 47, 96, fruit, -0.39)
        olives(576, 49, 73, reach, 0.03)
        suspension(hook, y + 45, side + 20, top)
      },
      east,
    )

  // Each strand hangs on a parabola. A short width gives a straight drop.
  function strand(x, y, span, drop, t, bead = 1.6) {
    if (!t) return
    const point = (u) => [x + span * u, y + (span ? 4 * u * (1 - u) : u) * drop]
    const count = Math.ceil((span + drop * (span ? 2 : 1)) / 3)
    c.beginPath()
    c.moveTo(x, y)
    for (let index = 1; index <= count; index++) c.lineTo(...point((index / count) * t))
    c.lineWidth = 0.87
    c.strokeStyle = "#d49d43cc"
    c.stroke()
    for (let index = 0; index < count * t; index += 2) pearl(...point(index / count), index % 6 ? 0.82 * bead : 1.24 * bead)
    if (!span) pearl(...point(t), 2.1 * bead)
  }
  function hanging(x, y, step, size, flip = false) {
    const t = at(step)
    place("bells", x, y - 18 * (1 - t), size, t, 0.15 * (1 - t), 0.46, 0, flip)
  }
  const last = Math.max(0, phase - 21)
  const meeting = smooth((last * 3000) / 2050)
  const gleam = smooth((last - 0.42) / 0.26) * smooth((1 - last) / 0.32)
  const bridgeY = bottom + 29 + high * 25
  layer("moss", 1, () => {
    strand(mid - 144, bridgeY, 109, 66, at(15))
    strand(mid + 39, bridgeY, 113, 83, meeting, 2)
    strand(mid + 60, bridgeY, 75, 65, meeting, 1.2)
    strand(mid - 82, bridgeY, 0, 77, at(15))
  })
  for (const offset of [-166, -26, 153]) {
    place("trail", mid + offset, bridgeY - 7, 65, at(15), offset * 0.001, 0.51, 0)
    const shift = offset === -26 ? 49 * (1 - high) : 0
    hanging(mid + offset + 20 - shift, bridgeY - 8, 21, offset === -26 ? 86 : 65, offset > 0)
  }
  place("moss", mid, bridgeY - 15, 534, at(15), 0, 0.5, 0.5)

  // The sides follow the same shallow slope. On a tall screen they cross
  // underneath the shelf, keeping the hanging flowers in the lower band.
  for (const east of [false, true])
    group(
      east ? w : 0,
      0,
      0,
      () => {
        const length = 900,
          end = mid + 24
        const start = end - length
        const rise = (0.17 - 0.1 * high) * Math.min(1, 670 / end)
        group(end, turf + (east ? 9 : 0), rise, () => {
          function level(x) {
            const profile = [23, 27, 42, 44, 55, 62, 54, 49, 34, 21, 22]
            const position = Math.max(0, Math.min(9.999, 10 + x / 90))
            const section = Math.floor(position)
            return profile[section] + (profile[section + 1] - profile[section]) * (position - section)
          }
          const outer = -Math.min(535, end * (east ? 0.79 : 0.7))
          const inner = -Math.min(331, end * (east ? 0.46 : 0.408))
          layer("moss", 1, () => {
            strand(outer, level(outer), 0, 100, at(east ? 9 : 2), 2)
            strand(outer - 40, level(outer - 40), 91, 76, at(east ? 9 : 2))
            strand(inner - 58, level(inner - 58), 98, 83, at(12))
            strand(inner + 9, level(inner) - 5, 0, 124, at(12))
            strand(inner - 28, level(inner), 67, 53, at(12), 1.2)
          })
          for (const x of [outer - 50, outer + 32, inner - 29]) {
            place("trail", x, level(x) - 5, 53, at(east ? 9 : 2), -0.09, 0.52, 0, x === outer + 32)
          }
          hanging(outer + 22, level(outer), east ? 19 : 5, east ? 72 : 87, east)
          hanging(outer - 59, level(outer - 59), east ? 19 : 5, east ? 65 : 53, !east)
          hanging(inner, level(inner), 19, east ? 82 : 65, east)
          hanging(inner + 47, level(inner + 47), 19, east ? 45 : 59, !east)
          function grow(key, step, x, y, size, angle = 0) {
            const t = at(step)
            if (!t) return
            if (t === 1) return place(key, x, y, size, 1, angle)
            // Let the growing edge follow the flowers without cutting through a petal.
            const image = art[key],
              rise = (size * image.height) / image.width
            const edge = ((-end - x - 49 + (end + 124) * t) * image.width) / size
            const mask = bankMask(image, edge)
            layer(key, 1, () => group(x, y, angle, () => c.drawImage(mask, 0, 0, size, rise)))
          }
          grow("moss", east ? 4 : 1, -length, 0, length)
          grow("flowers", 17, -length - 97, -116, length, 0.014)
          grow("flowers", east ? 7 : 3, -length + (east ? -36 : 0), -95 + (east ? 9 : 0), length)
          grow("blue", east ? 17 : 10, -length + (east ? -43 : 18), -48 + high * 14, length - 55, 0.004)
          grow("blue", east ? 17 : 10, outer - (east ? 376 : 405), -55 + high * 9, 702, -0.012)
          for (let edge = start + 38; edge > 0; edge -= 750) {
            const x = edge - end - 795
            grow("moss", east ? 4 : 1, x, 0, length)
            grow("flowers", east ? 7 : 3, x, -94, length)
            grow("blue", east ? 17 : 10, x, -53, length - 91)
          }
        })
      },
      east,
    )

  layer("sky", 1, () => {
    const y = top * (0.48 + 0.135 * close)
    pool(
      mid,
      y,
      76,
      "#ffc465" +
        Math.round(68 * meeting + 95 * gleam)
          .toString(16)
          .padStart(2, "0"),
    )
    if (!meeting) return
    group(mid, y, -0.55, () => {
      const gold = c.createLinearGradient(-34, 0, 34, 14)
      gold.addColorStop(0, "#b77528")
      gold.addColorStop(0.38, "#ffdf84")
      gold.addColorStop(0.57, "#fff2b0")
      gold.addColorStop(1, "#e7a54c")
      // The tips trace two arcs and meet at the chime.
      for (const sign of meeting === 1 ? [0] : [-1, 1]) {
        c.save()
        c.beginPath()
        if (sign) {
          c.rect(sign < 0 ? -35 : 35 * (1 - meeting), -32, 35 * meeting + 1, 70)
          c.clip()
        }
        c.beginPath()
        c.moveTo(-34, -18)
        c.bezierCurveTo(-23, 26, 23, 26, 34, -18)
        c.bezierCurveTo(25, 4, -21, 6, -34, -18)
        c.fillStyle = gold
        c.fill()
        c.clip()
        c.globalAlpha *= 0.11
        c.globalCompositeOperation = "multiply"
        c.drawImage(art.sky, -40, -24, 160, 50)
        c.restore()
      }
    })
  })

  place("shelf", mid, bottom - 3, 530, 1, 0, 0.5, 0)
  layer("brush", 1, () => {
    c.shadowColor = "#140802"
    c.shadowBlur = 4
    c.shadowOffsetY = 3
    c.drawImage(art.brush, mid - 110, bottom + 6, 214, (214 * art.brush.height) / art.brush.width)
    for (const [offset, dy, angle, delay] of [
      [-189, 12, 0.32, 0],
      [151, 16, -0.28, 0.1],
      [184, 9, -0.3, 0.28],
      [-156, 19, 0.25, 0.2],
      [-128, 24, 0.16, 0.38],
    ]) {
      const t = smooth((phase - 10 - delay) / 0.6)
      if (!t) continue
      group(mid + offset, bottom + dy - 23 * (1 - t), angle + 1.5 * (1 - t), () => {
        c.globalAlpha *= t
        c.scale(offset === -156 ? 0.72 : 1, 0.71)
        const shade = c.createLinearGradient(0, -6, 0, 6)
        shade.addColorStop(0, "#f1cfe0")
        shade.addColorStop(0.44, "#975577")
        shade.addColorStop(1, "#503946")
        c.fillStyle = shade
        c.beginPath()
        c.moveTo(12, 1)
        c.bezierCurveTo(1, -2, -6, -12, -12, -2)
        c.bezierCurveTo(-14, 7, -4, 7, 12, 1)
        c.fill()
      })
    }
  })
  layer("paper", 1, () => {
    c.shadowColor = "#050909b0"
    c.shadowOffsetY = 3
    c.shadowBlur = 9
    c.drawImage(board, side, top, panelWidth, panelHeight)
  })
  if (guides && !focus) drawGuides(c, w, h, guides)
}
