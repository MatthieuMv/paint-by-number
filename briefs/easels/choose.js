const main = document.querySelector("main")
const painter = document.querySelector("#painter")
const layout = document.querySelector("#layout")
const panel = document.querySelector("#panel")
const works = document.querySelector("#works")
const tabs = document.querySelectorAll(".tabs button")
const letters = ["A", "B", "C"]
const paintings = {
  studio: {
    id: "girl-with-a-pearl-earring", source: "../vermeer-v2/paint-", step: 11, width: 30.78,
    titles: ["The oak stand", "Ebony and brass", "The velvet rest"],
  },
  tripod: {
    id: "mona-lisa", source: "../mona-lisa-v2/loggia/panels/cosy-", step: 11, width: 24.15,
    titles: ["The walnut easel", "The screw lift", "The pulleys"],
  },
  suspended: {
    id: "the-kiss", source: "../the-kiss-v2/meadow/panels/cosy-", step: 13, width: 36.3,
    titles: ["The hanging meadow", "The olive bough", "Ribbons of gold"],
  },
  box: {
    id: "autumn", source: "../autumn-v2/vintage/panels/cosy-", step: 11, width: 29.79,
    titles: ["The paint box", "The wine barrel", "The old vine"],
  },
}

const key = "allegory.easel-studies"
const selections = { studio: "A", tripod: "B", suspended: "A", box: "C" }
const favorites = { ...selections }
try {
  const saved = JSON.parse(localStorage.getItem(key))
  for (const id of Object.keys(paintings)) {
    if (saved?.[id] === null || letters.includes(saved?.[id])) favorites[id] = saved[id]
  }
} catch {
  // Comparisons still work in browsers with storage disabled.
}

function showPicks() {
  const current = favorites[painter.value]
  for (const button of works.querySelectorAll(".pick")) {
    const letter = button.dataset.letter
    const chosen = current === letter
    button.setAttribute("aria-pressed", String(chosen))
    button.textContent = chosen ? "✓ Picked " + letter : "Choose " + letter
  }
  document.querySelector("#picks").textContent = Array.from(painter.options,
    option => option.text + " " + (favorites[option.value] || "–")).join("  ·  ")
}

function choose(letter) {
  if (favorites[painter.value] === letter) favorites[painter.value] = null
  else favorites[painter.value] = letter
  showPicks()
  try {
    localStorage.setItem(key, JSON.stringify(favorites))
  } catch {
    document.querySelector("footer span").textContent = "Your choices are available until you leave this page."
  }
}

function showTab(tab) {
  main.dataset.tab = tab
  for (const button of tabs) button.setAttribute("aria-pressed", String(button.dataset.tab === tab))
  for (const article of works.children) article.hidden = tab !== "all" && tab !== article.dataset.letter
  window.scrollTo(0, 0)
}

function showPanel() {
  const {id, source, step} = paintings[painter.value]
  const url = panel.value === "finished" ? "../../public/paintings/" + id + "/thumbnail.webp" :
    source + (panel.value === "partial" ? step : 0) + ".webp"
  for (const image of works.querySelectorAll("img")) image.src = url
}

function showPainting(tab) {
  const design = painter.value
  const {titles, width} = paintings[design]
  main.style.setProperty("--wide-panel", width + "%")
  main.classList.toggle("harvest", design === "box")
  works.replaceChildren()
  for (const [i, title] of titles.entries()) {
    const letter = letters[i]
    const study = design + (i ? "-" + letter.toLowerCase() : "")
    const article = document.createElement("article")
    article.className = "choice"
    article.dataset.letter = letter
    article.innerHTML = '<div class="title"><h2></h2><button class="pick"></button></div><div class="pair"></div>'
    article.querySelector("h2").textContent = letter + " · " + title
    const button = article.querySelector("button")
    button.dataset.letter = letter
    button.onclick = () => choose(letter)
    const revised = study === "box-c"
    function setBackground(name) {
      for (const format of ["phone", "wide"]) {
        article.querySelector("." + format).style.backgroundImage = "url(painted/" + name + "-" + format + ".webp)"
      }
    }
    if (revised) {
      const earlier = document.createElement("button")
      earlier.textContent = "See original"
      earlier.className = "earlier"
      earlier.setAttribute("aria-pressed", "false")
      earlier.onclick = () => {
        const original = earlier.getAttribute("aria-pressed") === "false"
        setBackground(original ? study : study + "-front")
        earlier.setAttribute("aria-pressed", String(original))
        earlier.textContent = original ? "See revision" : "See original"
        button.disabled = original
      }
      button.before(earlier)
    }
    for (const format of ["phone", "wide"]) {
      const scene = document.createElement("div")
      scene.className = "scene " + format
      const image = new Image()
      image.alt = painter.selectedOptions[0].text + " · " + title + " · " + format
      scene.append(image)
      article.querySelector(".pair").append(scene)
    }
    setBackground(revised ? study + "-front" : study)
    works.append(article)
  }
  showPanel()
  showTab(tab || favorites[design] || "all")
  showPicks()
}

for (const button of tabs) button.onclick = () => showTab(button.dataset.tab)
painter.onchange = () => {
  history.replaceState(null, "", "#" + painter.value)
  showPainting()
}
layout.onchange = () => {
  main.dataset.layout = layout.value
  window.scrollTo(0, 0)
}
panel.onchange = showPanel
const [initial, variant] = location.hash.slice(1).split("-")
if (Object.hasOwn(paintings, initial)) painter.value = initial
showPainting(letters.find(letter => letter.toLowerCase() === variant))
