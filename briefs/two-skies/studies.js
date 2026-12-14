const root = location.protocol === "file:" ? "../../public/" : "/"
const works = {
  night: {
    id: "starry-night",
    premise: "Vincent van Gogh   ·   One stroke of yellow, seen in wheat, in flowers or on water.",
    painting: "gymnopedie-1", finale: "gymnopedie-1-strings", air: "night",
    credit: "Erik Satie · Gymnopédie No. 1 with night wind. Piano while painting, strings at the close.",
    a: ["field", "The Lamp in the Wheat", "The lantern finds the first ear of wheat. The bend travels uphill through the field and into the sky."],
    b: ["shutters", "The Blue Shutters", "A shutter opens onto a sliver of hills. An iris uncurls against the sky, then the moon catches its yellow throat."],
    c: ["river", "The Gold Mooring", "A lamp appears on the far bank. Its reflection breaks into strokes as a boat draws up to the easel."],
    d: ["cypress", "The Cypress and the Wind", "A lantern wakes the irises. The cypress rises through a coil of blue and the wind crosses the wheat to the village."],
    e: ["olive", "The Orchard of Stars", "An olive branch curls toward a yellow star. Each silver leaf picks up a little of its light."],
    f: ["roofs", "The Roofs Below", "A window lights. A thread of chimney smoke gathers the blue sky into a spiral over the roofs."],
    original: ["original", "The original field", "The lantern, cypress and village surround the finished painting."],
  },
  wave: {
    id: "great-wave",
    premise: "Katsushika Hokusai   ·   A sheet on display, fresh from the block or carried out to sea.",
    painting: "koto-shore", finale: "sakura", air: "surf",
    credit: "Koto and surf while painting. Sakura brings the shakuhachi into the final phrase.",
    a: ["veranda", "The First Visitor", "A child steps up to the hanging sheet and leans in. A server sets down the tea and turns to look."],
    b: ["printer", "The Printer’s Courtyard", "A brush draws blue from a bowl. Fresh impressions fill the line overhead, then a breeze lifts their edges."],
    c: ["ferry", "The Ferry to Edo", "A rope draws taut. The sail fills above the sheet, carrying the ferry past a pair of boats and a flight of plovers."],
    original: ["original", "The original tea house", "Visitors from other prints gather on the balcony as the bay fills with boats."],
  },
}
const swatches = {"night":{"cosy":["#242730","#362b23","#0e4164","#354145","#195485","#59523e","#395f74","#356a93","#587d87","#5380a1","#71897c","#9f9036","#81a0b5","#93a870","#93ab92","#e8b01d","#cbd0ae","#d7d176"],"detailed":["#20222a","#292522","#3f2d23","#1a374f","#393d36","#00406f","#264c69","#364e59","#0c5088","#5d5443","#145a8d","#386074","#366585","#4f6468","#346d99","#51727c","#6f796e","#4a7da4","#578394","#6f9184","#948d42","#6692ab","#899c6f","#84a1ba","#82ad85","#94a89a","#e8ae1b","#b7c3c6","#d0cb71","#c8cea9"]},"wave":{"cosy":["#00588e","#0078b5","#567493","#86867f","#8da5b3","#cfada2","#bbb7a3","#d9c59c","#add0d9","#f8e2b4","#f4e8cd","#e4f1ed"],"detailed":["#00538a","#23608e","#0076b5","#317dab","#7a7b78","#677d98","#6d8da5","#929186","#8ca4b2","#8eafbf","#b0ad9a","#d9b5a6","#9cc4cf","#cebda7","#dac69c","#b2d7df","#d1dad3","#f9e3b4","#f5eace","#e6f4f0"]}}

const get = id => document.getElementById(id)
const layout = get("layout"), cut = get("cut"), phase = get("phase"), guides = get("guides")
const earlier = ["a", "b", "c"], blues = ["d", "e", "f"]
let settings = earlier
let work, choice, listening
const music = new Audio(), ambience = new Audio()
ambience.loop = true
ambience.volume = .5

function press(group, value) {
  for (const button of get(group).children) button.setAttribute("aria-pressed", button.value === value)
}

function listen(mode) {
  music.pause()
  ambience.pause()
  listening = mode === listening ? null : mode
  press("listen", listening)
  get("status").textContent = ""
  if (!listening) return
  const scene = works[work]
  music.src = root + "audio/music/" + scene[listening] + ".mp3"
  music.volume = listening === "painting" ? .62 : .95
  ambience.src = root + "audio/ambience/" + scene.air + ".mp3"
  const source = music.src
  Promise.all([music.play(), ambience.play()]).catch(error => {
    if (error.name === "AbortError" || source !== music.src) return
    listen(null)
    get("status").textContent = "Audio unavailable"
  })
}
music.onended = () => listen(null)
for (const button of get("listen").children) button.onclick = () => listen(button.value)

function controls(scene, phone, n, colors) {
  function circle(x, y, label, swatch) {
    const item = document.createElement("b")
    item.setAttribute("aria-hidden", "true")
    item.textContent = label
    item.style.left = x + "%"
    item.style.top = y + "%"
    if (swatch) item.style.background = swatch
    scene.append(item)
  }
  circle(phone ? 10 : 3, phone ? 4.3 : 5, "‹")
  circle(phone ? 90 : 97, phone ? 4.3 : 5, "≡")
  const count = Math.min(phone ? 5 : 17, colors.length - n)
  for (let i = 0; i < count; i++) {
    const x = phone ? 50 + (i - Math.max(count - 3, 0)) * 18.7 : 50 + (i - (count - 1) / 2) * 4.7
    circle(x, phone ? 93 : 92, n + i + 1, colors[n + i])
  }
}

function favorite(letter) {
  try {
    const key = "two-skies-" + work
    if (letter) {
      if (localStorage.getItem(key) === letter) localStorage.removeItem(key)
      else localStorage.setItem(key, letter)
    }
    return localStorage.getItem(key)
  } catch { return null }
}

function draw() {
  const subject = works[work]
  const original = choice === "original"
  const colors = swatches[work][cut.value]
  const total = colors.length
  const savedPhase = phase.value || "finish"
  const positions = { blank: 0, start: 0, two: 2, quarter: Math.round(total / 4), late: Math.round(total * .6), finish: total }
  const labels = { blank: "Blank support", start: "Start", finish: "Finished" }
  phase.replaceChildren(...Object.entries(positions).map(([key, n]) => new Option(labels[key] || n + " / " + total + " colors", key)))
  phase.value = savedPhase
  phase.hidden = cut.hidden = original
  const n = original ? total : positions[savedPhase]
  document.body.dataset.work = work
  const gallery = get("gallery")
  gallery.dataset.layout = layout.value
  gallery.replaceChildren()
  get("premise").textContent = settings === blues
    ? "Vincent van Gogh   ·   Three new studies of the original field’s rolling blue sky."
    : subject.premise
  get("series").hidden = work !== "night"
  get("series").value = settings === blues ? "blue" : "early"
  get("visitor").hidden = work !== "wave"
  get("cypress").hidden = work !== "night"
  get("choices").querySelectorAll(".letter").forEach((button, index) => {
    button.value = settings[index]
  })
  get("credit").textContent = subject.credit
  get("note").textContent = original
    ? "Game capture with every color filled."
    : "The setting stays complete as you change the canvas. Each caption describes a proposed reveal."
  press("works", work)
  press("choices", choice)
  const selected = favorite()
  for (const button of get("choices").children) {
    if (settings.includes(button.value)) button.textContent = button.value.toUpperCase() + (button.value === selected ? " ★" : "")
  }
  for (const letter of choice === "all" ? settings : [choice]) {
    const [file, name, line] = subject[letter]
    const article = document.createElement("article")
    article.className = file
    const heading = document.createElement("div")
    heading.className = "heading"
    const title = document.createElement("h2")
    heading.append(title)
    if (!original) {
      const label = document.createElement("span")
      label.textContent = letter.toUpperCase()
      title.append(label)
      const save = document.createElement("button")
      save.setAttribute("aria-label", "Favorite " + name)
      const chosen = selected === letter
      save.setAttribute("aria-pressed", chosen)
      save.textContent = chosen ? "★" : "☆"
      save.onclick = () => { favorite(letter); draw() }
      heading.append(save)
    }
    title.append(name)
    const caption = document.createElement("p")
    caption.textContent = line
    const pair = document.createElement("div")
    pair.className = "pair"
    article.append(heading, caption, pair)
    for (const format of ["phone", "wide"]) {
      const scene = document.createElement("div")
      scene.className = "scene " + format
      const plate = new Image()
      plate.className = "plate"
      plate.alt = name + " · " + format
      plate.src = "art/" + work + "-" + file + "-" + format + ".webp"
      scene.append(plate)
      if (!original && savedPhase !== "blank") {
        const panel = new Image()
        panel.className = "panel"
        panel.alt = n + " of " + total + " colors"
        panel.src = n === total ? root + "paintings/" + subject.id + "/thumbnail.webp"
          : "panels/" + work + "-" + cut.value + "-" + n + ".webp"
        scene.append(panel)
      }
      if (guides.checked) controls(scene, format === "phone", n, colors)
      pair.append(scene)
    }
    gallery.append(article)
  }
}

function openStudy() {
  const [id, letter, subview] = location.hash.slice(1).split("-")
  const next = id === "wave" ? "wave" : "night"
  if (work !== next) listen(null)
  work = next
  if (work === "wave" || letter === "early" || earlier.includes(letter)) settings = earlier
  else settings = blues
  choice = subview === "original" || letter === "original" ? "original" : settings.includes(letter) ? letter : "all"
  draw()
}
for (const button of get("works").children) button.onclick = () => location.hash = button.value
for (const button of get("choices").children) button.onclick = () => {
  const prefix = work === "night" && settings === earlier && button.value === "original" ? "night-early" : work
  const group = work === "night" && settings === earlier ? "-early" : ""
  location.hash = prefix + (button.value === "all" ? group : "-" + button.value)
}
get("series").onchange = () => location.hash = get("series").value === "early" ? "night-early" : "night-blue"
for (const input of [layout, cut, phase, guides]) input.onchange = draw
window.onhashchange = openStudy
openStudy()
