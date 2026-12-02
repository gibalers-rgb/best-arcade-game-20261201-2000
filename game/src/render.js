// Comet Courier — everything drawn: starfield, sprites, HUD and screens.
// The HUD is drawn on the canvas itself, so every screenshot carries the
// score at the top, lives in a corner and the wave number.

import { COLORS, VIEW } from './config.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    // Fixed starfield, generated once so the sky never flickers.
    this.stars = Array.from({ length: 130 }, () => ({
      x: Math.random() * VIEW.width,
      y: Math.random() * VIEW.height,
      r: 0.6 + Math.random() * 1.7,
      tw: Math.random() * Math.PI * 2,
      sp: 0.6 + Math.random() * 1.8,
    }));
    // Slow-drifting nebula blobs, painted once into an offscreen canvas.
    this.nebula = document.createElement('canvas');
    this.nebula.width = VIEW.width;
    this.nebula.height = VIEW.height;
    const nctx = this.nebula.getContext('2d');
    const blobs = [
      [180, 130, 260, 'rgba(124, 77, 255, 0.16)'],
      [760, 420, 300, 'rgba(255, 92, 138, 0.10)'],
      [520, 90, 220, 'rgba(0, 229, 255, 0.10)'],
      [120, 500, 240, 'rgba(255, 183, 3, 0.07)'],
    ];
    for (const [x, y, r, color] of blobs) {
      const g = nctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      nctx.fillStyle = g;
      nctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    this.shake = 0;
  }

  addShake(amount) {
    this.shake = Math.max(this.shake, amount);
  }

  clear(now) {
    const { ctx } = this;
    ctx.save();
    if (this.shake > 0.3) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
      this.shake *= 0.86;
    } else {
      this.shake = 0;
    }
    const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    sky.addColorStop(0, COLORS.skyTop);
    sky.addColorStop(1, COLORS.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(-20, -20, VIEW.width + 40, VIEW.height + 40);
    ctx.drawImage(this.nebula, 0, 0);
    for (const s of this.stars) {
      const a = 0.35 + 0.65 * Math.abs(Math.sin(now * s.sp + s.tw));
      ctx.globalAlpha = a;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  restore() {
    this.ctx.restore();
  }

  // A five-point star, the parcel's shape.
  starPath(ctx, x, y, r, rotation) {
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const rad = i % 2 === 0 ? r : r * 0.45;
      const a = rotation + (i / 10) * Math.PI * 2 - Math.PI / 2;
      const px = x + Math.cos(a) * rad;
      const py = y + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  drawParcel(p) {
    const { ctx } = this;
    const color = p.gold ? COLORS.gold : COLORS.parcel;
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;
    ctx.fillStyle = color;
    this.starPath(ctx, p.x, p.y, p.radius, p.spin);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = p.gold ? '#fff3c4' : COLORS.parcelCore;
    this.starPath(ctx, p.x, p.y, p.radius * 0.45, p.spin);
    ctx.fill();
    ctx.restore();
  }

  drawAsteroid(a) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(a.rotation);
    ctx.beginPath();
    a.crags.forEach((c, i) => {
      const px = Math.cos(c.a) * c.r;
      const py = Math.sin(c.a) * c.r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fillStyle = COLORS.asteroid;
    ctx.fill();
    ctx.strokeStyle = COLORS.asteroidDark;
    ctx.lineWidth = 2;
    ctx.stroke();
    // Craters: two dark pits so the rock reads at a glance.
    ctx.fillStyle = COLORS.asteroidDark;
    ctx.beginPath();
    ctx.arc(-a.radius * 0.25, -a.radius * 0.15, a.radius * 0.22, 0, Math.PI * 2);
    ctx.arc(a.radius * 0.3, a.radius * 0.28, a.radius * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawPowerup(p) {
    const { ctx } = this;
    const color =
      p.power === 'shield' ? COLORS.shield : p.power === 'magnet' ? COLORS.magnet : COLORS.slow;
    const pulse = 1 + Math.sin(p.pulse) * 0.12;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(pulse, pulse);
    ctx.shadowColor = color;
    ctx.shadowBlur = 12;
    ctx.fillStyle = 'rgba(6, 8, 24, 0.85)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = color;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.power === 'shield' ? 'S' : p.power === 'magnet' ? 'M' : 'T', 0, 1);
    ctx.restore();
  }

  // The courier comet: a sleek dart with a glowing trail head.
  drawPlayer(player, now) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(player.x, player.y);
    const blink = player.invulnerable > 0 && Math.floor(now * 14) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.35;
    ctx.rotate(player.angle + Math.PI / 2);
    // Hull
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(13, 12);
    ctx.lineTo(5, 8);
    ctx.lineTo(0, 14);
    ctx.lineTo(-5, 8);
    ctx.lineTo(-13, 12);
    ctx.closePath();
    ctx.fillStyle = COLORS.player;
    ctx.shadowColor = COLORS.player;
    ctx.shadowBlur = 16;
    ctx.fill();
    ctx.shadowBlur = 0;
    // Cockpit
    ctx.beginPath();
    ctx.arc(0, -6, 5, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.playerCore;
    ctx.fill();
    // Wing stripes
    ctx.strokeStyle = '#ff9f1c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-9, 6);
    ctx.lineTo(-4, -8);
    ctx.moveTo(9, 6);
    ctx.lineTo(4, -8);
    ctx.stroke();
    ctx.restore();
    // Shield ring, when active.
    if (player.shield) {
      ctx.save();
      ctx.strokeStyle = COLORS.shield;
      ctx.globalAlpha = 0.65 + 0.25 * Math.sin(now * 5);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(player.x, player.y, 30, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawParticles(particles) {
    const { ctx } = this;
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawFloatTexts(texts) {
    const { ctx } = this;
    ctx.textAlign = 'center';
    ctx.font = 'bold 17px system-ui, sans-serif';
    for (const t of texts) {
      ctx.globalAlpha = Math.max(0, t.life / 0.9);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  }

  // ---- HUD: score at the top, lives in the top-left corner, wave top-right.
  drawHud(state) {
    const { ctx } = this;
    ctx.save();
    ctx.fillStyle = COLORS.hudBar;
    ctx.fillRect(0, 0, VIEW.width, 52);
    ctx.fillStyle = 'rgba(125, 249, 255, 0.25)';
    ctx.fillRect(0, 52, VIEW.width, 2);

    // Lives, top-left, as little comet icons.
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillStyle = COLORS.dim;
    ctx.fillText('LIVES', 16, 19);
    for (let i = 0; i < 3; i += 1) {
      const x = 78 + i * 26;
      const y = 19;
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = i < state.lives ? COLORS.player : 'rgba(255,255,255,0.16)';
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(5, 6);
      ctx.lineTo(0, 3);
      ctx.lineTo(-5, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = state.shield ? COLORS.shield : COLORS.dim;
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(state.shield ? 'SHIELD UP' : 'S — shield  M — magnet  T — slow', 16, 40);

    // Score, top centre, big.
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(String(state.score).padStart(6, '0'), VIEW.width / 2, 24);
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillStyle = COLORS.dim;
    ctx.fillText('SCORE', VIEW.width / 2, 44);
    // Combo meter under the score.
    if (state.combo > 1) {
      ctx.fillStyle = COLORS.gold;
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.fillText(`COMBO x${state.combo}`, VIEW.width / 2 + 130, 24);
    }

    // Wave, top-right, plus best score beneath.
    ctx.textAlign = 'right';
    ctx.fillStyle = COLORS.hudAccent;
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText(`WAVE ${state.wave}`, VIEW.width - 16, 22);
    ctx.fillStyle = COLORS.dim;
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(`BEST ${String(state.best).padStart(6, '0')}`, VIEW.width - 16, 42);
    ctx.restore();
  }

  drawBanner(text, alpha) {
    const { ctx } = this;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillStyle = COLORS.hudText;
    ctx.shadowColor = COLORS.hudAccent;
    ctx.shadowBlur = 24;
    ctx.fillText(text, VIEW.width / 2, VIEW.height / 2 - 60);
    ctx.restore();
  }

  panel(x, y, w, h) {
    const { ctx } = this;
    ctx.save();
    ctx.fillStyle = 'rgba(6, 8, 24, 0.82)';
    ctx.strokeStyle = 'rgba(125, 249, 255, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 14);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  drawTitle(best) {
    const { ctx } = this;
    this.panel(230, 110, 500, 380);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.fillText('COMET', VIEW.width / 2, 180);
    ctx.fillStyle = COLORS.hudAccent;
    ctx.fillText('COURIER', VIEW.width / 2, 238);
    ctx.fillStyle = COLORS.text;
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('Catch the star parcels. Dodge the rocks.', VIEW.width / 2, 282);
    ctx.fillText('Chain catches for a combo — gold stars pay 5x.', VIEW.width / 2, 306);
    ctx.fillStyle = COLORS.dim;
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText('Move: arrows / WASD / mouse      Pause: P      Mute: M', VIEW.width / 2, 348);
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('CLICK OR PRESS ENTER TO FLY', VIEW.width / 2, 398);
    if (best > 0) {
      ctx.fillStyle = COLORS.dim;
      ctx.font = '14px system-ui, sans-serif';
      ctx.fillText(`BEST SCORE  ${best}`, VIEW.width / 2, 436);
    }
    ctx.restore();
  }

  drawGameOver(score, best, isNewBest) {
    const { ctx } = this;
    ctx.save();
    ctx.fillStyle = 'rgba(4, 4, 16, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    this.panel(260, 130, 440, 330);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.danger;
    ctx.font = 'bold 46px system-ui, sans-serif';
    ctx.fillText('GAME OVER', VIEW.width / 2, 198);
    ctx.fillStyle = COLORS.dim;
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText('FINAL SCORE', VIEW.width / 2, 240);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 56px system-ui, sans-serif';
    ctx.fillText(String(score), VIEW.width / 2, 300);
    if (isNewBest) {
      ctx.fillStyle = COLORS.gold;
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.fillText('★ NEW BEST! ★', VIEW.width / 2, 338);
    } else {
      ctx.fillStyle = COLORS.dim;
      ctx.font = '15px system-ui, sans-serif';
      ctx.fillText(`BEST  ${best}`, VIEW.width / 2, 338);
    }
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', VIEW.width / 2, 408);
    ctx.restore();
  }

  drawPaused() {
    const { ctx } = this;
    ctx.save();
    ctx.fillStyle = 'rgba(4, 4, 16, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 40px system-ui, sans-serif';
    ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2 - 8);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = COLORS.dim;
    ctx.fillText('Press P to resume', VIEW.width / 2, VIEW.height / 2 + 28);
    ctx.restore();
  }
}
