/** Speed (m/s) at which the rolling sound reaches full volume and brightness. */
const FULL_SPEED = 10;
const MAX_VOLUME = 0.6;
/** Smoothing time constant for volume/pitch changes, in seconds. */
const SMOOTHING = 0.06;

/**
 * Procedural marble rolling sound: looped brown noise through a low-pass filter.
 * Louder, brighter and higher with speed; silent while airborne.
 * `unlock()` must be called from a user gesture (iOS Safari only starts audio on a tap).
 */
export class RollingSound {
  private context: AudioContext | null = null;
  private gain: GainNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private source: AudioBufferSourceNode | null = null;

  async unlock(): Promise<void> {
    if (!this.context) this.setup();
    if (this.context?.state === 'suspended') await this.context.resume();
  }

  private setup(): void {
    const context = new AudioContext();
    const buffer = createBrownNoise(context, 2);

    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 0.8;
    filter.frequency.value = 200;

    const gain = context.createGain();
    gain.gain.value = 0;

    source.connect(filter).connect(gain).connect(context.destination);
    source.start();

    this.context = context;
    this.source = source;
    this.filter = filter;
    this.gain = gain;
  }

  /** Call every frame with the marble's speed and ground contact. */
  update(speed: number, grounded: boolean): void {
    const { context, gain, filter, source } = this;
    if (!context || !gain || !filter || !source) return;

    const intensity = grounded ? Math.min(speed / FULL_SPEED, 1) : 0;
    const now = context.currentTime;
    gain.gain.setTargetAtTime(intensity * intensity * MAX_VOLUME, now, SMOOTHING);
    filter.frequency.setTargetAtTime(180 + intensity * 1400, now, SMOOTHING);
    source.playbackRate.setTargetAtTime(0.7 + intensity * 0.6, now, SMOOTHING);
  }

  mute(): void {
    if (this.context && this.gain) {
      this.gain.gain.setTargetAtTime(0, this.context.currentTime, SMOOTHING);
    }
  }

  dispose(): void {
    this.source?.stop();
    void this.context?.close();
    this.context = null;
    this.gain = null;
    this.filter = null;
    this.source = null;
  }
}

function createBrownNoise(context: AudioContext, seconds: number): AudioBuffer {
  const length = Math.floor(context.sampleRate * seconds);
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    data[i] = last * 3.5;
  }
  // Fade the loop seam so it does not click.
  const fade = Math.min(512, length / 2);
  for (let i = 0; i < fade; i++) {
    const t = i / fade;
    data[i] *= t;
    data[length - 1 - i] *= t;
  }
  return buffer;
}
