import { cues, duration, events, waveLevels } from "../../../src/levels/great-wave/music/veranda";
import { icon } from "../music/icons";
import { createMixer } from "../music/mixer";
import { Player, tracks, type Mode } from "./player";
import { scene } from "./scene";

const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const format = (seconds: number) => [Math.floor(seconds / 60), Math.floor(seconds % 60)]
  .map(value => String(value).padStart(2, "0")).join(":");
const options = new URLSearchParams(location.search);
const player = new Player();
const play = get<HTMLButtonElement>("play");
const seek = get<HTMLInputElement>("seek");
const auto = get<HTMLInputElement>("auto");
const paint = get<HTMLInputElement>("paint");
const speed = get<HTMLSelectElement>("duration");
const modes = document.querySelectorAll<HTMLButtonElement>("[data-mode]");
const volume = get<HTMLInputElement>("volume");
let muted = false;
let progress = 0;
let last = 0;

for (const el of document.querySelectorAll<HTMLElement>("[data-icon]")) el.innerHTML = icon(el.dataset.icon!);
const mixer = createMixer({ koto: "Koto", strings: "Strings", flute: "Flute" }, mix,
  ["Plucked melody and low answers", "Cello and viola", "Countermelody above the koto"]);
mixer.mount();

function mix() {
  const levels = waveLevels(progress);
  mixer.apply(levels);
  player.setLevels(levels);
}

function setProgress(value: number) {
  progress = Math.min(100, Math.max(0, value));
  paint.value = String(progress);
  get("percent").textContent = progress + "%";
  paint.style.setProperty("--value", progress + "%");
  scene(progress);
  mix();
}

function manual(value: number) {
  auto.checked = false;
  setProgress(value);
}
paint.oninput = () => manual(paint.valueAsNumber);
get("reset").onclick = () => manual(0);
let exact = 0;
auto.onchange = () => {
  if (!auto.checked) return;
  if (progress === 100) setProgress(0);
  exact = progress;
  last = player.clock;
  if (!player.playing) play.click();
};

function updateVolume() {
  volume.style.setProperty("--value", volume.value + "%");
  const off = muted || !volume.valueAsNumber;
  get("mute").innerHTML = icon(off ? "muted" : "sound");
  get("mute").ariaLabel = off ? "Unmute" : "Mute";
  player.volume(off ? 0 : volume.valueAsNumber / 100);
}
get("mute").onclick = () => {
  if (!volume.valueAsNumber) { volume.value = "76"; muted = false; }
  else muted = !muted;
  updateVolume();
};
volume.oninput = () => { muted = false; updateVolume(); };
updateVolume();
const surf = get("surf");
surf.onclick = () => {
  const on = surf.ariaPressed !== "true";
  surf.ariaPressed = String(on);
  player.waves(on);
};

function playback() {
  play.innerHTML = icon(player.playing ? "pause" : "play");
  play.ariaLabel = player.playing ? "Pause" : "Play";
  last = player.clock;
}
play.onclick = async () => {
  if (player.playing) player.pause();
  else {
    play.disabled = true;
    get("message").textContent = "Loading music…";
    try {
      await player.play();
      get("message").textContent = "";
    } catch (error) {
      console.error(error);
      get("message").textContent = "Music unavailable. Press play to retry.";
    }
    play.disabled = false;
  }
  playback();
};
document.onvisibilitychange = () => { if (document.hidden && player.playing) play.click(); };
document.onkeydown = event => {
  if (event.code === "Space" && event.target === document.body) {
    event.preventDefault();
    play.click();
  }
};
const dialog = document.querySelector("dialog")!;
get("about").onclick = () => dialog.showModal();
get("close").onclick = () => dialog.close();

function guide(show: boolean) {
  get("guide").hidden = !show;
  get("orchestra").hidden = show;
}
function move(time: number, mode = player.mode) {
  player.seek(time, mode);
  last = player.clock;
  seek.max = String(player.length);
  get("length").textContent = format(Math.round(player.length));
  document.querySelector(".piece")!.textContent = tracks[mode].title;
  for (const el of modes) el.ariaPressed = String(el.dataset.mode === mode);
  guide(mode !== "veranda");
  draw();
}
function select(mode: Mode) {
  move(player.position / player.length * tracks[mode].length, mode);
}
for (const el of modes) el.onclick = () => select(el.dataset.mode as Mode);
get("jump").onclick = () => guide(true);
get("backMix").onclick = () => select("veranda");
get("back").onclick = () => move(player.position - 15);
get("forward").onclick = () => move((player.position + 15) % player.length);
get("restart").onclick = () => move(0);
seek.oninput = () => move(seek.valueAsNumber);

const buttons = cues.map(({ time, name }) => ["phrases", "cues"].map(id => {
  const button = document.createElement("button");
  button.innerHTML = (id === "cues" ? icon("play") : "") + "<time>" + format(time) + "</time>" + name;
  button.onclick = () => {
    move(time, "veranda");
    if (!player.playing) play.click();
  };
  get(id).append(button);
  return button;
}));

const canvas = document.querySelector("canvas")!;
const ctx = canvas.getContext("2d")!;
// Show note density along the new score. Recordings get a plain time ruler.
const density = new Float32Array(180);
for (const note of events) {
  const i = Math.floor(note.time / duration * density.length);
  density[i] = density[i]! + Math.max(...note.gains.map(point => point[1]!));
}
const peak = Math.max(...density);
function draw() {
  const time = player.position;
  const live = player.mode === "veranda";
  const cue = live ? cues.findLastIndex(cue => cue.time <= time) : -1;
  get("elapsed").textContent = format(time);
  get("current").textContent = cues[cue]?.name ?? tracks[player.mode].title;
  seek.value = String(time);
  seek.setAttribute("aria-valuetext", format(time));
  buttons.forEach((pair, i) => pair.forEach(button => button.ariaCurrent = String(i === cue)));
  const width = canvas.clientWidth * 2;
  const height = canvas.clientHeight * 2;
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  ctx.clearRect(0, 0, width, height);
  const cursor = width * time / player.length;
  for (let x = 0; x < width; x += 8) {
    const value = density[Math.floor(x / width * density.length)]! / peak;
    const size = live ? 6 + (height - 10) * Math.sqrt(value) : x % 80 ? 15 : 30;
    ctx.fillStyle = x <= cursor ? "#ffce90" : "#c2cfdfae";
    ctx.fillRect(x, (height - size) / 2, 4, size);
  }
  ctx.fillStyle = "#ffce90";
  ctx.fillRect(cursor, 1, 4, height - 2);
}

window.onresize = draw;
setProgress(Math.round(Number(options.get("progress")) || 0));
move(cues[Number(options.get("cue")) - 1]?.time ?? 0);
window.setInterval(() => {
  if (!player.playing) return;
  const clock = player.clock;
  if (auto.checked) {
    exact += 100 * (clock - last) / (Number(speed.value) || duration);
    if (Math.floor(exact) !== progress) setProgress(Math.floor(exact));
    if (exact >= 100) auto.checked = false;
  }
  last = clock;
  draw();
}, 80);
