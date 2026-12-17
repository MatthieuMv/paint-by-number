import { AUDIO, LIVE_MUSIC } from "../../../src/config/audioConfig";
import { duration, Veranda, waveLevels, type WaveLevels } from "../../../src/levels/great-wave/music/veranda";

export const tracks = {
  veranda: { title: "Before the Tea Cools", length: duration, file: "veranda.mp3" },
  shore: { title: "Koto at the shore", length: 277.761, file: "koto-shore.mp3" },
  sakura: { title: "Sakura Sakura", length: 117.073, file: "sakura.mp3" },
};
export type Mode = keyof typeof tracks;

async function decode(file: string, context: BaseAudioContext) {
  const response = await fetch(file);
  if (!response.ok) throw new Error(file + " unavailable");
  return context.decodeAudioData(await response.arrayBuffer());
}

export class Player {
  private context = new AudioContext();
  private master = this.context.createGain();
  private surf = this.context.createGain();
  private buffers?: Record<Mode | "hall" | "surf", AudioBuffer>;
  private session?: { origin: number; output: GainNode; sea: GainNode; orchestra?: Veranda; loops: AudioBufferSourceNode[] };
  private levels = waveLevels(0);
  private held = 0;
  mode: Mode = "veranda";

  constructor() {
    this.master.connect(this.context.destination);
    this.surf.gain.value = 0;
    this.surf.connect(this.master);
    window.setInterval(() => {
      if (this.session?.orchestra) this.session.orchestra.schedule(this.clock + LIVE_MUSIC.lookahead);
    }, 60);
  }

  get playing() { return !!this.session; }
  get clock() { return this.session ? this.context.currentTime - this.session.origin : this.held; }
  get length() { return tracks[this.mode].length; }
  get position() { return this.clock % this.length; }

  setLevels(levels: WaveLevels) {
    this.levels = levels;
    this.session?.orchestra?.setLevels(levels);
  }

  volume(value: number) {
    this.master.gain.setTargetAtTime(value, this.context.currentTime, .02);
  }

  waves(enabled: boolean) {
    this.surf.gain.setTargetAtTime(enabled ? AUDIO.ambienceVolume / AUDIO.musicVolume : 0, this.context.currentTime, .15);
  }

  async play() {
    await this.context.resume();
    if (!this.buffers) {
      const decoder = new OfflineAudioContext(2, 1, LIVE_MUSIC.bankRate);
      const [veranda, hall, shore, sakura, surf] = await Promise.all([
        decode(tracks.veranda.file, decoder), decode("hall.wav", this.context),
        decode(tracks.shore.file, decoder), decode(tracks.sakura.file, decoder), decode("surf.mp3", decoder),
      ]);
      this.buffers = { veranda, hall, shore, sakura, surf };
      tracks.shore.length = shore.duration;
      tracks.sakura.length = sakura.duration;
    }
    if (!document.hidden && !this.playing) this.start();
  }

  private start() {
    const { context, mode, held, buffers } = this;
    if (!buffers) return;
    const now = context.currentTime;
    const origin = now - held;
    const output = context.createGain();
    output.gain.setValueAtTime(0, now);
    output.gain.linearRampToValueAtTime(1, now + .06);
    output.connect(this.master);
    const loops: AudioBufferSourceNode[] = [];
    function loop(buffer: AudioBuffer, node: GainNode) {
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.connect(node);
      source.start(now, held % buffer.duration);
      loops.push(source);
    }
    let orchestra: Veranda | undefined;
    if (mode === "veranda") {
      orchestra = new Veranda(context, buffers.veranda, buffers.hall, output, origin, held);
      orchestra.setLevels(this.levels);
      orchestra.schedule(held + LIVE_MUSIC.lookahead);
    } else loop(buffers[mode], output);
    const sea = context.createGain();
    sea.gain.setValueAtTime(0, now);
    sea.gain.linearRampToValueAtTime(1, now + .08);
    sea.connect(this.surf);
    loop(buffers.surf, sea);
    this.session = { origin, output, orchestra, loops, sea };
  }

  pause() {
    if (!this.session) return;
    this.held = this.position;
    const { output, loops, sea } = this.session;
    const now = this.context.currentTime;
    for (const bus of [output, sea]) {
      const value = bus.gain.value;
      bus.gain.cancelScheduledValues(now);
      bus.gain.setValueAtTime(value, now);
      bus.gain.linearRampToValueAtTime(0, now + .07);
    }
    for (const source of loops) source.stop(now + .08);
    window.setTimeout(() => { output.disconnect(); sea.disconnect(); }, 120);
    this.session = undefined;
  }

  seek(time: number, mode = this.mode) {
    const resume = this.playing;
    this.pause();
    this.mode = mode;
    this.held = Math.min(Math.max(0, time), this.length - .01);
    if (resume) this.start();
  }
}
