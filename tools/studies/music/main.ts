import { HOUR, isLiveOrchestra, orchestration, passages, stageAt, stages, variationAt, voices, type Mode } from "./arrangement";
import { blendAt, colors, layerBlend, layerParts, layers, layersAt, sections, trioParts, withBass } from "./layers";
import { icon } from "./icons";
import { trioAt, trioBlend } from "../../../src/levels/starry-night/music/arrangement";
import { Player } from "./player";
import { showScene } from "./scene";
import { bars, CYCLE } from "./score";

const get = <Element extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as Element;
const paint = get<HTMLInputElement>("paint");
const seek = get<HTMLInputElement>("seek");
const auto = get<HTMLInputElement>("auto");
const duration = get<HTMLSelectElement>("duration");
const master = get<HTMLInputElement>("volume");
const play = get<HTMLButtonElement>("play");
const modes = document.querySelectorAll<HTMLButtonElement>("[data-mode]");
const player = new Player();
const query = new URLSearchParams(location.search);
const requested = query.get("performance");
let mode: Mode = Array.from(modes).some(button => button.dataset.mode === requested) ? requested as Mode : "trio";
let progress = isLiveOrchestra(mode) ? 0 : Number(paint.value);
const startProgress = Number(query.get("progress") ?? progress);
if (Number.isInteger(startProgress) && startProgress >= 0 && startProgress <= 100) progress = startProgress;
let epoch = 0;
let savedVolume = 76;
const levels = voices.map(() => 1);
const muted = voices.map((): boolean => false);
const dialog = document.querySelector("dialog")!;
for (const element of document.querySelectorAll<HTMLElement>("[data-icon]")) {
  element.innerHTML = icon(element.dataset.icon!);
  element.title = element.ariaLabel!;
}
get("about").onclick = () => dialog.showModal();
get("close").onclick = () => dialog.close();
dialog.onclick = event => { if (event.target === dialog) dialog.close(); };

function fill(input: HTMLInputElement) {
  input.style.setProperty("--value", input.value + "%");
}
function volume() {
  const value = Number(master.value);
  if (value) savedVolume = value;
  fill(master);
  player.volume(value / 100);
  get("mute").innerHTML = icon(value ? "sound" : "muted");
  get("mute").ariaLabel = get("mute").title = value ? "Mute" : "Unmute";
}
master.oninput = volume;
get("mute").onclick = () => {
  master.value = Number(master.value) ? "0" : String(savedVolume);
  volume();
};

const channels = voices.map((voice, index) => {
  const row = document.createElement("div");
  row.className = "channel";
  const name = voice === "wind" ? "Night wind" : voice[0]!.toUpperCase() + voice.slice(1);
  row.innerHTML = `<button></button><label for="${voice}">${name}</label><input id="${voice}" type="range"><output></output>`;
  get("channels").append(row);
  const button = row.querySelector("button")!;
  const slider = row.querySelector("input")!;
  const output = row.querySelector("output")!;
  button.onclick = () => {
    muted[index] = !muted[index];
    if (!muted[index] && !levels[index]) levels[index] = 1;
    mix();
  };
  slider.oninput = () => {
    levels[index] = Number(slider.value) / 100;
    muted[index] = !levels[index];
    mix();
  };
  return { row, name, button, slider, output };
});
function mix() {
  const weights = orchestration(stageAt(progress), mode);
  channels.forEach(({ row, name, button, slider, output }, index) => {
    button.disabled = slider.disabled = !weights[index];
    row.classList.toggle("off", !weights[index] || muted[index]!);
    row.title = weights[index] ? "" : mode === "evolving" ? "Waiting for its entrance" : "Available in Evolving ensemble";
    button.ariaLabel = button.title = (muted[index] ? "Unmute " : "Mute ") + name;
    button.innerHTML = icon(muted[index] ? "muted" : "sound");
    slider.value = String(Math.round(levels[index]! * 100));
    fill(slider);
    output.value = !weights[index] ? "—" : muted[index] ? "Off" : slider.value + "%";
  });
  player.mix(levels, muted);
}
get("restore").onclick = () => {
  levels.fill(1);
  muted.fill(false);
  mix();
};

const compare = get<HTMLButtonElement>("compare");
const resetMix = get<HTMLButtonElement>("resetMix");
function mixerRow([id, name]: [string, string]) {
  const row = document.createElement("div");
  row.className = "channel";
  row.innerHTML = `<button id="part-${id}"></button><label for="level-${id}">${name}</label>
    <input id="level-${id}" type="range"><output></output>
    <button class="revert" id="reset-${id}">${icon("restart")}</button>`;
  const button = row.querySelector("button")!;
  const slider = row.querySelector("input")!;
  const reset = row.querySelector<HTMLButtonElement>(".revert")!;
  reset.ariaLabel = reset.title = "Return " + name + " to painting progress";
  const state = { level: undefined as number | undefined, muted: false };
  button.onclick = () => {
    state.muted = !state.muted;
    liveMix(true);
  };
  slider.oninput = () => {
    state.level = Number(slider.value) / 100;
    state.muted = false;
    liveMix(true);
  };
  reset.onclick = () => {
    state.level = undefined;
    state.muted = false;
    liveMix(true);
    slider.focus();
  };
  return { row, name, button, slider, reset, state, output: row.querySelector("output")! };
}
function createMixer(parts?: string[]) {
  const rows = Object.entries(parts ? layers : sections).map(mixerRow);
  const elements = rows.map(({ row }, index) => {
    if (!parts) return row;
    const wrapper = document.createElement("div");
    wrapper.className = "layer";
    const caption = document.createElement("small");
    caption.textContent = parts[index]!;
    wrapper.append(row, caption);
    return wrapper;
  });
  return { rows, elements, previewDefault: false };
}
const mixers = {
  adaptive: createMixer(),
  layered: createMixer(layerParts),
  trio: createMixer(trioParts),
};
let mixer = isLiveOrchestra(mode) ? mixers[mode] : mixers.adaptive;
compare.onclick = () => {
  mixer.previewDefault = !mixer.previewDefault;
  liveMix(true);
};
resetMix.onclick = () => {
  mixer.previewDefault = false;
  for (const { state } of mixer.rows) {
    state.level = undefined;
    state.muted = false;
  }
  liveMix(true);
};
function liveMix(manual = false) {
  const { rows, previewDefault } = mixer;
  const blend = mode === "trio" ? trioAt(progress) : mode === "layered" ? layersAt(progress) : blendAt(progress);
  const edited = rows.some(({ state }) => state.level !== undefined || state.muted);
  compare.disabled = resetMix.disabled = !edited;
  compare.textContent = previewDefault ? "Hear my mix" : "Hear default";
  get("mixHint").textContent = previewDefault ? "Default mix" : edited ? "Your mix" : "Sliders follow progress";
  rows.forEach(({ row, name, button, slider, reset, state, output }, i) => {
    const fixed = !previewDefault && state.level !== undefined;
    const silent = !previewDefault && state.muted;
    const level = previewDefault ? blend[i]! : state.level ?? blend[i]!;
    blend[i] = silent ? 0 : level;
    row.classList.toggle("off", silent);
    button.disabled = slider.disabled = previewDefault;
    reset.disabled = !fixed && !silent;
    button.ariaLabel = button.title = (silent ? "Unmute " : "Mute ") + name;
    button.innerHTML = icon(silent ? "muted" : "sound");
    slider.value = String(Math.round(level * 100));
    slider.title = fixed ? "Fixed level" : "Follows painting progress";
    slider.setAttribute("aria-valuetext", slider.value + "%, " + (silent ? "muted" : slider.title));
    fill(slider);
    output.value = silent ? "Off" : slider.value + "%";
  });
  const levels = blend.length === 6 ? withBass(blend)
    : mode === "trio" ? trioBlend(blend) : withBass(layerBlend(blend));
  player.setSectionLevels(levels, manual);
}
function panels(guide: boolean) {
  get("guide").hidden = !guide;
  get("orchestra").hidden = !isLiveOrchestra(mode) || guide;
  get("mix").hidden = mode === "debussy" || isLiveOrchestra(mode);
  get("backMix").hidden = !isLiveOrchestra(mode);
  get("download").hidden = isLiveOrchestra(mode);
}
get("passages").onclick = () => panels(true);
get("backMix").onclick = () => panels(false);

const ticks = stages.slice(1,-1).map(stage => {
  const mark = document.createElement("i");
  mark.style.left = stage.at + "%";
  get("ticks").append(mark);
  return { mark, stage };
});
function paintScene(next: number) {
  const changed = stageAt(progress) !== stageAt(next);
  progress = next;
  paint.value = String(Math.floor(progress));
  fill(paint);
  get("percent").textContent = paint.value + "%";
  for (const { mark, stage } of ticks) mark.style.background = stage.at <= progress ? "var(--gold)" : "";
  showScene(progress);
  if (isLiveOrchestra(mode)) {
    liveMix();
    draw();
  }
  if (changed) {
    if (mode === "evolving") player.set(mode, stageAt(progress));
    mix();
  }
}
function beginAuto() {
  epoch = player.position - progress * Number(duration.value) / 100;
}
paint.oninput = () => {
  auto.checked = false;
  paintScene(Number(paint.value));
};
auto.onchange = () => {
  if (auto.checked && progress === 100) paintScene(0);
  beginAuto();
};
duration.onchange = beginAuto;
get("reset").onclick = () => {
  paintScene(0);
  beginAuto();
};
function select(next: Mode) {
  for (const button of modes) button.setAttribute("aria-pressed", String(button.dataset.mode === next));
  mode = next;
  if (isLiveOrchestra(mode)) {
    mixer = mixers[mode];
    get("sections").replaceChildren(...mixer.elements);
    get("mixTitle").textContent = get("backMix").textContent = mode === "adaptive" ? "Live orchestration" : "Three layers";
    liveMix(true);
  }
  panels(mode === "debussy");
  for (const cue of cues) cue.label.textContent = isLiveOrchestra(mode) ? cue.phrase : cue.title;
  player.set(mode, stageAt(progress));
  mix();
  draw();
}
for (const button of modes) button.onclick = () => select(button.dataset.mode as Mode);

function format(seconds: number) {
  return [Math.floor(seconds / 60), Math.floor(seconds % 60)].map(part => String(part).padStart(2, "0")).join(":");
}
const cues = ([
  [1, "Harp and pizzicato bass", "Opening chords"],
  [5, "Violins in octaves", "First statement of the theme"],
  [9, "Open and stopped horns", "Harp and horn responses"],
  [22, "Oboe over divided strings", "Melody over divided strings"],
  [52, "Flutes join the violins", "Return of the theme"],
  [70, "Horn leads into the minor ending", "Turn to the minor ending"],
] as const).map(([bar, title, phrase]) => {
  const start = bars[bar - 1]!.start;
  const button = document.createElement("button");
  button.innerHTML = `${icon("play")}<time>${format(start)}</time><span>${title}</span>`;
  button.onclick = () => {
    const target = Math.floor(player.position / CYCLE) * CYCLE + start;
    seekTo(target < HOUR ? target : start);
    if (!player.playing) play.click();
  };
  get("cues").append(button);
  return { button, start, title, phrase, label: button.querySelector("span")! };
});
const canvas = document.querySelector("canvas")!;
const context = canvas.getContext("2d")!;
function waveform(position: number) {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (!width) return;
  if (canvas.width !== width * 2 || canvas.height !== height * 2) {
    canvas.width = width * 2;
    canvas.height = height * 2;
    context.scale(2, 2);
  }
  context.clearRect(0, 0, width, height);
  const cursor = width * position / HOUR;
  // A score overview, with one group of marks per traversal of the piece.
  for (let x = 0; x < width; x += 4) {
    const seconds = x / width * HOUR;
    const bar = bars.findLast(entry => entry.start <= seconds % CYCLE)!;
    const size = 4 + (height - 6) * (.31 + .17 * bar.melody.length + .16 * Math.cos(x * .15)) * (.63 + .37 * Math.sin(x * 13.1));
    context.fillStyle = x <= cursor ? "#ffda8b" : "#c2cfdfae";
    context.fillRect(x, (height - size) / 2, 2, size);
  }
  context.fillStyle = "#ffda8b";
  context.fillRect(cursor, 1, 2, height - 2);
}
function draw() {
  const position = player.position;
  get("elapsed").textContent = format(position);
  seek.value = String(position);
  seek.setAttribute("aria-valuetext", format(position));
  const current = get("current");
  if (mode === "debussy" || isLiveOrchestra(mode)) {
    const time = position % CYCLE;
    const bar = bars.findLastIndex(entry => entry.start <= time) + 1;
    if (mode === "adaptive") {
      current.textContent = colors[stageAt(progress)] + " · Bar " + bar;
    } else current.textContent = "Bar " + bar + " of " + bars.length;
    const selected = cues.findLast(cue => cue.start <= time);
    for (const cue of cues) cue.button.setAttribute("aria-current", String(cue === selected));
  } else if (mode === "evolving") {
    current.textContent = stageAt(progress) === 7 ? "Full ensemble" : passages[variationAt(position)]!;
  } else {
    current.textContent = mode === "virtual" ? "Sampled piano" : "Solo piano";
  }
  waveform(position);
}
function seekTo(position: number) {
  const target = Math.max(0, Math.min(HOUR, position));
  if (auto.checked) updateProgress(target);
  player.set(mode, stageAt(progress), target);
  draw();
}
seek.oninput = () => seekTo(Number(seek.value));
get("back").onclick = () => seekTo(player.position - 15);
get("forward").onclick = () => seekTo(player.position + 15);
get("restart").onclick = () => {
  if (auto.checked) epoch = 0;
  seekTo(0);
};
function updateProgress(position: number) {
  const percent = Math.max(0, Math.min(100, Math.floor(100 * (position - epoch) / Number(duration.value))));
  if (percent !== progress) paintScene(percent);
}
function showState() {
  play.innerHTML = icon(player.playing ? "pause" : "play");
  play.ariaLabel = play.title = player.playing ? "Pause" : "Play";
}
play.onclick = async () => {
  if (player.playing) {
    player.pause();
    draw();
  } else {
    play.disabled = true;
    const message = get("message");
    message.textContent = "Preparing sound…";
    try {
      await Promise.all([player.unlock(), player.load()]);
      if (player.position >= HOUR) get("restart").click();
      if (!document.hidden) player.set(mode, stageAt(progress), player.position, true);
      message.textContent = "";
    } catch (error) {
      console.error(error);
      message.textContent = "Audio couldn’t load. Press play to retry.";
    } finally { play.disabled = false; }
  }
  showState();
};
document.addEventListener("keydown", event => {
  if (event.code === "Space" && !dialog.open && !event.repeat && !(event.target as HTMLElement).matches("input[type=checkbox],button,select")) {
    event.preventDefault();
    play.click();
  }
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    player.pause();
    showState();
  }
});
window.setInterval(() => {
  if (!player.playing) return;
  if (auto.checked) updateProgress(player.position);
  if (player.position >= HOUR) {
    player.pause();
    showState();
  }
  draw();
}, 125);
window.addEventListener("resize", draw);
volume();
paintScene(progress);
select(mode);
const startBar = bars[Number(query.get("bar")) - 1];
if (startBar) seekTo(startBar.start);
