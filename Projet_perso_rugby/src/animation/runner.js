import { interpolateAtTime } from './interpolator.js';

export class AnimationRunner {
  /**
   * @param {(state: { players: object, ball: object | null }) => void} onUpdate
   */
  constructor(onUpdate) {
    this.onUpdate = onUpdate;
    this.variant = null;
    this.startTime = null;
    this.rafId = null;
    this.running = false;
  }

  /**
   * @param {{ keyframes: object[], durationMs: number } | null} variant
   */
  load(variant) {
    this.stop();
    this.variant = variant;
    if (variant) {
      this.play();
    }
  }

  play() {
    if (!this.variant) return;
    this.stop();
    this.running = true;
    this.startTime = performance.now();

    const tick = (now) => {
      if (!this.running || !this.variant) return;

      const elapsed = now - this.startTime;
      const state = interpolateAtTime(this.variant, elapsed);
      this.onUpdate(state);

      if (elapsed < this.variant.durationMs) {
        this.rafId = requestAnimationFrame(tick);
      } else {
        const finalState = interpolateAtTime(this.variant, this.variant.durationMs);
        this.onUpdate(finalState);
        this.running = false;
      }
    };

    this.rafId = requestAnimationFrame(tick);
  }

  replay() {
    this.play();
  }

  stop() {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}
