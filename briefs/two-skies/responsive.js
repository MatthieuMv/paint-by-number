const get = id => document.getElementById(id)
const root = location.protocol === "file:" ? "../../../public/" : "/"
const painting = root + "paintings/" + study.id + "/"
const total = rewards.length - 1
const view = get("view"), width = get("width"), step = get("step"), cut = get("cut")
const layer = get("layer"), space = get("space"), phone = get("phone"), scene = get("scene")
const reduce = matchMedia("(prefers-reduced-motion: reduce)")
const art = {}, panels = new Map()
let height = 720, full = false, playing = false, timer, frame, board, phase = total, serial = 0

async function load(src) {
  const img = new Image()
  img.src = src
  try {
    await img.decode()
    return img
  } catch (error) {
    throw new Error(src + " (" + error.message + ")")
  }
}
function failure(error) {
  get("status").hidden = false
  get("status").textContent = "Could not load " + error.message + ". Reload the study to try again."
  pause()
}
function panel(n) {
  if (study.panel) return study.panel(n, +cut.value)
  const path = n === +cut.value ? painting + "thumbnail.webp"
    : (study.panelFolder ?? "panels/") + (cut.selectedIndex === 0 ? "cosy" : "detailed") + "-" + n + ".webp"
  if (!panels.has(path)) panels.set(path, load(path))
  return panels.get(path)
}
function drawGuides(c, w, h, { palette, n }) {
  const r = Math.min(25, .059 * w, .054 * h)
  function disk(x, y, label, color) {
    c.beginPath()
    c.arc(x, y, r, 0, 2 * Math.PI)
    c.fillStyle = color || "#15223cdb"
    c.fill()
    c.lineWidth = 1.6
    c.strokeStyle = "#ffedc9d4"
    c.stroke()
    c.font = "600 " + r * (color ? .69 : 1.12) + "px system-ui"
    c.fillStyle = "#fff"
    c.textAlign = "center"
    c.textBaseline = "middle"
    c.shadowColor = "#141420"
    c.shadowBlur = 4
    c.fillText(label, x, y)
    c.shadowBlur = 0
  }
  disk(1.55 * r, 1.5 * r, "‹")
  disk(w - 1.55 * r, 1.5 * r, "≡")
  const count = Math.min(17, Math.floor(w / (2.9 * r)), palette.length - n)
  for (let i = 0; i < count; i++) {
    disk(w / 2 + (i - (count - 1) / 2) * 2.9 * r, h - r * 2.32, n + i + 1, palette[n + i])
  }
}

function draw() {
  if (!board || !space.clientHeight) return
  const w = full ? Math.max(1, space.clientWidth) : +width.value
  const h = full ? space.clientHeight : height
  const pair = !full && view.value === "pair"
  const scale = Math.min((space.clientWidth - (pair ? 16 : 0)) / (w / h + (pair ? 390 / 844 : 0)), space.clientHeight)
  const guides = get("guides").checked && { palette: colors[cut.value], n: +step.value }
  function show(canvas, x, y) {
    const dpr = Math.min(devicePixelRatio, 2, 2560 / (scale * x / y))
    const cw = Math.round(scale * x / y * dpr), ch = Math.round(scale * dpr)
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw
      canvas.height = ch
    }
    canvas.style.width = scale * x / y + "px"
    canvas.style.height = scale + "px"
    render(canvas, art, board, x, y, phase, layer.value, guides)
  }
  phone.hidden = !pair
  if (pair) show(phone, 390, 844)
  show(scene, w, h)
  get("size").textContent = w + " × " + h
  get("count").textContent = step.value + " / " + cut.value
  const caption = get("caption")
  if (layer.value) caption.textContent = elements[layer.value] + " · " + art[layer.value].src.split("/").pop()
  else if (pair && phase === total) caption.textContent = "Drag Width to resize the right view or choose a layer to inspect both."
  else caption.textContent = rewards[Math.round(total * step.value / cut.value)]
}
function resize() {
  if (view.value === "pair") {
    width.value = 1280
    height = 720
  } else if (view.value !== "custom") {
    const [x,y] = view.value.split(",").map(Number)
    width.value = x
    height = y
  }
  draw()
}
view.onchange = resize
width.oninput = () => {
  if (view.value !== "pair") view.value = "custom"
  draw()
}
get("guides").onchange = draw
if (get("home")) get("home").onchange = draw
function fit(enabled) {
  full = enabled
  document.body.classList.toggle("full", full)
  get("exit").hidden = !full
  draw()
}
get("expand").onclick = () => fit(true)
get("exit").onclick = () => fit(false)
scene.onclick = () => { if (full) fit(false) }
new ResizeObserver(draw).observe(space)

function pause() {
  clearTimeout(timer)
  playing = false
  get("play").textContent = +step.value === +cut.value ? "Replay" : "Play"
}
async function advance(n, animate = false) {
  const ticket = ++serial
  const count = +cut.value
  step.max = count
  step.value = n
  cancelAnimationFrame(frame)
  const target = Math.round(total * step.value / count)
  const from = phase
  if (!playing) pause()
  if (!get("status").hidden) return
  const img = await panel(+step.value).catch(failure)
  if (ticket !== serial || !img) return
  board = img
  syncSound(+step.value, count)
  const finishing = animate && target === total && from < total
  const cue = study.chimeAt ?? total
  if (study.chime && animate && from < cue && target >= cue && !music.paused) {
    chime.currentTime = 0
    chime.play().catch(() => {})
  }
  const milliseconds = finishing ? study.finaleDuration ?? 720 : 720
  const duration = animate && !reduce.matches && target > from ? milliseconds : 0
  const start = performance.now()
  function tick(now) {
    const t = duration ? Math.min(1, (now - start) / duration) : 1
    phase = from + (target - from) * t
    draw()
    if (t < 1) frame = requestAnimationFrame(tick)
  }
  tick(start)
  if (!playing) return
  if (n >= count) pause()
  else timer = setTimeout(() => advance(n + 1, true), 1450)
}
function move(n, animate) {
  pause()
  layer.value = ""
  advance(n, animate)
}
step.oninput = () => move(+step.value)
cut.onchange = () => move(Math.round(step.value / step.max * cut.value))
get("prev").onclick = () => move(+step.value - 1)
get("next").onclick = () => move(+step.value + 1, true)
get("play").onclick = () => {
  if (playing) return pause()
  layer.value = ""
  playing = true
  get("play").textContent = "Pause"
  advance(+step.value === +cut.value ? 0 : +step.value + 1, true)
}
document.addEventListener("keydown", event => {
  if (event.key === "Escape") fit(false)
  if (event.target.matches("input,select")) return
  if (event.key === "ArrowRight") get("next").click()
  if (event.key === "ArrowLeft") get("prev").click()
})
layer.onchange = () => {
  pause()
  advance(+cut.value)
}
const music = new Audio(), ambience = new Audio(), finale = new Audio()
const sound = get("sound")
const chime = study.chime && new Audio(root + "audio/effects/" + study.chime + ".mp3")
function syncSound(n, count) {
  if (chime && n < count) chime.pause()
  const end = study.finale && n === count
  if (end && finale.src && !finale.volume) finale.currentTime = 0
  music.volume = end ? 0 : .52
  ambience.volume = n >= (study.surfAt ?? 0) ? .2 : 0
  finale.volume = end ? .52 : 0
}
sound.onclick = async () => {
  const tracks = study.finale ? [music, ambience, finale] : [music, ambience]
  if (!music.src) {
    music.src = root + "audio/music/" + study.music + ".mp3"
    ambience.src = root + "audio/ambience/" + study.ambience + ".mp3"
    if (study.finale) finale.src = root + "audio/music/" + study.finale + ".mp3"
    tracks.forEach(track => track.loop = true)
  }
  if (music.paused) {
    try {
      syncSound(+step.value, +cut.value)
      await Promise.all(tracks.map(track => track.play()))
      sound.setAttribute("aria-pressed", "true")
      return
    } catch { sound.textContent = "Unavailable" }
  }
  if (chime) chime.pause()
  tracks.forEach(track => track.pause())
  sound.setAttribute("aria-pressed", "false")
}
async function start() {
  if (window.innerWidth < 760) view.value = "390,844"
  resize()
  const assets = Object.keys(elements).map(async name => {
    art[name] = await load((study.artFolder ?? painting + "scene/") + name + ".webp")
  })
  await Promise.all(assets)
  for (const [key,label] of Object.entries(elements)) layer.add(new Option(label,key))
  get("status").hidden = true
  await advance(+step.value)
  get("play").disabled = false
}
start().catch(failure)
