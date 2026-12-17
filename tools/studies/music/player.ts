import { HOUR, isLiveOrchestra, orchestration, perform, voices, type Mode, type Note, type Voice } from "./arrangement";
import { trioAt, trioBlend, type SectionLevels } from "../../../src/levels/starry-night/music/arrangement";
import { Orchestra } from "../../../src/levels/starry-night/music/orchestra";
import { CYCLE } from "./score";

const pitches = {
  piano: [36,38,42,46,48,50,54,58,60,62,66,70,72,74,78,82],
  cello: [36,40,43,47,50,53,57,60,64],
  viola: [55,59,62,65,69,72,76,79],
  harp: [52,55,59,62,65,69,72,76,79,83],
};
const SLOT = 6; // Seconds per sample in each MP3 bank.
const LOOKAHEAD = .22;
const FADE = .18;
type Loop = "original" | "wind" | "debussy";
type Source = keyof typeof pitches | Loop | "orchestra" | "hall";
const resources: Source[] = ["piano", "viola", "cello", "harp", "wind", "original", "debussy", "orchestra", "hall"];

function gain(context: AudioContext, target: AudioNode, value: number) {
  const node = context.createGain();
  node.gain.value = value;
  node.connect(target);
  return node;
}

function room(context: AudioContext, output: AudioNode) {
  const room = context.createConvolver();
  const impulse = context.createBuffer(2, context.sampleRate * 2, context.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = impulse.getChannelData(channel);
    for (let frame = 0; frame < data.length; frame++) {
      data[frame] = (Math.random() * 2 - 1) * Math.exp(-frame * 4 / context.sampleRate);
    }
  }
  room.buffer = impulse;
  room.connect(gain(context, output, .23));
  return room;
}

export class Player {
  private context = new AudioContext();
  private orchestra?: Orchestra;
  private sectionLevels = trioBlend(trioAt(0));
  private master = gain(this.context, this.context.destination, .76);
  private buffers = new Map<Source, AudioBuffer>();
  private reverb = room(this.context, this.master);
  private buses = new Map<Voice, GainNode>();
  private sources = new Set<AudioScheduledSourceNode>();
  private output?: GainNode;
  private origin = 0;
  private held = 0;
  private timer?: number;
  private pending: Note[] = [];
  private nextCycle = 0;
  private stage = 0;
  private mode: Mode = "original";
  private levels = voices.map(() => 1);
  private muted = voices.map(() => false);

  get playing() { return this.timer !== undefined; }
  get position() {
    return this.playing ? Math.min(HOUR, Math.max(0, this.context.currentTime - this.origin)) : this.held;
  }

  async load() {
    await Promise.all(resources.map(async key => {
      if (this.buffers.has(key)) return;
      const response = await fetch(new URL(key === "hall" ? "hall.wav" : key + ".mp3", document.baseURI));
      if (!response.ok) throw new Error("Missing " + key);
      // Keep the instrument bank at its native rate even on 48 kHz devices.
      const decoder = key === "orchestra" ? new OfflineAudioContext(2, 1, 32000) : this.context;
      this.buffers.set(key, await decoder.decodeAudioData(await response.arrayBuffer()));
    }));
  }

  unlock() { return this.context.resume(); }
  volume(value: number) { this.master.gain.setTargetAtTime(value, this.context.currentTime, .02); }

  mix(levels: number[], muted: boolean[]) {
    this.levels = levels;
    this.muted = muted;
    const weights = orchestration(this.stage, this.mode);
    voices.forEach((voice, index) => {
      const amplitude = muted[index] ? 0 : weights[index]! * levels[index]!;
      this.buses.get(voice)?.gain.setTargetAtTime(amplitude, this.context.currentTime, .035);
    });
  }

  setSectionLevels(levels: SectionLevels, manual: boolean) {
    this.sectionLevels = levels;
    this.orchestra?.setLevels(levels, manual ? .06 : undefined);
  }

  private track(source: AudioScheduledSourceNode) {
    this.sources.add(source);
    source.onended = () => this.sources.delete(source);
  }

  private loop(key: Loop, target: AudioNode, volume: number) {
    const sound = this.context.createBufferSource();
    sound.buffer = this.buffers.get(key)!;
    sound.loop = true;
    sound.connect(gain(this.context, target, volume));
    this.track(sound);
    const length = key === "wind" ? sound.buffer.duration : CYCLE;
    sound.playbackRate.value = sound.buffer.duration / length;
    sound.start(this.origin + this.held, (this.held % length) * sound.playbackRate.value);
  }

  private note({ time, pitch, voice, duration, level }: Note) {
    const now = this.context.currentTime;
    const late = Math.max(0, now - (time + this.origin));
    const when = Math.max(now, time + this.origin);
    const bowed = voice === "cello" || voice === "viola";
    const release = bowed ? .64 : .43;
    if (late >= duration) return;
    const amplitude = gain(this.context, this.buses.get(voice)!, 0);
    const envelope = amplitude.gain;
    envelope.setValueAtTime(0, when);
    envelope.linearRampToValueAtTime(level, when + Math.min((duration - late) / 2, bowed ? .34 : late ? .028 : .003));
    const end = when + duration - late;
    envelope.setValueAtTime(level, end);
    envelope.exponentialRampToValueAtTime(.0001, end + release);
    if (voice === "celesta") {
      const tone = this.context.createOscillator();
      tone.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
      const decay = gain(this.context, amplitude, .21 * Math.exp(-late * 4));
      decay.gain.setTargetAtTime(0, when, .27);
      tone.connect(decay);
      tone.start(when);
      tone.stop(end + release);
      this.track(tone);
      return;
    }
    const root = pitches[voice].reduce((best, sample) => Math.abs(sample - pitch) < Math.abs(best - pitch) ? sample : best);
    const speed = 2 ** ((pitch - root) / 12);
    const source = this.context.createBufferSource();
    source.buffer = this.buffers.get(voice)!;
    source.playbackRate.value = speed;
    source.connect(amplitude);
    const offset = pitches[voice].indexOf(root) * SLOT + late * speed;
    const available = SLOT / speed - late;
    if (available <= 0) return;
    source.start(when, offset);
    source.stop(when + Math.min(available, duration - late + release));
    this.track(source);
  }

  private schedule() {
    if (this.mode === "original" || this.mode === "debussy") return;
    const through = this.position + LOOKAHEAD;
    if (this.orchestra) {
      this.orchestra.schedule(through, source => this.track(source));
      return;
    }
    if (this.nextCycle * CYCLE <= through) {
      this.pending.push(...perform(this.nextCycle++, this.stage, this.mode === "evolving"));
    }
    while (this.pending.length && this.pending[0]!.time <= through) this.note(this.pending.shift()!);
  }

  pause() {
    if (!this.playing) return;
    this.held = this.position;
    window.clearInterval(this.timer);
    this.timer = undefined;
    const now = this.context.currentTime;
    const value = this.output!.gain.value;
    this.output!.gain.cancelScheduledValues(now);
    this.output!.gain.setValueAtTime(value, now);
    this.output!.gain.linearRampToValueAtTime(0, now + FADE);
    // Do not extend an existing stop time past a sample bank boundary.
    for (const source of this.sources) {
      if (source instanceof AudioBufferSourceNode && source.loop) source.stop(now + FADE);
    }
    this.orchestra = undefined;
    this.sources.clear();
    const previous = this.output!;
    window.setTimeout(() => previous.disconnect(), FADE * 1000 + 80);
  }

  set(mode: Mode, stage: number, position?: number, playing = this.playing) {
    // Switching live mixes can keep the sounding notes and their reverb.
    if (position === undefined && this.orchestra && isLiveOrchestra(mode)) {
      this.mode = mode;
      this.stage = stage;
      return;
    }
    position ??= this.position;
    this.pause();
    this.mode = mode;
    this.stage = stage;
    this.held = position;
    if (!playing) return;
    const now = this.context.currentTime;
    this.output = gain(this.context, this.master, 0);
    const live = mode === "virtual" || mode === "evolving";
    if (live) this.output.connect(this.reverb);
    this.output.gain.setValueAtTime(0, now);
    this.output.gain.linearRampToValueAtTime(live ? .82 : 1, now + ((mode === "debussy" || isLiveOrchestra(mode)) && !position ? .01 : FADE));
    for (const voice of voices) this.buses.set(voice, gain(this.context, this.output, 0));
    this.mix(this.levels, this.muted);
    this.origin = now - position;
    if (isLiveOrchestra(mode)) {
      this.orchestra = new Orchestra(this.context, this.buffers.get("orchestra")!, this.buffers.get("hall")!, this.output, this.origin, position);
      this.orchestra.setLevels(this.sectionLevels);
    }
    if (mode === "original") this.loop("original", this.buses.get("piano")!, .9);
    if (mode === "debussy") this.loop("debussy", this.output, 1);
    if (mode === "evolving") this.loop("wind", this.buses.get("wind")!, .49);
    this.pending = [];
    this.nextCycle = Math.floor(position / CYCLE);
    this.timer = window.setInterval(() => this.schedule(), 55);
    this.schedule();
  }
}
