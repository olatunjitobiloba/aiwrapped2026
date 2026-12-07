"use client";

/**
 * Dependency-free Web Audio ambient soundscape for the AIwrapped 9:16 player.
 * Produces warm low-pass harmonic chords and gentle pentatonic slide chimes.
 */
class WrappedAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private oscs: OscillatorNode[] = [];
  private playing = false;

  start(): void {
    if (this.playing || typeof window === "undefined") return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }

    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 1150;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.14, this.ctx.currentTime + 0.35);

    filter.connect(gain);
    gain.connect(this.ctx.destination);
    this.masterGain = gain;

    // Warm A minor9 chord pad (A2, E3, G3, B3, C4)
    const freqs = [110, 164.81, 196.0, 246.94, 261.63];
    this.oscs = freqs.map((f, idx) => {
      const osc = this.ctx!.createOscillator();
      osc.type = idx === 0 ? "triangle" : "sine";
      osc.frequency.value = f;
      osc.connect(filter);
      osc.start();
      return osc;
    });
    this.playing = true;
    this.chime();
  }

  chime(): void {
    if (!this.playing || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const notes = [440, 523.25, 659.25, 783.99];
    osc.type = "sine";
    osc.frequency.setValueAtTime(notes[Math.floor(Math.random() * notes.length)], now);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.48);
  }

  stop(): void {
    if (!this.playing) return;
    this.oscs.forEach((osc) => {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // Ignore already stopped oscillators
      }
    });
    this.oscs = [];
    if (this.masterGain) {
      try {
        this.masterGain.disconnect();
      } catch {
        // Ignore disconnect error
      }
    }
    this.playing = false;
  }
}

export const wrappedAudio = new WrappedAudioEngine();
