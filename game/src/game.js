// Comet Courier — the game itself: states, update loop, collisions,
// scoring and lives. Render.js draws; this file decides.

import {
  COLORS,
  PARCEL,
  PLAYER,
  POWERUP,
  SCORING,
  VIEW,
} from './config.js';
import { burst, FloatText, Particle, Player } from './entities.js';
import { SoundBank } from './audio.js';
import { WaveDirector } from './waves.js';

export const BEST_KEY = 'comet-courier-best';

export class Game {
  constructor(canvas, input) {
    this.canvas = canvas;
    this.input = input;
    this.sound = new SoundBank();
    this.director = new WaveDirector();
    this.state = 'title'; // title | playing | paused | over
    this.score = 0;
    this.lives = PLAYER.startLives;
    this.combo = 0;
    this.streak = 0;
    this.best = Number(localStorage.getItem(BEST_KEY) ?? 0) || 0;
    this.isNewBest = false;
    this.player = new Player(VIEW.width / 2, VIEW.height - 110);
    this.spawnables = [];
    this.particles = [];
    this.texts = [];
    this.now = 0;
    this.slowUntil = 0;
    this.shake = 0;
    this.timeScale = 1;
  }

  // The HUD reads these straight off the game: wave from the director,
  // shield from the player.
  get wave() {
    return this.director.wave;
  }

  get shield() {
    return this.player.shield;
  }

  startRun() {
    this.score = 0;
    this.lives = PLAYER.startLives;
    this.combo = 0;
    this.streak = 0;
    this.isNewBest = false;
    this.player = new Player(VIEW.width / 2, VIEW.height - 110);
    this.spawnables = [];
    this.particles = [];
    this.texts = [];
    this.director = new WaveDirector();
    this.director.announce('WAVE 1', 0, 2.2);
    this.state = 'playing';
    this.sound.unlock();
    this.sound.startMusic();
  }

  addScore(points, x, y, label) {
    this.score += points;
    this.texts.push(new FloatText(x, y, label ?? `+${points}`, COLORS.hudText));
  }

  catchParcel(parcel) {
    this.streak += 1;
    this.combo = Math.min(SCORING.comboCap, 1 + Math.floor(this.streak / 5));
    const value = (parcel.gold ? PARCEL.goldValue : PARCEL.value) * this.combo;
    this.addScore(value, parcel.x, parcel.y, `+${value}`);
    burst(this.particles, parcel.x, parcel.y, parcel.gold ? COLORS.gold : COLORS.parcel, parcel.gold ? 18 : 10);
    if (parcel.gold) this.sound.gold();
    else this.sound.catch(this.combo);
    this.director.caughtThisWave += 1;
    if (this.director.waveCleared) {
      const bonus = this.director.clearWave(this.now);
      this.addScore(bonus, VIEW.width / 2, VIEW.height / 2 - 20, `WAVE BONUS +${bonus}`);
      this.sound.waveClear();
    }
  }

  missParcel(parcel) {
    if (PARCEL.missResetsCombo && this.streak > 0) {
      this.texts.push(new FloatText(parcel.x, VIEW.height - 40, 'COMBO LOST', COLORS.danger));
    }
    this.streak = 0;
    this.combo = 0;
  }

  hitAsteroid(asteroid) {
    if (this.player.invulnerable > 0) return;
    if (this.player.shield) {
      this.player.shield = false;
      burst(this.particles, asteroid.x, asteroid.y, COLORS.shield, 22, 220);
      this.texts.push(new FloatText(this.player.x, this.player.y - 40, 'SHIELD DOWN', COLORS.shield));
      this.sound.hit();
      asteroid.dead = true;
      this.player.invulnerable = PLAYER.invulnerableSeconds;
      this.shake = 8;
      return;
    }
    this.lives -= 1;
    this.streak = 0;
    this.combo = 0;
    burst(this.particles, this.player.x, this.player.y, COLORS.danger, 30, 260);
    this.sound.hit();
    this.shake = 14;
    asteroid.dead = true;
    if (this.lives <= 0) {
      this.endRun();
    } else {
      this.player.invulnerable = PLAYER.invulnerableSeconds;
    }
  }

  applyPowerup(powerup) {
    const now = this.now;
    if (powerup.power === 'shield') {
      this.player.shield = true;
      this.texts.push(new FloatText(powerup.x, powerup.y, 'SHIELD!', COLORS.shield));
    } else if (powerup.power === 'magnet') {
      this.player.magnetUntil = now + POWERUP.durations.magnet;
      this.texts.push(new FloatText(powerup.x, powerup.y, 'MAGNET!', COLORS.magnet));
    } else {
      this.slowUntil = now + POWERUP.durations.slow;
      this.texts.push(new FloatText(powerup.x, powerup.y, 'SLOW-MO!', COLORS.slow));
    }
    burst(this.particles, powerup.x, powerup.y, COLORS.hudAccent, 16);
    this.sound.powerup();
  }

  endRun() {
    this.state = 'over';
    this.sound.stopMusic();
    this.sound.gameOver();
    burst(this.particles, this.player.x, this.player.y, COLORS.player, 40, 300);
    if (this.score > this.best) {
      this.best = this.score;
      this.isNewBest = true;
      try {
        localStorage.setItem(BEST_KEY, String(this.best));
      } catch {
        // Private mode or blocked storage: best score just lives for the session.
      }
    }
  }

  update(dt) {
    this.now += dt;
    const slow = this.now < this.slowUntil ? 0.45 : 1;
    this.timeScale = slow;
    const step = dt * slow;

    if (this.state === 'playing') {
      this.updatePlayer(dt);
      this.director.update(step, this.spawnables, this.now);
      this.updateSpawnables(step);
      this.checkCollisions();
    }

    for (const p of this.particles) p.update(dt);
    this.particles = this.particles.filter((p) => p.alive);
    for (const t of this.texts) t.update(dt);
    this.texts = this.texts.filter((t) => t.alive);
    if (this.player.invulnerable > 0) this.player.invulnerable -= dt;
  }

  updatePlayer(dt) {
    const p = this.player;
    const axis = this.input.axis();
    // Mouse steering: the ship chases the pointer; keys override it.
    if (this.input.mouse.active && axis.x === 0 && axis.y === 0) {
      const dx = this.input.mouse.x - p.x;
      const dy = this.input.mouse.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 4) {
        const speed = Math.min(PLAYER.maxSpeed, dist * 6);
        p.vx = (dx / dist) * speed;
        p.vy = (dy / dist) * speed;
      } else {
        p.vx *= 0.9;
        p.vy *= 0.9;
      }
    } else {
      p.vx += axis.x * PLAYER.accel * dt;
      p.vy += axis.y * PLAYER.accel * dt;
      const damp = Math.exp(-PLAYER.friction * dt);
      p.vx *= damp;
      p.vy *= damp;
      const speed = Math.hypot(p.vx, p.vy);
      if (speed > PLAYER.maxSpeed) {
        p.vx = (p.vx / speed) * PLAYER.maxSpeed;
        p.vy = (p.vy / speed) * PLAYER.maxSpeed;
      }
    }
    p.x = Math.max(24, Math.min(VIEW.width - 24, p.x + p.vx * dt));
    p.y = Math.max(70, Math.min(VIEW.height - 24, p.y + p.vy * dt));
    // Nose tilts into the movement.
    const target = Math.atan2(p.vy, p.vx) + Math.PI / 2;
    let diff = target - p.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    p.angle += diff * Math.min(1, dt * 10);

    // Engine trail.
    p.trailClock -= dt;
    if (p.trailClock <= 0) {
      p.trailClock = PLAYER.trailEvery;
      this.particles.push(
        new Particle(
          p.x - Math.sin(p.angle) * 14,
          p.y + Math.cos(p.angle) * 14,
          (Math.random() - 0.5) * 30,
          40 + Math.random() * 40,
          0.35,
          2.5,
          Math.random() < 0.5 ? COLORS.player : '#ff9f1c',
        ),
      );
    }
  }

  updateSpawnables(dt) {
    const magnetOn = this.now < this.player.magnetUntil;
    for (const s of this.spawnables) {
      if (s.kind === 'parcel' && magnetOn) {
        // Magnet pulls nearby parcels toward the ship.
        const dx = this.player.x - s.x;
        const dy = this.player.y - s.y;
        const d = Math.hypot(dx, dy);
        if (d < 220 && d > 1) {
          s.x += (dx / d) * 260 * dt;
          s.y += (dy / d) * 260 * dt;
        }
      }
      s.update(dt);
      if (s.y > VIEW.height + 40) {
        s.dead = true;
        if (s.kind === 'parcel') this.missParcel(s);
      }
    }
    this.spawnables = this.spawnables.filter((s) => !s.dead);
  }

  checkCollisions() {
    const p = this.player;
    const pr = 20;
    for (const s of this.spawnables) {
      if (s.dead) continue;
      const dx = s.x - p.x;
      const dy = s.y - p.y;
      const d = Math.hypot(dx, dy);
      const reach = pr + s.radius;
      if (s.kind === 'parcel' && d < reach) {
        s.dead = true;
        this.catchParcel(s);
      } else if (s.kind === 'powerup' && d < reach) {
        s.dead = true;
        this.applyPowerup(s);
      } else if (s.kind === 'asteroid') {
        if (d < reach) {
          this.hitAsteroid(s);
        } else if (!s.grazed && d < reach * SCORING.grazeWindow) {
          // Near miss: a hair's breadth from a rock pays a little.
          s.grazed = true;
          this.addScore(SCORING.nearMissBonus, s.x, s.y - s.radius, `GRAZE +${SCORING.nearMissBonus}`);
        }
      }
    }
  }

  handleInput() {
    const input = this.input;
    if (input.wasPressed('m')) {
      const muted = this.sound.toggleMute();
      this.texts.push(
        new FloatText(VIEW.width / 2, 90, muted ? 'MUTED' : 'SOUND ON', COLORS.dim),
      );
    }
    if (this.state === 'title') {
      if (input.wasPressed('enter') || input.wasPressed(' ') || input.mouse.down) {
        this.startRun();
      }
      return;
    }
    if (this.state === 'over') {
      if (input.wasPressed('r') || input.wasPressed('enter') || input.mouse.down) {
        this.startRun();
      }
      return;
    }
    if (input.wasPressed('p') || input.wasPressed('escape')) {
      if (this.state === 'playing') {
        this.state = 'paused';
        this.sound.stopMusic();
      } else if (this.state === 'paused') {
        this.state = 'playing';
        this.sound.startMusic();
      }
    }
  }
}
