// Reuse the atelier's original painting and numbered paper. No game saves are opened here.
const painting = "/paintings/red-balloon/"
const panels = new Map()
const settings = {
  roofs: {
    rest: 743,
    title: "The First Star",
    story: "A child holds the first star on a thread. A cat stays up to watch.",
  },
  fair: {
    rest: 746,
    title: "After the Fair",
    story: "Everyone has gone home. One last turn of the carousel, just for you.",
  },
  train: {
    rest: 758,
    title: "The Last Train Home",
    story: "Someone left a bear on the train. One window is still lit on the hill.",
  },
}
const main = document.querySelector("main")
const canvas = document.querySelector("#view")
const context = canvas.getContext("2d")
const buttons = [...document.querySelectorAll("nav button")]
const palette = document.querySelector("#palette")
const step = document.querySelector("#step")
const message = document.querySelector("[role=status]")
const sound = document.querySelector("#sound")
const music = new Audio()
music.loop = true
music.volume = 0.53
const images = new Map()
let selected = Object.hasOwn(settings, location.hash.slice(1)) ? location.hash.slice(1) : "roofs"
let revision = 0

async function load(path) {
  const image = new Image()
  image.src = path
  await image.decode()
  return image
}

function backdrop(name) {
  if (!images.has(name)) images.set(name, load("art/" + name + ".webp"))
  return images.get(name)
}

async function refresh() {
  const version = ++revision
  const setting = settings[selected]
  buttons.forEach(button => button.setAttribute("aria-pressed", String(selected === button.value)))
  document.querySelector("output").textContent = step.value + " / " + palette.value
  document.querySelector("#caption").textContent = setting.story
  canvas.setAttribute("aria-label", setting.title + ". " + setting.story)
  try {
    const [image, panel] = await Promise.all([backdrop(selected), previewPanel(+step.value, +palette.value)])
    if (version !== revision) return
    // Align each hand-painted ledge with the bottom edge of the same, undistorted sheet.
    const width = 604
    const height = width * 24 / 23
    const left = (canvas.width - width) / 2
    const top = 130
    const scale = (top + height) / setting.rest
    context.drawImage(image, (1 - scale) * canvas.width / 2, 0, image.width * scale, image.height * scale)
    context.save()
    context.shadowColor = "#1b102382"
    context.shadowBlur = 16
    context.shadowOffsetY = 5
    context.drawImage(panel.original, left, top, width, height)
    context.restore()
    if (panel.paper) context.drawImage(panel.paper, left, top, width, height)
    message.hidden = true
  } catch (error) {
    if (version !== revision) return
    console.error(error)
    message.hidden = false
    message.textContent = "The painting could not load. Reload to try again."
  }
}

function select(name) {
  selected = name
  history.replaceState(null, "", "#" + name)
  refresh()
}
function move(value) {
  step.value = value
  refresh()
}

buttons.forEach(button => button.onclick = () => select(button.value))
step.oninput = refresh
palette.onchange = () => {
  const fraction = step.value / step.max
  step.max = palette.value
  move(Math.round(fraction * palette.value))
}
document.querySelector("#empty").onclick = () => move(0)
document.querySelector("#end").onclick = () => move(step.max)
document.querySelector("#expand").onclick = () => main.classList.add("enlarged")
canvas.onclick = () => {
  if (main.classList.contains("enlarged")) main.classList.remove("enlarged")
  else move(+step.value === +step.max ? 0 : +step.value + 1)
}
document.addEventListener("keydown", event => {
  if (event.key === "Escape") main.classList.remove("enlarged")
  if (event.target.matches("input, select") || event.altKey || event.ctrlKey || event.metaKey) return
  const names = Object.keys(settings)
  const index = names.indexOf(selected)
  if (event.key === "ArrowRight") select(names[(index + 1) % names.length])
  if (event.key === "ArrowLeft") select(names[(index + names.length - 1) % names.length])
})
sound.onclick = async () => {
  if (!music.src) music.src = "/audio/music/bars-inventions.mp3"
  if (music.paused) {
    try {
      await music.play()
    } catch {
      sound.textContent = "Unavailable"
    }
  } else music.pause()
  sound.setAttribute("aria-pressed", String(!music.paused))
}

refresh()
