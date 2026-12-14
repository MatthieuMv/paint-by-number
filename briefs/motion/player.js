const get = id => document.getElementById(id)
const step = get("step")
const cut = get("cut")
const layout = get("layout")
const mode = get("mode")
const play = get("play")
const music = get("music")
const pair = get("pair")
const root = "../../../public/"
const scenes = [...document.querySelectorAll(".scene")]
const reduced = matchMedia("(prefers-reduced-motion: reduce)")
const pieces = count => Math.round(count * (names.length - 1) / Number(cut.value))
const panel = n => mode.value === "finished" || n >= Number(cut.value)
  ? root + "paintings/" + study.painting + "/thumbnail.webp"
  : "panels/" + (cut.selectedIndex === 0 ? "cosy" : "detailed") + "-" + n + ".webp"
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
const melody = track("music/" + study.music, .65)
const stream = track("ambience/" + study.ambience, .17)
const finale = track(study.finale, .65, false)
function soundscape() {
  const enabled = music.getAttribute("aria-pressed") === "true"
  const finished = step.value === cut.value
  for (const [sound, wanted] of [[melody, !finished], [stream, +step.value >= study.ambienceAt], [finale, finished]]) {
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
  if (music.getAttribute("aria-pressed") === "true") finale.preload = "auto"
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
  const duration = end === names.length - 1 ? study.finaleDuration : 880
  function paint(now) {
    // For timed glass notes, follow the recording from its actual onset.
    const synced = now - then < duration + 1000 && study.followChord && end === names.length - 1 && !finale.paused && !finale.ended
    const elapsed = synced ? finale.currentTime * 1000 : Math.max(0, now - then)
    const at = Math.min(end, start + elapsed / duration)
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
    await study.prepare(scene, format, load)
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
