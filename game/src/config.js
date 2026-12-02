// Comet Courier — tuning constants. One place for every number the game
// balances on, so a wave's feel can be changed without hunting through code.

export const VIEW = { width: 960, height: 600 };

export const PLAYER = {
  radius: 20,
  accel: 2600, // px/s^2 while a key is held
  maxSpeed: 460, // px/s
  friction: 6.5, // exponential damping per second
  startLives: 3,
  invulnerableSeconds: 1.6, // after a hit
  trailEvery: 0.016, // seconds between trail sparks
};

export const PARCEL = {
  radius: 13,
  baseSpeed: 95, // px/s at wave 1
  speedPerWave: 11,
  value: 10,
  goldValue: 50,
  goldChance: 0.12, // of parcels, from wave 3 on
  missResetsCombo: true,
};

export const ASTEROID = {
  radiusMin: 15,
  radiusMax: 34,
  baseSpeed: 120,
  speedPerWave: 13,
  spinMax: 2.4, // rad/s
};

export const POWERUP = {
  radius: 15,
  fallSpeed: 70,
  kinds: ['shield', 'magnet', 'slow'],
  // Seconds a picked-up powerup stays active.
  durations: { shield: 0, magnet: 5, slow: 4 },
  // Chance a wave's quota spawns a powerup instead of a plain parcel.
  chance: 0.09,
};

export const WAVES = {
  parcelsPerWave: 14, // parcels to catch before the wave clears
  spawnGapBase: 0.85, // seconds between spawns at wave 1
  spawnGapMin: 0.34,
  spawnGapPerWave: 0.045,
  asteroidShareBase: 0.22, // of spawns that are asteroids at wave 1
  asteroidSharePerWave: 0.03,
  asteroidShareMax: 0.48,
  clearBonus: 100, // points for clearing a wave, times the wave number
  stormEvery: 5, // every 5th wave is a golden-parcel storm
};

export const SCORING = {
  comboStep: 1, // multiplier grows by 1 every 5 catches in a row
  comboCap: 8,
  nearMissBonus: 5, // dodging an asteroid by a hair (inside 1.4x radius)
  grazeWindow: 1.4,
};

export const COLORS = {
  skyTop: '#0b1030',
  skyBottom: '#1c0b3d',
  hudBar: 'rgba(6, 8, 24, 0.72)',
  hudText: '#ffe9a8',
  hudAccent: '#7df9ff',
  player: '#ffd23e',
  playerCore: '#fff6c9',
  parcel: '#7df9ff',
  parcelCore: '#eafcff',
  gold: '#ffb703',
  asteroid: '#8d6b9e',
  asteroidDark: '#5d4368',
  shield: '#4cc9f0',
  magnet: '#c77dff',
  slow: '#80ed99',
  danger: '#ff5964',
  text: '#f4f1ff',
  dim: '#9d94c7',
};
