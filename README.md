# Comet Courier

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/gibalers-rgb/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/gibalers-rgb/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original arcade game that runs offline in a desktop browser from static
files. You pilot a courier comet through a meteor belt: catch falling star
parcels, dodge the rocks, and chain catches into a combo before the wave
clears. Every fifth wave is a golden storm where gold stars pay 5x.

## How to play

- **Goal:** catch the wave's quota of star parcels to clear the wave and
  earn the wave bonus. You have 3 lives; one rock hit costs one.
- **Catch** cyan stars for 10 points, **gold stars** for 50. Catching five
  in a row without missing one raises your combo multiplier (up to x8) —
  but a parcel that hits the bottom of the screen resets it.
- **Graze** an asteroid by a hair's breadth for +5 risk bonus.
- **Powerups:** S = shield (absorbs one hit), M = magnet (pulls parcels
  to you for 5s), T = slow-mo (everything crawls for 4s).
- **Waves escalate:** parcels and rocks fall faster and thicker every wave;
  wave 5, 10, 15 … are golden storms.
- **Game over** shows your final score and best; press R to fly again
  instantly. High score is saved in your browser.

## Controls

| Key | Action |
| --- | --- |
| Arrows / WASD | Steer the comet |
| Mouse | The comet chases the pointer |
| P | Pause |
| M | Mute / unmute |
| Enter / click | Start (title screen) |
| R / Enter / click | Fly again (game over) |

## Run it

```sh
node serve.ts   # then open http://localhost:8080
```

No build step, no library, no network request: `game/index.html` plus its
own ES modules, all sound synthesized with WebAudio. Screenshots in
`screenshots/` are real renders of this code (`?scene=play|storm|over`).
