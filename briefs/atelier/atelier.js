// The review page uses the game's two region maps. Keep only the indexed
// colors and border distances at preview resolution after decoding each cut.
const colors = {},
  maps = new Map()
const choice = document.querySelector("#paintingChoice")
let study, elements, rewards
function register(config) {
  const { id, title, setting } = config
  const selected = new URLSearchParams(location.search).get("painting")
  choice.add(new Option(title, id))
  choice.onchange = () => (location.search = "?painting=" + choice.value)
  if (study && id !== selected) return
  study = { ...config, artFolder: config.artFolder ?? id + "/art/", panel: previewPanel }
  elements = config.elements
  rewards = config.rewards
  choice.value = id
  document.title = setting + " · Allegory"
  document.querySelector("h1").textContent = setting
  document.querySelector("#cut").options[1].value = rewards.length - 1
}
async function readAsset(path, decode) {
  try {
    const response = await fetch(path)
    if (!response.ok) throw new Error("HTTP " + response.status)
    return await decode(response)
  } catch (error) {
    throw new Error(path + " (" + error.message + ")")
  }
}
async function readMap(count) {
  const base = painting + (count === 18 ? "cosy" : "detailed") + "/"
  // Canvas readback can change a channel by one, shifting the region ID by 256.
  const { decodePng } = await import("/src/painting/decodePng.ts")
  const [map, layout, palette] = await Promise.all([
    readAsset(base + "regions.png", async (r) => decodePng(await r.arrayBuffer())),
    readAsset(base + "regions.json", (r) => r.json()),
    readAsset(base + "palette.json", (r) => r.json()),
  ])
  colors[count] = palette.colors
  const scale = 900 / Math.max(map.width, map.height)
  const w = Math.round(map.width * scale),
    h = Math.round(map.height * scale)
  const pixels = map.pixels
  const indices = new Uint8Array(w * h),
    borders = new Float32Array(w * h)
  for (let y = 0; y < h; y++) {
    const row = Math.floor(((y + 0.5) * map.height) / h) * map.width
    for (let x = 0; x < w; x++) {
      const offset = (row + Math.floor(((x + 0.5) * map.width) / w)) * 4
      const i = y * w + x
      indices[i] = layout.regions[pixels[offset] + 256 * pixels[offset + 1]].color
      borders[i] = Math.min(1, (pixels[offset + 2] * scale) / layout.borderDistanceScale)
    }
  }
  // Only unfinished regions cover the original painting with numbered paper.
  return (n) => {
    const sheet = document.createElement("canvas")
    sheet.width = w
    sheet.height = h
    const ctx = sheet.getContext("2d"),
      out = ctx.createImageData(w, h)
    const paper = [250, 245, 230]
    for (let i = 0; i < indices.length; i++) {
      if (indices[i] < n) continue
      const light = 0.51 + 0.49 * borders[i]
      for (let k = 0; k < 3; k++) out.data[i * 4 + k] = paper[k] * light
      out.data[i * 4 + 3] = 255
    }
    ctx.putImageData(out, 0, 0)
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.fillStyle = "#726757"
    for (const {
      color,
      radius,
      label: [x, y],
    } of layout.regions) {
      if (color < n || radius * scale < 4) continue
      ctx.font = Math.min(14, radius * scale * 1.35) + "px system-ui"
      ctx.fillText(color + 1, x * scale, y * scale)
    }
    return sheet
  }
}
async function previewPanel(n, count) {
  colors[count] ??= []
  if (!panels.has("original")) panels.set("original", load(painting + "painting.webp"))
  const original = await panels.get("original")
  if (n === count) return { original }
  if (!maps.has(count)) maps.set(count, readMap(count))
  const paper = await maps.get(count)
  return { original, paper: paper(n) }
}

// Feather the buried edge of a bank, or let a figure emerge from a
// matching field of color. Cache the static masks between frames.
const softEdges = new WeakMap()
function feather(image, end, vertical) {
  if (!softEdges.has(image)) softEdges.set(image, new Map())
  const cache = softEdges.get(image)
  if (cache.has(end)) return cache.get(end)
  const surface = document.createElement("canvas")
  const w = (surface.width = image.width),
    h = (surface.height = image.height)
  const ctx = surface.getContext("2d")
  // Sample inside the painted edge so mirrored hills meet without a dark seam.
  const inset = vertical ? 3 : 0
  ctx.drawImage(image, inset, 0, w - 2 * inset, h, 0, 0, w, h)
  ctx.globalCompositeOperation = "destination-in"
  const ramp = vertical
    ? ctx.createLinearGradient(0, vertical[0] * h, 0, vertical[1] * h)
    : ctx.createLinearGradient((end - 0.23) * w, 0, end * w, 0)
  ramp.addColorStop(0, "#000")
  ramp.addColorStop(1, "#0000")
  ctx.fillStyle = ramp
  ctx.fillRect(0, 0, w, h)
  if (vertical || cache.size < 2) cache.set(end, surface)
  return surface
}
function smooth(x) {
  x = Math.min(1, Math.max(0, x))
  return x * x * (3 - 2 * x)
}
// Measurements are relative to the reference sheet. Reframe the view once,
// then translate overlapping objects independently, preserving their scale.
function render(canvas, art, board, width, height, phase, focus, guides) {
  const c = canvas.getContext("2d")
  const ph = 466,
    pw = ph * study.aspect
  const ui = height < 480 ? 0.75 : 1
  const home = Math.min((0.94 * width) / pw, (Math.max(height * 0.5, height - 178 * ui) * 0.86) / ph)
  const zoom = get("home").checked ? home : Math.min(home, Math.max(width / (pw + 350), height / 1160))
  const w = width / zoom,
    h = height / zoom,
    x = w / 2,
    top = (h - ph) / 2 - (23 * ui) / zoom,
    bottom = top + ph,
    left = x - pw / 2,
    right = x + pw / 2
  const near = 1 - smooth((left - 35) / 255)
  const mix = (small, wide) => wide + (small - wide) * near
  const at = (n) => smooth(phase - n + 1)
  c.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0)
  c.imageSmoothingQuality = "high"
  c.fillStyle = focus ? "#494747" : study.ground
  c.fillRect(0, 0, w, h)
  function sprite(name, cx, by, size, opacity = 1, angle = 0, anchor = 0.5, base = 1, reveal = 1.25) {
    if (opacity <= 0 || (focus && focus !== name)) return
    const img = reveal < 1.25 ? feather(art[name], reveal, false) : art[name],
      a = Math.abs(size),
      b = (a * img.height) / img.width
    c.save()
    c.globalAlpha *= opacity
    c.translate(cx, by)
    c.rotate(angle)
    if (size < 0) c.scale(-1, 1)
    c.drawImage(img, -anchor * a, -base * b, a, b)
    c.restore()
  }
  function shade(cx, y, rx, ry, alpha = 0.55) {
    if (focus) return
    c.save()
    c.translate(cx, y)
    c.scale(rx, ry)
    const shadow = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    shadow.addColorStop(0, "rgba(17,7,5," + alpha + ")")
    shadow.addColorStop(1, "rgba(17,7,5,0)")
    c.fillStyle = shadow
    c.fillRect(-1, -1, 2, 2)
    c.restore()
  }
  function wash(y1, y2, stops) {
    if (focus) return
    const g = c.createLinearGradient(0, y1, 0, y2)
    for (const [p, color] of stops) g.addColorStop(p, color)
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
  }
  // Extend beyond the painted edges on tall devices without stretching
  // individual objects. The center of a panorama can follow a side anchor.
  function strip(name, cx, y, size, anchor = 0.5, base = 0, opacity = 1, up = false, singleRow = false) {
    if (focus && name !== focus) return
    const fade = study.stripFades?.[name] ?? (study.banks?.includes(name) ? [0.64, 1] : null)
    const img = fade ? feather(art[name], 1, fade) : art[name],
      dy = (size * img.height) / img.width
    const first = cx - size * anchor,
      start = y - dy * base
    c.save()
    c.globalAlpha *= opacity
    for (let i = Math.floor(-first / size); i < (w - first) / size; i++) {
      for (let j = up ? Math.floor(-start / dy) : 0; j < (singleRow ? 1 : (h - start) / dy); j++) {
        c.save()
        c.translate(first + i * size, start + j * dy)
        if (i % 2) {
          c.translate(size, 0)
          c.scale(-1, 1)
        }
        if (j % 2) {
          c.translate(0, dy)
          c.scale(1, -1)
        }
        study.clip?.[name]?.(c, size, dy)
        c.drawImage(img, -0.4, -0.4, size + 0.8, dy + 0.8)
        c.restore()
      }
    }
    c.restore()
  }
  study.paint({ c, w, h, x, top, bottom, left, right, pw, ph, mix, at, phase, focus, sprite, strip, shade, wash })
  if (!focus) {
    c.save()
    c.shadowColor = "#140c0999"
    c.shadowBlur = (14 * canvas.width) / w
    c.shadowOffsetY = (6 * canvas.height) / h
    c.drawImage(board.original, left, top, pw, ph)
    c.restore()
    if (board.paper) c.drawImage(board.paper, left, top, pw, ph)
    if (guides) {
      c.scale(1 / zoom, 1 / zoom)
      drawGuides(c, width, height, guides)
    }
  }
}
