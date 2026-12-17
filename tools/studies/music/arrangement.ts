import { ELEMENT_ORDER, type Reward } from "../../../src/levels/starry-night/elements";
import { bars, CYCLE } from "./score";

type LiveOrchestra = "adaptive" | "layered" | "trio";
export type Mode = "original" | "virtual" | "evolving" | "debussy" | LiveOrchestra;

export function isLiveOrchestra(mode: string | null): mode is LiveOrchestra {
  return mode === "adaptive" || mode === "layered" || mode === "trio";
}

export const voices = ["piano", "cello", "viola", "harp", "celesta", "wind"] as const;
export type Voice = typeof voices[number];
export type Note = { voice: Exclude<Voice, "wind">; pitch: number; time: number; duration: number; level: number };
export const HOUR = 3600;

const stage = (reward: Reward, name: string) => ({
  at: Math.ceil(100 * (1 + ELEMENT_ORDER.indexOf(reward)) / ELEMENT_ORDER.length), name,
});
export const stages = [
  { at: 0, name: "Lantern light" }, stage("eveningStar", "Evening star"), stage("village", "The village"),
  stage("sapling", "The cypress"), stage("spiral", "The spiral"), stage("steeple", "The steeple"),
  stage("gust", "A last gust"), stage("moonlight", "Moonlight"),
];
export function stageAt(progress: number) {
  return stages.findLastIndex(({ at }) => at <= progress);
}

export const passages = ["Piano theme", "Broken chords", "Distant echoes", "Lower register", "Night air", "Countermelody"];
// Shift the orchestration between phrases and across returns of the same theme.
export function variationAt(seconds: number) {
  const cycle = Math.floor(seconds / CYCLE);
  const measure = bars.findLastIndex(bar => bar.start <= seconds % CYCLE);
  const section = [0, 12, 21, 31, 39, 51, 60, 70].findLastIndex(start => start <= measure);
  return (cycle + [0, 1, 2, 5, 4, 3, 5, 1][section]! + Math.floor(cycle / 6) * section) % passages.length;
}

export function orchestration(stage: number, mode: Mode) {
  if (mode === "debussy" || isLiveOrchestra(mode)) return voices.map(() => 0);
  if (mode !== "evolving") return [1, 0, 0, 0, 0, 0];
  return [
    [.8, 0, 0, 0, 0, 1], [1, 0, 0, 0, 0, .85], [.95, .85, 0, 0, 0, .8],
    [.9, .92, .76, 0, 0, .75], [.84, .88, .8, 1, 0, .75], [.8, .97, .9, 1, 1, .7],
    [.45, .22, 0, .45, .45, 1], [.95, 1, 1, 1, 1, .6],
  ][stage]!;
}

export function perform(cycle: number, stage: number, evolving: boolean) {
  const notes: Note[] = [];
  for (const [index, bar] of bars.entries()) {
    const { number, bass, chord, melody, seconds } = bar;
    const start = bar.start + cycle * CYCLE;
    const variation = evolving ? variationAt(start + .01) : 0;
    const beat = seconds / 3;
    const close = number >= 37;
    const quiet = evolving && (stage === 0 || stage === 6);
    const breath = variation === 4 && stage !== 7;
    // Leave space for the field, then reintroduce the bass before the full theme.
    if (breath && (number < 4 || (cycle % 2 && number < 8))) continue;
    const rubato = Math.sin(index * 2.37 + cycle) * .017;
    const strength = (.92 + .09 * Math.sin(index * .62) + .05 * Math.cos(index * 1.81)) * (breath ? .65 : 1);
    function play(voice: Note["voice"], pitch: number, delay: number, length: number, level: number) {
      notes.push({ voice, pitch, time: start + delay, duration: length, level: strength * level });
    }
    const broken = variation === 1 || variation === 5;
    const echo = variation === 2;
    if (!quiet || index % 2 === 0) play("piano", bass, 0, seconds, quiet ? .26 : .43);
    if (!quiet && !breath && !(echo && number % 2)) {
      chord.forEach((pitch, position) => {
        const delay = close ? position * .018 : beat + rubato + position * (broken ? beat * .38 : .012);
        play("piano", pitch, delay, seconds - delay, broken ? .32 : .245);
      });
      if (number === 36) [52, 59, 62, 67].forEach(pitch => play("piano", pitch, beat * 2, beat, .22));
    } else if (index % 2 === 1) {
      play("piano", chord.at(-1)!, beat, seconds, .32);
    }
    melody.forEach((pitch, position) => {
      if (!pitch || (quiet && position === 1)) return;
      const delay = position * beat + .026 + rubato;
      const duration = position === melody.length - 1 ? seconds - delay : beat * 1.08;
      const held = number === 8 || number === 18 || number === 24 || number === 29;
      const lower = variation === 3 || (quiet && stage === 0);
      play("piano", lower ? pitch - 12 : pitch, delay, held ? 4.4 : duration, quiet ? .34 : .57 + .055 * position);
      if (echo && !quiet) play("piano", pitch - 12, delay + beat * .51, beat, .19);
      if (evolving && (position === 0 || number % 2 === 0)) play("celesta", pitch + 12, delay + .09, 1.6, .18);
    });
    if (!evolving) continue;
    // Answer the melody with a moving inner line on later passes. Let the
    // soloists take turns, even when the player holds a stage for an hour.
    if (variation === 5 && stage >= 3 && !close) {
      const turn = (cycle + index) % chord.length;
      play("viola", chord[turn]!, beat * .88, beat * .92, .23);
      play("viola", chord[(turn + 1) % chord.length]!, beat * 1.94, beat, .2);
    }
    if (stage === 7 || (!breath && variation !== 1) || index % 2 === 0) play("cello", bass + (variation === 3 ? 12 : 0), 0, seconds * .87, .31);
    const middle = chord[Math.floor(chord.length / 2)]!;
    if (variation !== 5 && (variation !== 2 || number % 2)) {
      play("viola", middle, beat * .48, seconds * .74, .235);
      if (stage === 7) play("viola", chord.at(-1)!, beat * 1.62, beat * 1.26, .18);
    }
    if (stage === 7 || (!breath && (!quiet || index % 2) && (variation !== 3 || index % 3 === 0))) {
      const pattern = (cycle + index) % 2 ? [...chord].reverse() : chord;
      pattern.forEach((pitch, position) => play("harp", pitch + 12, beat * (.35 + position * .46), 1.7, .245));
      if (!melody.length && index % 2 === 0) play("celesta", middle + 24, beat * 1.8, 2, .14);
    }
  }
  return notes.sort((first, second) => first.time - second.time);
}
