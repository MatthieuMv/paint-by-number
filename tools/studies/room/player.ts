import { AUDIO, LIVE_MUSIC } from "../../../src/config/audioConfig";
import type { EnsembleInputs, SampledEnsemble } from "../../../src/audio/sampledEnsemble";

export type Levels = [number, number, number];
export type Ensemble = new (...inputs: EnsembleInputs) => SampledEnsemble<Levels>;
export type Mode = "live" | "painting" | "finale";
export type Tracks = Record<Mode, { title: string; length: number; file: string }>;

async function decode(file: string, context: BaseAudioContext) {
  const response = await fetch(file);
  if (!response.ok) throw new Error(file + " unavailable");
  return context.decodeAudioData(await response.arrayBuffer());
}

export class Player {
  private context = new AudioContext();
  private master = this.context.createGain();
  private ambience = this.context.createGain();
  private buffers?: Record<"live" | "hall" | "ambience", AudioBuffer>;
  private recording?: { mode: "painting" | "finale"; buffer: AudioBuffer };
  private session?: { origin: number; output: GainNode; background: GainNode; orchestra?: SampledEnsemble<Levels>; loops: AudioBufferSourceNode[] };
  private levels: Levels = [0, 0, 0];
  private held = 0;
  mode: Mode = "live";

  constructor(private tracks: Tracks, private Orchestra: Ensemble, private ambienceFile: string) {
    this.master.connect(this.context.destination);
    this.ambience.gain.value = 0;
    this.ambience.connect(this.master);
    window.setInterval(() => {
      if (this.session?.orchestra) this.session.orchestra.schedule(this.clock + LIVE_MUSIC.lookahead);
    }, 60);
  }

  get playing() { return !!this.session; }
  get clock() { return this.session ? this.context.currentTime - this.session.origin : this.held; }
  get length() { return this.tracks[this.mode].length; }
  get position() { return this.clock % this.length; }

  setLevels(levels: Levels) {
    this.levels = levels;
    this.session?.orchestra?.setLevels(levels);
  }

  volume(value: number) {
    this.master.gain.setTargetAtTime(value, this.context.currentTime, .02);
  }

  ambienceEnabled(enabled: boolean) {
    this.ambience.gain.setTargetAtTime(enabled ? AUDIO.ambienceVolume / AUDIO.musicVolume : 0, this.context.currentTime, .15);
  }

  async play() {
    await this.context.resume();
    if (!this.buffers) {
      const decoder = new OfflineAudioContext(2, 1, LIVE_MUSIC.bankRate);
      const [live, hall, ambience] = await Promise.all([
        decode(this.tracks.live.file, decoder), decode("hall.wav", this.context), decode(this.ambienceFile, decoder),
      ]);
      this.buffers = { live, hall, ambience };
    }
    // A long comparison recording can consume more memory than the whole
    // orchestra. Keep just the last one and load it only on request.
    while (this.mode !== "live" && this.recording?.mode !== this.mode) {
      const mode = this.mode;
      this.recording = undefined;
      const buffer = await decode(this.tracks[mode].file, new OfflineAudioContext(2, 1, 24000));
      this.tracks[mode].length = buffer.duration;
      this.recording = { mode, buffer };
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
    let orchestra: SampledEnsemble<Levels> | undefined;
    if (mode === "live") {
      orchestra = new this.Orchestra(context, buffers.live, buffers.hall, output, origin, held);
      orchestra.setLevels(this.levels);
      orchestra.schedule(held + LIVE_MUSIC.lookahead);
    } else loop(this.recording!.buffer, output);
    const background = context.createGain();
    background.gain.setValueAtTime(0, now);
    background.gain.linearRampToValueAtTime(1, now + .08);
    background.connect(this.ambience);
    loop(buffers.ambience, background);
    this.session = { origin, output, orchestra, loops, background };
  }

  pause() {
    if (!this.session) return;
    this.held = this.position;
    const { output, loops, background } = this.session;
    const now = this.context.currentTime;
    for (const bus of [output, background]) {
      const value = bus.gain.value;
      bus.gain.cancelScheduledValues(now);
      bus.gain.setValueAtTime(value, now);
      bus.gain.linearRampToValueAtTime(0, now + .07);
    }
    for (const source of loops) source.stop(now + .08);
    window.setTimeout(() => { output.disconnect(); background.disconnect(); }, 120);
    this.session = undefined;
  }

  seek(time: number, mode = this.mode) {
    const resume = this.playing;
    this.pause();
    this.mode = mode;
    this.held = Math.min(Math.max(0, time), this.length - .01);
    if (resume && (mode === "live" || this.recording?.mode === mode)) this.start();
  }
}
