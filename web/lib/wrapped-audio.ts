"use client";

/**
 * Peaceful Web Audio ambient felt-piano & soft kalimba soundscape for AI-Wrapped.
 * Uses warm lowpass-filtered exponential swells and gentle notes (no harsh static drone).
 */
const AMBIENT_CHORD_NOTES = [
  174.61, // F3
  220.0,  // A3
  261.63, // C4
  329.63, // E4
  392.0,  // G4
  293.66, // D4
];

const PLUCK_NOTES = [261.63, 293.66, 329.63, 392.0, 440.0];

class WrappedAudioEngine {
  private ctx: AudioContext | null = null;
  private filter: BiquadFilterNode | null = null;
  private masterGain: GainNode | null = null;
  private noiseNode: AudioBufferSourceNode | null = null;
  private loopTimer: ReturnType<typeof setInterval> | null = null;
  private playing = false;
  private noteIdx = 0;

  private playSoftPadNote(freq: number, durationSec: number, panVal = 0): void {
    if (!this.ctx || !this.filter) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);

    // Gentle felt-piano swell and long peaceful fade to zero
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.055, now + 0.65);
    env.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    if (typeof this.ctx.createStereoPanner === "function") {
      const panner = this.ctx.createStereoPanner();
      panner.pan.setValueAtTime(panVal, now);
      osc.connect(env);
      env.connect(panner);
      panner.connect(this.filter);
    } else {
      osc.connect(env);
      env.connect(this.filter);
    }

    osc.start(now);
    osc.stop(now + durationSec + 0.08);
  }

  private startSubtleBreeze(): void {
    if (!this.ctx || !this.filter) return;
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    // Warm brownian noise so high-frequency hiss never bothers listeners
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 0.8;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.value = 0.012;

    src.connect(noiseGain);
    noiseGain.connect(this.filter);
    src.start();
    this.noiseNode = src;
  }

  private enablePlaybackAudioSession(): void {
    if (typeof navigator !== "undefined" && "audioSession" in navigator) {
      try {
        (navigator as Navigator & { audioSession: { type: string } }).audioSession.type =
          "playback";
      } catch {
        // Ignore browsers that expose read-only audioSession
      }
    }
  }

  private visibilityHandler = (): void => {
    if (typeof document !== "undefined" && document.visibilityState === "visible") {
      this.ensureResumed();
    }
  };

  start(): void {
    if (this.playing || typeof window === "undefined") return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.enablePlaybackAudioSession();

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    const state = this.ctx.state as string;
    if (state === "suspended" || state === "interrupted") {
      void this.ctx.resume().catch(() => undefined);
    }

    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", this.visibilityHandler);
    }

    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 460;
    filter.Q.value = 0.6;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.85, this.ctx.currentTime + 0.8);

    filter.connect(gain);
    gain.connect(this.ctx.destination);
    this.filter = filter;
    this.masterGain = gain;
    this.playing = true;

    this.startSubtleBreeze();

    // Warm opening Fmaj9 chord notes swelling gently one by one
    this.playSoftPadNote(174.61, 4.2, -0.25);
    setTimeout(() => {
      if (this.playing) this.playSoftPadNote(261.63, 3.8, 0.2);
    }, 320);

    this.loopTimer = setInterval(() => {
      if (!this.playing) return;
      const note = AMBIENT_CHORD_NOTES[this.noteIdx % AMBIENT_CHORD_NOTES.length];
      const pan = this.noteIdx % 2 === 0 ? -0.35 : 0.35;
      this.playSoftPadNote(note, 3.6, pan);
      if (this.noteIdx % 3 === 0) {
        this.playSoftPadNote(130.81, 4.4, 0); // Soft warm C3 root pedal
      }
      this.noteIdx += 1;
    }, 2100);
  }

  ensureResumed(): void {
    if (!this.playing || !this.ctx) return;
    this.enablePlaybackAudioSession();
    const state = this.ctx.state as string;
    if (state === "suspended" || state === "interrupted") {
      void this.ctx.resume().catch(() => undefined);
    }
  }

  chime(): void {
    if (!this.playing || !this.ctx || !this.filter) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const note = PLUCK_NOTES[Math.floor(Math.random() * PLUCK_NOTES.length)];
    osc.type = "sine";
    osc.frequency.setValueAtTime(note, now);

    // Gentle kalimba tap with soft 50ms ramp-in so there is zero click or beep
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.032, now + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

    osc.connect(g);
    g.connect(this.filter);
    osc.start(now);
    osc.stop(now + 0.45);
  }

  stop(): void {
    if (!this.playing) return;
    this.playing = false;
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", this.visibilityHandler);
    }
    if (this.loopTimer) {
      clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
    if (this.noiseNode) {
      try {
        this.noiseNode.stop();
        this.noiseNode.disconnect();
      } catch {
        // Ignore already stopped noise buffer
      }
      this.noiseNode = null;
    }
    if (this.masterGain) {
      try {
        this.masterGain.disconnect();
      } catch {
        // Ignore disconnect error
      }
      this.masterGain = null;
    }
    this.filter = null;
  }
}

export const wrappedAudio = new WrappedAudioEngine();
