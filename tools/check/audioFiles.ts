import { existsSync } from "node:fs";
import { AUDIO } from "../../src/config/audioConfig";
import type { Level } from "../../src/levels/level";
import type { Report } from "./report";

const PIPELINE = `${import.meta.dir}/../pipeline`;
const PUBLIC = `${import.meta.dir}/../../public`;

type Role = "title music" | "painting music" | "finale music" | "ambience" | "chime";

/** Seconds, and loudness in LUFS. Wide limits: they catch mistakes, the ear decides the rest. */
const LIMITS: Record<Role, { seconds: [number, number]; loudness: [number, number]; overlap: number }> = {
  "title music": { seconds: [30, 400], loudness: [-27, -16], overlap: AUDIO.loopOverlap },
  "painting music": { seconds: [120, 600], loudness: [-27, -16], overlap: AUDIO.loopOverlap },
  "finale music": { seconds: [30, 400], loudness: [-25, -14], overlap: AUDIO.loopOverlap },
  ambience: { seconds: [30, 240], loudness: [-45, -26], overlap: AUDIO.ambienceOverlap },
  chime: { seconds: [0.3, 15], loudness: [-32, -12], overlap: 0 },
};
const HIGHEST_PEAK = -0.3;
/** A bend this many times sharper than the sound around it is a click. */
const CLICK_RATIO = 8;
/** Level of the first and last samples above which a cut-off sound would click. Loops are faded in and out by the game. */
const EDGE_LEVEL = 0.06;
const QUIETEST_SEAM = -12;
const LONGEST_SEAM_SILENCE = 2;
/** Share of the sound above 5000 Hz, in decibels: more than this gets tiring. */
const SHARP_HIGHS = -18;

interface Measure {
  file: string;
  seconds: number;
  peak: number;
  clipped: number;
  loudness: number;
  highs: number;
  edge: number;
  seamClick?: number;
  seamLevel?: number;
  seamSilence?: number;
}

/** The Python environment of this copy of the repository, or the one of the copy it was made from. */
export async function findPython(): Promise<string> {
  const shared = (await Bun.$`git -C ${PIPELINE} rev-parse --path-format=absolute --git-common-dir`.text()).trim();
  const places = [`${PIPELINE}/.venv/bin/python`, `${shared}/../tools/pipeline/.venv/bin/python`];
  const found = places.find(existsSync);
  if (!found) throw new Error("No Python environment in tools/pipeline/.venv: see README.md.");
  return found;
}

function faultsOf(role: Role, measure: Measure): string[] {
  const { seconds, loudness } = LIMITS[role];
  const faults: string[] = [];
  const outside = (value: number, [low, high]: [number, number]): boolean => value < low || value > high;
  if (outside(measure.seconds, seconds)) faults.push(`lasts ${measure.seconds.toFixed(1)} s instead of ${seconds.join(" to ")}`);
  if (outside(measure.loudness, loudness)) faults.push(`${measure.loudness} LUFS instead of ${loudness.join(" to ")}`);
  if (measure.peak > HIGHEST_PEAK || measure.clipped > 0) faults.push(`clips (peak ${measure.peak.toFixed(1)} dB, ${measure.clipped} flat samples)`);
  if (role === "chime" && measure.edge > EDGE_LEVEL) faults.push("starts or ends with a click");
  if ((measure.seamClick ?? 0) > CLICK_RATIO) faults.push("clicks at the seam of the loop");
  if ((measure.seamLevel ?? 0) < QUIETEST_SEAM) faults.push(`drops by ${-measure.seamLevel!} dB at the seam of the loop`);
  if ((measure.seamSilence ?? 0) > LONGEST_SEAM_SILENCE) faults.push(`silent for ${measure.seamSilence} s at the seam of the loop`);
  return faults;
}

export async function checkAudio(report: Report, { music, ambience, chimes }: Level): Promise<void> {
  const sounds: [Role, string][] = [
    ["title music", music.menu],
    ["painting music", music.painting],
    ["finale music", music.completion],
    ["ambience", ambience],
    ...Object.values(chimes).map((chime): [Role, string] => ["chime", chime]),
  ];
  const missing = sounds.filter(([, file]) => !existsSync(`${PUBLIC}${file}`));
  report.check("Audio files", missing.map(([role, file]) => `${role} ${file} is missing`), `${sounds.length} files`);
  const present = sounds.filter((sound) => !missing.includes(sound));
  const output = await Bun.$`${await findPython()} ${PIPELINE}/check_audio.py ${present.map(([role, file]) => `${LIMITS[role].overlap}:${PUBLIC}${file}`)}`.text();
  const measures = output.trim().split("\n").map((line) => JSON.parse(line) as Measure);
  present.forEach(([role, file], index) => {
    const measure = measures[index]!;
    report.check(`Sound ${file}`, faultsOf(role, measure), `${role}, ${measure.seconds.toFixed(1)} s, ${measure.loudness} LUFS, peak ${measure.peak.toFixed(1)} dB, highs ${measure.highs.toFixed(0)} dB`);
    if (measure.highs > SHARP_HIGHS) report.advise(`Sound ${file}`, [`sharp: ${measure.highs.toFixed(0)} dB above 5000 Hz`]);
  });
}
