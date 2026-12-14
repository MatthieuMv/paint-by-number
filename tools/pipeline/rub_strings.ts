/**
 * The inner loop of `viola_organista.py`: one sample after the other, which Python does a hundred times slower.
 * Reads on its input, as 32-bit numbers: string count, sample count, then for each string its two lengths, its pole and its loss,
 * then its wheel speeds, pressures, grit and lengths over time. Writes the movement at the bridge of each string.
 */
const LONGEST_PERIOD = 2048;
/** Share of the wave that comes back from the far end. */
const NECK_REFLECTION = 0.998;
const STRONGEST_HOLD = 0.98;

const input = new Float32Array(await Bun.stdin.arrayBuffer());
const stringCount = input[0]!;
const sampleCount = input[1]!;
const output = new Float32Array(stringCount * sampleCount);
let cursor = 2;

for (let string = 0; string < stringCount; string++) {
  const [bridgeSide, neckSide, pole, loss] = input.subarray(cursor, cursor + 4) as unknown as [number, number, number, number];
  cursor += 4;
  const speeds = input.subarray(cursor, (cursor += sampleCount));
  const pressures = input.subarray(cursor, (cursor += sampleCount));
  const grits = input.subarray(cursor, (cursor += sampleCount));
  const bends = input.subarray(cursor, (cursor += sampleCount));
  const result = output.subarray(string * sampleCount, (string + 1) * sampleCount);
  const bridgeLine = new Float64Array(LONGEST_PERIOD);
  const neckLine = new Float64Array(LONGEST_PERIOD);
  const bridgeWhole = Math.floor(bridgeSide);
  const bridgePart = bridgeSide - bridgeWhole;
  const mask = LONGEST_PERIOD - 1;
  let low = 0;
  for (let moment = 0; moment < sampleCount; moment++) {
    const fromBridge = bridgeLine[(moment - bridgeWhole) & mask]! * (1 - bridgePart) + bridgeLine[(moment - bridgeWhole - 1) & mask]! * bridgePart;
    // A finger that leans on the key stretches the string.
    const neckLength = neckSide * bends[moment]!;
    const neckWhole = Math.floor(neckLength);
    const neckPart = neckLength - neckWhole;
    const fromNeck = neckLine[(moment - neckWhole) & mask]! * (1 - neckPart) + neckLine[(moment - neckWhole - 1) & mask]! * neckPart;
    low += (1 - pole) * (fromBridge - low);
    const atBridge = -loss * low;
    const atNeck = -NECK_REFLECTION * fromNeck;
    const slip = speeds[moment]! - (atBridge + atNeck);
    // Rosin: it holds the string while both move together, and lets go when they do not.
    const grip = (Math.abs(slip * pressures[moment]!) + 0.75) ** 4;
    const push = slip * Math.min(1 / grip, STRONGEST_HOLD) * (1 + grits[moment]!);
    neckLine[moment & mask] = atBridge + push;
    bridgeLine[moment & mask] = atNeck + push;
    result[moment] = low;
  }
}

await Bun.write(Bun.stdout, output);
export {};
