// Comet Courier — the wave director. Decides what falls, when, and how
// fast, so each wave reads harder than the last without ever feeling unfair.

import { ASTEROID, PARCEL, POWERUP, VIEW, WAVES } from './config.js';
import { Asteroid, Parcel, Powerup } from './entities.js';

export class WaveDirector {
  constructor() {
    this.wave = 1;
    this.spawnClock = 0;
    this.caughtThisWave = 0;
    this.spawnedThisWave = 0;
    this.bannerUntil = 0;
    this.bannerText = '';
  }

  get isStorm() {
    return this.wave % WAVES.stormEvery === 0;
  }

  get quota() {
    return WAVES.parcelsPerWave + (this.isStorm ? 10 : 0);
  }

  spawnGap() {
    const gap = WAVES.spawnGapBase - (this.wave - 1) * WAVES.spawnGapPerWave;
    return Math.max(WAVES.spawnGapMin, gap);
  }

  asteroidShare() {
    const share = WAVES.asteroidShareBase + (this.wave - 1) * WAVES.asteroidSharePerWave;
    return Math.min(WAVES.asteroidShareMax, share);
  }

  parcelSpeed() {
    return PARCEL.baseSpeed + (this.wave - 1) * PARCEL.speedPerWave;
  }

  asteroidSpeed() {
    return ASTEROID.baseSpeed + (this.wave - 1) * ASTEROID.speedPerWave;
  }

  // One spawn tick: an asteroid, a powerup, or a parcel (gold in storms).
  spawnOne(spawnables) {
    const x = 30 + Math.random() * (VIEW.width - 60);
    const y = -30;
    if (Math.random() < this.asteroidShare()) {
      const r = ASTEROID.radiusMin + Math.random() * (ASTEROID.radiusMax - ASTEROID.radiusMin);
      spawnables.push(new Asteroid(x, y, this.asteroidSpeed() * (0.85 + Math.random() * 0.4), r));
      return;
    }
    if (Math.random() < POWERUP.chance) {
      const kind = POWERUP.kinds[Math.floor(Math.random() * POWERUP.kinds.length)];
      spawnables.push(new Powerup(x, y, kind));
      return;
    }
    const gold = this.isStorm
      ? Math.random() < 0.45
      : this.wave >= 3 && Math.random() < PARCEL.goldChance;
    spawnables.push(new Parcel(x, y, this.parcelSpeed() * (0.9 + Math.random() * 0.3), gold));
  }

  update(dt, spawnables, now) {
    this.spawnClock -= dt;
    if (this.spawnClock <= 0 && this.spawnedThisWave < this.quota + 24) {
      this.spawnOne(spawnables);
      this.spawnedThisWave += 1;
      this.spawnClock = this.spawnGap() * (0.7 + Math.random() * 0.6);
    }
    if (this.bannerUntil > 0 && now > this.bannerUntil) this.bannerUntil = 0;
  }

  // Called when the wave's parcel quota is caught. Returns the clear bonus.
  clearWave(now) {
    const bonus = WAVES.clearBonus * this.wave;
    this.wave += 1;
    this.caughtThisWave = 0;
    this.spawnedThisWave = 0;
    this.spawnClock = 0.4;
    this.bannerText = this.isStorm ? `WAVE ${this.wave} — GOLDEN STORM!` : `WAVE ${this.wave}`;
    this.bannerUntil = now + 2.2;
    return bonus;
  }

  announce(text, now, seconds = 2.2) {
    this.bannerText = text;
    this.bannerUntil = now + seconds;
  }

  get waveCleared() {
    return this.caughtThisWave >= this.quota;
  }
}
