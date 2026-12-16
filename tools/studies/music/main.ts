import { HOUR, orchestration, passages, stageAt, stages, variationAt, voices, type Mode } from "./arrangement";
import { icon } from "./icons";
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
let mode: Mode = new URLSearchParams(location.search).get("performance") === "debussy" ? "debussy" : "evolving";
let progress = Number(paint.value);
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
  get("guide").hidden = mode !== "debussy";
  get("mix").hidden = mode === "debussy";
  player.set(mode, stageAt(progress));
  mix();
  draw();
}
for (const button of modes) button.onclick = () => select(button.dataset.mode as Mode);

function format(seconds: number) {
  return [Math.floor(seconds / 60), Math.floor(seconds % 60)].map(part => String(part).padStart(2, "0")).join(":");
}
const cues = ([
  [1, "Harp and pizzicato bass"],
  [5, "Violins in octaves"],
  [9, "Open and stopped horns"],
  [22, "Oboe over divided strings"],
  [52, "Flutes join the violins"],
  [70, "Horn leads into the minor ending"],
] as const).map(([bar, title]) => {
  const start = bars[bar - 1]!.start;
  const button = document.createElement("button");
  button.innerHTML = `${icon("play")}<time>${format(start)}</time><span>${title}</span>`;
  button.onclick = () => {
    const target = Math.floor(player.position / CYCLE) * CYCLE + start;
    seekTo(target < HOUR ? target : start);
    if (!player.playing) play.click();
  };
  get("cues").append(button);
  return { button, start };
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
  if (mode === "debussy") {
    const time = position % CYCLE;
    const bar = bars.findLastIndex(entry => entry.start <= time) + 1;
    current.textContent = "Bar " + bar + " of " + bars.length;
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
