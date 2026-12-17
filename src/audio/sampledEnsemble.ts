import { LIVE_MUSIC } from "../config/audioConfig";

export interface ScoreEvent {
  time: number;
  group: string;
  speed: number;
  pan: number;
  offset: number;
  cutoff?: number;
  /** [Milliseconds from onset, amplitude] pairs. */
  gains: number[][];
}

interface SampledScore {
  events: ScoreEvent[];
  gain: number;
  duration: number;
  groups: readonly string[];
  room: number;
}

export type EnsembleInputs = [context: BaseAudioContext, bank: AudioBuffer, hall: AudioBuffer,
  output: GainNode, origin: number, start: number];

/** One stereo bank, one shared room, and a gain bus for each musical part. */
export abstract class SampledEnsemble<Levels extends readonly number[]> {
  private buses = new Map<string, GainNode>();
  private seats = new Map<string, AudioNode>();
  private cycle = 0;
  private next = 0;
  private targets: number[] = [];

  constructor(private context: BaseAudioContext, private bank: AudioBuffer, hall: AudioBuffer, output: GainNode,
              private origin: number, start: number, private score: SampledScore) {
    this.cycle = Math.floor(start / score.duration);
    const sum = context.createBiquadFilter();
    sum.type = "highpass";
    sum.frequency.value = LIVE_MUSIC.bassCutoff;
    sum.Q.value = LIVE_MUSIC.filterQ;
    sum.connect(output);
    for (const group of score.groups) {
      const node = context.createGain();
      node.gain.value = 0;
      node.connect(sum);
      this.buses.set(group, node);
    }
    const reverb = context.createConvolver();
    reverb.normalize = false;
    reverb.buffer = hall;
    const wet = context.createGain();
    wet.gain.value = score.room * LIVE_MUSIC.hallRate / context.sampleRate;
    // Feed the same 67/33 stereo blend into the room as the offline render.
    const diffuse = context.createGain();
    diffuse.channelCount = 1;
    diffuse.channelCountMode = "explicit";
    diffuse.gain.value = .66;
    const direct = context.createGain();
    direct.gain.value = .34;
    sum.connect(diffuse).connect(reverb);
    sum.connect(direct).connect(reverb);
    reverb.connect(wet).connect(output);
  }

  // Preserve the stereo image of the section recordings when seating them.
  private seat(event: ScoreEvent) {
    const key = event.group + event.pan;
    const current = this.seats.get(key);
    if (current) return current;
    const split = this.context.createChannelSplitter(2);
    const stereo = this.context.createChannelMerger(2);
    for (const channel of [0, 1]) {
      const side = this.context.createGain();
      side.gain.value = Math.sqrt(1 + (channel ? event.pan : -event.pan));
      split.connect(side, channel);
      side.connect(stereo, 0, channel);
    }
    stereo.connect(this.buses.get(event.group)!);
    this.seats.set(key, split);
    return split;
  }

  abstract mix(progress: number): void;

  setLevels(levels: Levels, seconds = LIVE_MUSIC.mixSeconds) {
    this.score.groups.forEach((group, index) => {
      const target = levels[index]!;
      const bus = this.buses.get(group)!;
      if (this.targets[index] === undefined) bus.gain.value = target;
      else if (target !== this.targets[index]) bus.gain.setTargetAtTime(target, this.context.currentTime, seconds);
      this.targets[index] = target;
    });
  }

  schedule(through: number, track?: (source: AudioBufferSourceNode) => void) {
    const { events, duration } = this.score;
    while (true) {
      const event = events[this.next]!;
      const time = this.cycle * duration + event.time;
      if (time > through) return;
      const start = Math.max(time + this.origin, this.context.currentTime);
      const late = start - (time + this.origin);
      const end = event.gains.at(-1)![0]! / 1000;
      if (end > late) {
        const source = this.play(event, start, late, end);
        track?.(source);
      }
      if (++this.next === events.length) {
        this.next = 0;
        this.cycle++;
      }
    }
  }

  private play(event: ScoreEvent, start: number, late: number, end: number) {
    const source = this.context.createBufferSource();
    source.buffer = this.bank;
    source.playbackRate.value = event.speed;
    const amplitude = this.context.createGain();
    // A source can start one sample before its first gain event when the
    // audio clock rounds a fractional frame. Never expose the raw bank.
    amplitude.gain.value = 0;
    amplitude.connect(this.seat(event));
    if (event.cutoff) {
      const filter = this.context.createBiquadFilter();
      filter.frequency.value = event.cutoff;
      filter.Q.value = LIVE_MUSIC.filterQ;
      source.connect(filter).connect(amplitude);
    } else source.connect(amplitude);

    // Reconstruct the instantaneous level when seeking into a sustained note.
    let previous = 0, level = 0;
    const gain = amplitude.gain;
    for (const point of event.gains) {
      const time = point[0]! / 1000;
      const value = point[1]! * this.score.gain;
      if (time > late) {
        if (previous <= late) {
          gain.setValueAtTime(level + (value - level) * (late - previous) / (time - previous), start);
        }
        gain.linearRampToValueAtTime(value, start + time - late);
      }
      previous = time;
      level = value;
    }
    source.start(start, event.offset + late * event.speed);
    source.stop(start + end - late);
    return source;
  }
}
