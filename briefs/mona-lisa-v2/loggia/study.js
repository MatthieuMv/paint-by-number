const get = id => document.getElementById(id)
const step = get("step")
const cut = get("cut")
const layout = get("layout")
const mode = get("mode")
const play = get("play")
const music = get("music")
const pair = get("pair")
const root = "../../../public/"
const names = [
  "Morning mist", "The far ridge", "A spring", "The first pool", "An ochre bluff", "Distant fields",
  "The high road", "Cypresses", "The lower road", "The rocky bank", "A second bend",
  "The western woods", "A grove below", "The western slope", "The left base", "The left column",
  "A rosemary stem", "A fan of needles", "Limestone crags", "The east bank and base", "The right column",
  "The piers", "Flowering rosemary", "The bridge and its reflection",
]
const colors = {
  18: "2a222e 412a34 5e312a 4c3e40 604835 7d4a32 5a624f 785d35 895a2e 99622a 6e7c53 a87530 9a7e3d 878f5c c09333 a7a96f e1b547 f5d873".split(" "),
  23: "2b1e39 292429 4a242f 3d2d37 592b29 4c3e40 62392d 614b37 7e4b30 595b4a 7d6035 5a6955 9d652a 677c5b 727c4f 9a7d3a 878f5c b48332 c59936 a7aa6f e3b436 ecc765 f9e27b".split(" "),
}
const scenes = [...document.querySelectorAll(".scene")]
const reduced = matchMedia("(prefers-reduced-motion: reduce)")
const pieces = count => Math.round(count * 23 / Number(cut.value))
const panel = n => mode.value === "finished" || n >= Number(cut.value)
  ? root + "paintings/mona-lisa/thumbnail.webp"
  : "panels/" + (cut.value === "18" ? "cosy" : "detailed") + "-" + n + ".webp"
let playing = false
let frame = 0
let timer = 0

function track(path, volume, loop = true) {
  const sound = new Audio()
  sound.preload = "none"
  sound.src = root + "audio/" + path + ".mp3"
  sound.volume = volume
  sound.loop = loop
  return sound
}
const melody = track("music/riddle-and-mirror", .65)
const stream = track("ambience/thin-stream", .17)
const finale = track("music/riddle-finale", .65, false)
function soundscape() {
  const enabled = music.getAttribute("aria-pressed") === "true"
  const finished = step.value === cut.value
  for (const [sound, wanted] of [[melody, !finished], [stream, +step.value >= 2], [finale, finished]]) {
    if (enabled && wanted) {
      if (sound.paused && !sound.ended) sound.play().catch(() => {
        if (sound.error) music.textContent = "No audio"
      })
    } else {
      sound.pause()
      if (sound === finale) sound.currentTime = 0
    }
  }
}
music.onclick = () => {
  music.setAttribute("aria-pressed", music.getAttribute("aria-pressed") !== "true")
  soundscape()
}

function guides(scene, n) {
  scene.querySelector(".guide")?.remove()
  if (!get("guides").checked || n === Number(cut.value)) return
  const phone = scene.classList.contains("phone")
  const layer = document.createElement("div")
  layer.className = "guide"
  scene.append(layer)
  function circle(x, y, label, swatch) {
    const item = document.createElement("b")
    item.style.left = x + "%"
    item.style.top = y + "%"
    item.textContent = label
    if (swatch) {
      item.className = "pot"
      item.style.background = "#" + swatch
    }
    layer.append(item)
  }
  circle(phone ? 10 : 3, phone ? 4.3 : 5, "‹")
  circle(phone ? 90 : 97, phone ? 4.3 : 5, "≡")
  const dx = phone ? 18.7 : 4.7
  const count = Math.min(phone ? 5 : 17, +cut.value - n)
  for (let i = 0; i < count; i++) {
    const first = phone ? Math.min(50, 50 - Math.max(count - 3, 0) * dx) : 50 - (count - 1) * dx / 2
    circle(first + dx * i, phone ? 93 : 92, n + i + 1, colors[cut.value][n + i])
  }
}

function show(n, animate = false) {
  clearTimeout(timer)
  cancelAnimationFrame(frame)
  step.value = n
  pair.dataset.layout = layout.value
  pair.dataset.mode = mode.value
  const end = pieces(n)
  const start = animate && !reduced.matches ? pieces(n - 1) : end
  get("count").textContent = n + " / " + cut.value
  get("caption").textContent = n && end - pieces(n - 1) > 1 ? names[end - 1] + " · " + names[end] : names[end]
  get("prev").disabled = !n
  get("next").disabled = n === +cut.value
  play.textContent = playing ? "Pause" : n === +cut.value ? "Replay" : "Play"
  for (const scene of scenes) {
    scene.querySelector("img").src = panel(n)
    guides(scene, n)
  }
  if (n < +cut.value) new Image().src = panel(n + 1)
  soundscape()
  const then = performance.now()
  const duration = end === 23 ? 1450 : 880
  function paint(now) {
    const at = Math.min(end, start + Math.max(0, now - then) / duration)
    for (const scene of scenes) {
      if (scene.offsetWidth) scene.paint(at)
    }
    if (at < end) frame = requestAnimationFrame(paint)
    else if (playing && n < +cut.value) timer = setTimeout(() => show(n + 1, true), reduced.matches ? 1400 : 730)
    else if (playing) pause()
  }
  paint(then)
}
function pause() {
  playing = false
  clearTimeout(timer)
  play.textContent = step.value === cut.value ? "Replay" : "Play"
}
function seek(n, animate = false) {
  pause()
  show(Math.max(0, Math.min(+cut.value, n)), animate && n > 0)
}
async function load(url) {
  const image = new Image()
  image.src = url
  await image.decode()
  return image
}
async function start() {
  layout.value = innerWidth <= 670 ? "phone" : "both"
  await Promise.all(scenes.map(async scene => {
    const format = scene.classList[1]
    const [mist, valley, art] = await Promise.all([load("mist-" + format + ".webp"), load("valley-" + format + ".webp"), load("../loggia-" + format + ".webp")])
    scene.paint = landscape(scene.querySelector("canvas"), format, mist, valley, art)
  }))
  play.disabled = false
  play.onclick = () => {
    if (playing) return pause()
    playing = true
    if (step.value === cut.value) show(0)
    else show(+step.value + 1, true)
  }
  get("prev").onclick = () => seek(+step.value - 1)
  get("next").onclick = () => seek(+step.value + 1, true)
  cut.onchange = () => {
    const n = Math.round(+step.value * +cut.value / +step.max)
    step.max = cut.value
    seek(n)
  }
  layout.onchange = mode.onchange = get("guides").onchange = () => show(+step.value)
  step.oninput = () => seek(+step.value)
  for (const button of document.querySelectorAll("[data-jump]")) {
    button.onclick = () => seek(+button.dataset.jump === 2 ? 2 : Math.round(+button.dataset.jump * +cut.value))
  }
  step.max = cut.value
  show(0)
}
start().catch(error => {
  get("caption").textContent = "Could not load the paintings. Reload to try again."
  console.error(error)
})
