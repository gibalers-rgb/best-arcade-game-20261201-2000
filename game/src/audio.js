// Comet Courier — all sound is synthesized with WebAudio oscillators.
// No audio files, no network: every blip is built here at run time.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  // Must be called from a user gesture at least once; browsers block
  // AudioContext before that. Safe to call repeatedly.
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  // One short oscillator blip with a pitch slide and a quick decay.
  blip(freqFrom, freqTo, seconds, type = 'sine', volume = 0.16) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(30, freqFrom), t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t + seconds);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + seconds + 0.02);
  }

  catch(combo) {
    // Pitch climbs with the combo: a catch streak literally sounds higher.
    const base = 520 + Math.min(combo, 8) * 45;
    this.blip(base, base * 1.6, 0.12, 'sine', 0.18);
  }

  gold() {
    this.blip(880, 1760, 0.22, 'triangle', 0.2);
    setTimeout(() => this.blip(1320, 1980, 0.18, 'triangle', 0.12), 70);
  }

  hit() {
    this.blip(220, 55, 0.3, 'sawtooth', 0.22);
  }

  powerup() {
    this.blip(440, 660, 0.1, 'square', 0.1);
    setTimeout(() => this.blip(660, 990, 0.12, 'square', 0.1), 90);
  }

  waveClear() {
    [523, 659, 784, 1047].forEach((f, i) =>
      setTimeout(() => this.blip(f, f, 0.16, 'triangle', 0.16), i * 90),
    );
  }

  gameOver() {
    [392, 330, 262, 196].forEach((f, i) =>
      setTimeout(() => this.blip(f, f * 0.94, 0.28, 'triangle', 0.16), i * 160),
    );
  }

  // A tiny bass arpeggio loop, quiet enough to sit under the action.
  startMusic() {
    if (!this.ctx || this.musicTimer) return;
    const bass = [110, 0, 130.8, 0, 98, 0, 146.8, 0];
    this.musicTimer = setInterval(() => {
      if (this.muted) return;
      const note = bass[this.musicStep % bass.length];
      this.musicStep += 1;
      if (note > 0) this.blip(note, note, 0.22, 'triangle', 0.05);
    }, 240);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
