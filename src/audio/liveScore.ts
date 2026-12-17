import { Howler } from "howler";
import type { PaintingScore } from "./musicManager";
import type { LoopingTrack } from "./loopingTrack";
import type { EnsembleInputs } from "./sampledEnsemble";
import { AUDIO, LIVE_MUSIC } from "../config/audioConfig";
import { revealedCount } from "../scene/unfolding";

interface Ensemble {
  mix(progress: number): void;
  schedule(through: number): void;
}

interface ScoreDefinition {
  elements: number;
  bank: string;
  load: () => Promise<new (...inputs: EnsembleInputs) => Ensemble>;
}

const folder = import.meta.env.BASE_URL + "audio/music/";

export function sceneProgress(finished: number, total: number, elements: number): number {
  return Math.ceil(100 * revealedCount(finished, total, elements) / elements);
}

async function loadScore(context: AudioContext, signal: AbortSignal, definition: ScoreDefinition) {
  async function decode(name: string, decoder: BaseAudioContext) {
    const response = await fetch(folder + name, { signal });
    if (!response.ok) throw new Error(`Failed to load ${name} (${response.status})`);
    return decoder.decodeAudioData(await response.arrayBuffer());
  }
  // Keep the sample bank at its recorded rate on 48 kHz devices.
  const decoder = new OfflineAudioContext(2, 1, LIVE_MUSIC.bankRate);
  const [Orchestra, bank, hall] = await Promise.all([
    definition.load(), decode(definition.bank, decoder), decode(LIVE_MUSIC.hall, context),
  ]);
  return { Orchestra, bank, hall, context };
}

interface Performance {
  orchestra: Ensemble;
  output: GainNode;
  origin: number;
}

/** One continuous performance from the first color through the finished scene. */
export class LiveScore implements PaintingScore {
  private readonly lifetime = new AbortController();
  private loading = false;
  private failed = false;
  private score?: Awaited<ReturnType<typeof loadScore>>;
  private performance?: Performance;
  private fadeIn?: number;
  private position = 0;
  private progress = 0;
  private colorCount = 0;

  constructor(private readonly fallback: LoopingTrack, private readonly definition: ScoreDefinition) {}

  preload(): void {
    if (this.loading || this.score || this.failed || this.lifetime.signal.aborted) return;
    this.loading = true;
    const context = Howler.ctx;
    if (!Howler.usingWebAudio || !context) {
      this.useFallback();
      return;
    }
    void loadScore(context, this.lifetime.signal, this.definition).then(score => {
      if (this.lifetime.signal.aborted) return;
      this.score = score;
      if (this.fadeIn !== undefined) this.begin(this.fadeIn);
    }).catch(error => {
      if (this.lifetime.signal.aborted) return;
      console.warn("Could not load the live score. Using the recording.", error);
      this.useFallback();
    });
  }

  private useFallback(): void {
    this.failed = true;
    this.fallback.preload();
    if (this.fadeIn !== undefined) this.fallback.start(this.fadeIn);
  }

  start(fadeIn: number): void {
    if (this.fadeIn !== undefined || this.lifetime.signal.aborted) return;
    this.fadeIn = fadeIn;
    if (this.failed) this.fallback.start(fadeIn);
    else if (this.score) this.begin(fadeIn);
    else this.preload();
  }

  private begin(fadeIn: number): void {
    const { context, bank, hall, Orchestra } = this.score!;
    // Route the entire performance through the game's mute and visibility controls.
    const output = context.createGain();
    output.connect(Howler.masterGain);
    const now = context.currentTime;
    output.gain.setValueAtTime(0, now);
    output.gain.linearRampToValueAtTime(this.volume, now + fadeIn);
    const origin = now - this.position;
    const orchestra = new Orchestra(context, bank, hall, output, origin, this.position);
    orchestra.mix(this.progress);
    this.performance = { orchestra, output, origin };
    this.update();
  }

  private get volume(): number {
    return this.progress === 100 ? AUDIO.completionVolume : AUDIO.musicVolume;
  }

  setFinishedColors(finished: number, total: number): void {
    const progress = sceneProgress(finished, total, this.definition.elements);
    // A restart or a different cut gets its own opening. A mute keeps the phrase.
    if (progress < this.progress || total !== this.colorCount) this.position = 0;
    this.colorCount = total;
    this.progress = progress;
    this.performance?.orchestra.mix(progress);
    if (this.performance && progress === 100) {
      const { output } = this.performance;
      const now = output.context.currentTime;
      output.gain.cancelScheduledValues(now);
      output.gain.setTargetAtTime(this.volume, now, AUDIO.musicFadeIn / 3);
    }
  }

  update(): void {
    if (this.failed) return this.fallback.update();
    if (!this.performance) return;
    const { orchestra, output, origin } = this.performance;
    const position = output.context.currentTime - origin;
    orchestra.schedule(position + LIVE_MUSIC.lookahead);
  }

  stop(fadeOut: number): void {
    this.fadeIn = undefined;
    if (this.failed) return this.fallback.stop(fadeOut);
    if (!this.performance) return;
    const { output, origin } = this.performance;
    const now = output.context.currentTime;
    this.position = now - origin;
    this.performance = undefined;
    const level = output.gain.value;
    output.gain.cancelScheduledValues(now);
    output.gain.setValueAtTime(level, now);
    output.gain.linearRampToValueAtTime(0, now + fadeOut);
    window.setTimeout(() => output.disconnect(), fadeOut * 1000);
  }

  dispose(fadeOut: number): void {
    this.lifetime.abort();
    this.stop(fadeOut);
    this.score = undefined;
    this.fallback.dispose(fadeOut);
  }
}
