import { blends, CYCLE, downbeats, stageAt, stages, STARRY_MUSIC, type Blend } from "../../../config/starryMusicConfig";
import live from "./live.json";

export const sections = {
  foundation: "Bass & chords", duo: "String duo", ripples: "Harp & cymbal",
  violins: "Violin lead", winds: "Woodwinds", horns: "Horns",
};
type Section = keyof typeof sections;
const groups = Object.keys(sections) as Section[];
export const colors = ["Viola & cello", "Harp figures", "Strings in dialogue", "Divided strings",
  "Woodwind answers", "Orchestral swell", "Quiet reprise", "Full orchestra"];

// On later passes change the balance at phrase boundaries, with smooth transitions.
// A featured soloist can take over for an entire phrase. Keep both cadences.
const entrances = [1, 13, 22, 32, 40, 52, 61, 71].map(measure => downbeats[measure - 1]!);
export function blendAt(progress: number, position: number): Blend {
  const stage = stageAt(progress);
  const start = stages[stage]!.at;
  const end = stages[stage + 1]?.at ?? 101;
  const fraction = (progress - start) / (end - start);
  const mix = blends[stage]!.map((level, index) =>
    level + fraction * ((blends[stage + 1] ?? blends[stage])![index]! - level)) as Blend;
  const cycle = Math.floor(position / CYCLE);
  if (!cycle || stage === 7) return mix;
  const phrase = entrances.findLastIndex(time => time <= position % CYCLE);
  // Four nonzero steps through five balances give twenty distinct passes.
  const step = 1 + (1 + Math.floor((cycle - 1) / 5)) % 4;
  const turn = (cycle + phrase * step) % 5;
  switch (turn) {
    case 1: // Return to the low strings.
      mix[1] = Math.max(.85, mix[1]);
      mix[2] *= .35; mix[3] *= .28; mix[4] *= .32; mix[5] *= .32;
      break;
    case 2: // Let the harp figures stand out between the sustained notes.
      mix[0] *= .88; mix[2] = Math.min(1, mix[2] + .27); mix[5] *= .45;
      break;
    case 3: // Lighten the accompaniment under the melody.
      mix[0] *= .74; mix[2] *= .52; mix[5] = 0;
      break;
    case 4: // Alternate the leads only where the other voice has the theme.
      if (phrase % 4 < 2) {
        mix[3] = Math.min(1, mix[3] + .28);
      } else {
        mix[4] = Math.min(1, mix[4] + .32);
      }
      mix[1] *= .73;
      break;
  }
  return mix;
}

// The same timing, tuning, bow curves and violin filtering as the fixed take.
// Each gain curve is a sequence of [milliseconds from onset, amplitude].
export const events = live.events;
type ScoreEvent = typeof events[number];

export class Orchestra {
  private buses = new Map<string, GainNode>();
  private seats = new Map<string, AudioNode>();
  private cycle = 0;
  private next = 0;
  private targets: number[] = [];

  constructor(private context: AudioContext, private bank: AudioBuffer, hall: AudioBuffer, output: GainNode,
              private origin: number, start: number) {
    this.cycle = Math.floor(start / CYCLE);
    const sum = context.createBiquadFilter();
    sum.type = "highpass";
    sum.frequency.value = STARRY_MUSIC.bassCutoff;
    sum.Q.value = STARRY_MUSIC.filterQ;
    sum.connect(output);
    for (const group of groups) {
      const node = context.createGain();
      node.gain.value = 0;
      node.connect(sum);
      this.buses.set(group, node);
    }
    const reverb = context.createConvolver();
    reverb.normalize = false;
    reverb.buffer = hall;
    const wet = context.createGain();
    wet.gain.value = STARRY_MUSIC.hallRate / context.sampleRate;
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

  mix(progress: number, position: number, trims?: number[]) {
    const mix = blendAt(progress, position);
    groups.forEach((group, index) => {
      const target = mix[index]! * (trims?.[index] ?? 1);
      const bus = this.buses.get(group)!;
      if (this.targets[index] === undefined) bus.gain.value = target;
      else if (target !== this.targets[index]) bus.gain.setTargetAtTime(target, this.context.currentTime, STARRY_MUSIC.mixSeconds);
      this.targets[index] = target;
    });
  }

  schedule(through: number, track?: (source: AudioBufferSourceNode) => void) {
    while (true) {
      const event = events[this.next]!;
      const time = this.cycle * CYCLE + event.time;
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
    amplitude.connect(this.seat(event));
    if (event.cutoff) {
      const filter = this.context.createBiquadFilter();
      filter.frequency.value = event.cutoff;
      filter.Q.value = STARRY_MUSIC.filterQ;
      source.connect(filter).connect(amplitude);
    } else source.connect(amplitude);

    // Reconstruct the instantaneous level when seeking into a sustained note.
    let previous = 0, level = 0;
    const gain = amplitude.gain;
    for (const point of event.gains) {
      const time = point[0]! / 1000;
      const value = point[1]! * live.gain;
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
