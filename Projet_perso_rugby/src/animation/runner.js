import { interpolateAtTime } from './interpolator.js';

export class AnimationRunner {
  /**
   * @param {(state: { players: object, ball: object | null }, elapsedMs: number) => void} onUpdate
   */
  constructor(onUpdate) {
    this.onUpdate = onUpdate;
    this.variant = null;
    this.startTime = null;
    this.rafId = null;
    this.running = false;
    this.elapsedMs = 0;
  }

  /**
   * @param {{ players?: object, ball?: object[], keyframes?: object[], durationMs: number } | null} variant
   */
  load(variant, options = {}) {
    this.stop();
    this.variant = variant;
    this.elapsedMs = 0;
    if (variant) {
      this.emit();
      if (options.autoplay ?? true) {
        this.play();
      }
    }
  }

  play() {
    if (!this.variant) return;
    this.stop();
    this.running = true;
    this.startTime = performance.now() - this.elapsedMs;

    const tick = (now) => {
      if (!this.running || !this.variant) return;

      this.elapsedMs = Math.min(now - this.startTime, this.variant.durationMs);
      this.emit();

      if (this.elapsedMs < this.variant.durationMs) {
        this.rafId = requestAnimationFrame(tick);
      } else {
        this.running = false;
      }
    };

    this.rafId = requestAnimationFrame(tick);
  }

  pause() {
    this.stop();
  }

  replay() {
    this.elapsedMs = 0;
    this.play();
  }

  seek(elapsedMs, options = {}) {
    if (!this.variant) return;

    this.elapsedMs = Math.max(0, Math.min(elapsedMs, this.variant.durationMs));
    if (options.pause) {
      this.stop();
    } else if (this.running) {
      this.startTime = performance.now() - this.elapsedMs;
    }
    this.emit();
  }

  emit() {
    if (!this.variant) return;
    const state = interpolateAtTime(this.variant, this.elapsedMs);
    this.onUpdate(state, this.elapsedMs);
  }

  isRunning() {
    return this.running;
  }

  stop() {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}
