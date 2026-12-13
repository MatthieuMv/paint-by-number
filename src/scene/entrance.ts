import gsap from "gsap";

/** How one element of the scene arrives: from 0, absent, to 1, in place. Its module reads the presence on every frame. */
export class Entrance {
  presence = 0;

  constructor(
    private readonly seconds: number,
    private readonly ease = "power2.out",
  ) {}

  get isVisible(): boolean {
    return this.presence > 0;
  }

  /** Puts the element in place, or takes it away, without animation. */
  show(isShown: boolean): void {
    gsap.killTweensOf(this);
    this.presence = isShown ? 1 : 0;
  }

  play(isStill: boolean): void {
    gsap.to(this, { presence: 1, duration: isStill ? 0 : this.seconds, ease: this.ease, overwrite: true });
  }
}
