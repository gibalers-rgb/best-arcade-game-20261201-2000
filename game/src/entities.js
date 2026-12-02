// Comet Courier — every moving thing: the courier comet, star parcels,
// asteroids, powerups, particles and floating score text. Plain data plus
// one update step each; the game loop owns the rules, these own motion.

import { ASTEROID, PARCEL, POWERUP } from './config.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.angle = -Math.PI / 2; // nose points up
    this.invulnerable = 0;
    this.shield = false;
    this.magnetUntil = 0;
    this.trailClock = 0;
  }
}

export class Parcel {
  constructor(x, y, speed, gold) {
    this.kind = 'parcel';
    this.x = x;
    this.y = y;
    this.vy = speed;
    this.vx = (Math.random() - 0.5) * 24;
    this.gold = gold;
    this.radius = PARCEL.radius + (gold ? 3 : 0);
    this.spin = Math.random() * Math.PI * 2;
    this.dead = false;
  }

  update(dt) {
    this.y += this.vy * dt;
    this.x += this.vx * dt;
    this.spin += dt * 2;
  }
}

export class Asteroid {
  constructor(x, y, speed, radius) {
    this.kind = 'asteroid';
    this.x = x;
    this.y = y;
    this.vy = speed;
    this.vx = (Math.random() - 0.5) * 40;
    this.radius = radius;
    this.rotation = Math.random() * Math.PI * 2;
    this.spin = (Math.random() - 0.5) * 2 * ASTEROID.spinMax;
    // Jagged rock silhouette, fixed per rock so it spins as one shape.
    this.crags = Array.from({ length: 9 }, (_, i) => {
      const a = (i / 9) * Math.PI * 2;
      const r = radius * (0.78 + Math.random() * 0.32);
      return { a, r };
    });
    this.grazed = false;
    this.dead = false;
  }

  update(dt) {
    this.y += this.vy * dt;
    this.x += this.vx * dt;
    this.rotation += this.spin * dt;
  }
}

export class Powerup {
  constructor(x, y, kind) {
    this.kind = 'powerup';
    this.power = kind;
    this.x = x;
    this.y = y;
    this.vy = POWERUP.fallSpeed;
    this.radius = POWERUP.radius;
    this.pulse = Math.random() * Math.PI * 2;
    this.dead = false;
  }

  update(dt) {
    this.y += this.vy * dt;
    this.pulse += dt * 5;
  }
}

export class Particle {
  constructor(x, y, vx, vy, life, size, color) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.life = life;
    this.maxLife = life;
    this.size = size;
    this.color = color;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vx *= 0.98;
    this.vy *= 0.98;
    this.life -= dt;
  }

  get alive() {
    return this.life > 0;
  }
}

export class FloatText {
  constructor(x, y, text, color) {
    this.x = x;
    this.y = y;
    this.text = text;
    this.color = color;
    this.life = 0.9;
  }

  update(dt) {
    this.y -= 42 * dt;
    this.life -= dt;
  }

  get alive() {
    return this.life > 0;
  }
}

// Burst of sparks, used for catches, hits and explosions.
export function burst(particles, x, y, color, count, speed = 160) {
  for (let i = 0; i < count; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.4 + Math.random() * 0.8);
    particles.push(
      new Particle(x, y, Math.cos(a) * v, Math.sin(a) * v, 0.4 + Math.random() * 0.4, 2 + Math.random() * 3, color),
    );
  }
}
