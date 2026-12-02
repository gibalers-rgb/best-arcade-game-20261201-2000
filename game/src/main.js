// Comet Courier — bootstrap: canvas setup, the frame loop, and the scene
// stager the screenshots use (?scene=title|play|storm|over). A scene is
// staged through the game's own state, so a screenshot is a real render
// of this code, not a mock-up.

import { VIEW } from './config.js';
import { Asteroid, Parcel, Powerup, mulberry32 } from './entities.js';
import { Game } from './game.js';
import { Input } from './input.js';
import { Renderer } from './render.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const input = new Input(canvas);
const renderer = new Renderer(canvas);
const game = new Game(canvas, input);

// ---- screenshot scenes (?scene=...) ---------------------------------------
// Staged with the same objects a real run creates, at fixed positions from
// a seeded RNG, so the same URL always renders the same frame.
function stageScene(name) {
  const rng = mulberry32(0xc0ffee);
  const place = (minX, maxX, minY, maxY) => ({
    x: minX + rng() * (maxX - minX),
    y: minY + rng() * (maxY - minY),
  });
  if (name === 'play' || name === 'storm') {
    game.startRun();
    game.state = 'playing';
    game.score = name === 'storm' ? 2310 : 1250;
    game.lives = name === 'storm' ? 3 : 2;
    game.director.wave = name === 'storm' ? 5 : 4;
    game.director.caughtThisWave = name === 'storm' ? 9 : 6;
    game.combo = 3;
    game.streak = 11;
    game.best = 2840;
    game.player.x = 480;
    game.player.y = 430;
    game.player.angle = -Math.PI / 2;
    if (name === 'storm') game.player.shield = true;
    const goldCount = name === 'storm' ? 5 : 1;
    for (let i = 0; i < 6; i += 1) {
      const p = place(90, 870, 90, 300);
      game.spawnables.push(new Parcel(p.x, p.y, 120, i < goldCount));
    }
    for (let i = 0; i < 5; i += 1) {
      const p = place(90, 870, 60, 260);
      game.spawnables.push(new Asteroid(p.x, p.y, 150, 18 + rng() * 14));
    }
    if (name === 'storm') {
      const p = place(300, 660, 120, 220);
      game.spawnables.push(new Powerup(p.x, p.y, 'magnet'));
    }
    // Let one frame of motion settle so trails and spins are mid-flight,
    // and clear the wave banner so the field is clean for the screenshot.
    game.update(0.35);
    game.director.bannerUntil = 0;
  } else if (name === 'over') {
    game.startRun();
    game.score = 2840;
    game.lives = 0;
    game.director.wave = 6;
    game.best = 2840;
    game.isNewBest = true;
    game.state = 'over';
    game.sound.stopMusic();
    const p = place(200, 760, 120, 300);
    game.spawnables.push(new Asteroid(p.x, p.y, 0, 26));
  }
  // 'title' (or anything else): leave the title screen as-is.
}

const scene = new URLSearchParams(window.location.search).get('scene');
if (scene) stageScene(scene);

// ---- frame loop -----------------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.handleInput();
  if (game.state === 'playing') game.update(dt);
  else if (game.state === 'title' || game.state === 'over') game.update(dt * 0); // particles settle only
  renderer.clear(game.now);
  for (const s of game.spawnables) {
    if (s.kind === 'parcel') renderer.drawParcel(s);
    else if (s.kind === 'asteroid') renderer.drawAsteroid(s);
    else renderer.drawPowerup(s);
  }
  if (game.state !== 'title' && game.state !== 'over') renderer.drawPlayer(game.player, game.now);
  renderer.drawParticles(game.particles);
  renderer.drawFloatTexts(game.texts);
  if (game.state !== 'title') renderer.drawHud(game);
  if (game.director.bannerUntil > game.now && game.state === 'playing') {
    renderer.drawBanner(game.director.bannerText, 1);
  }
  if (game.state === 'title') renderer.drawTitle(game.best);
  if (game.state === 'over') renderer.drawGameOver(game.score, game.best, game.isNewBest);
  if (game.state === 'paused') renderer.drawPaused();
  renderer.restore();
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
