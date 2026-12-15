[![make.fun bounty](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/l3300127770-creator/mosslight-cove/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/l3300127770-creator/mosslight-cove/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)

# Mosslight Cove

An original, hand-drawn-style spot-the-difference game set in a quiet coastal cove. Two near-identical scenes sit side by side — find every difference before the clock runs out.

![Mosslight Cove cover](screenshots/1-cover.png)

## Levels

Five scenes, each harder than the last:

| # | Level | Differences |
|---|-------|-------------|
| 1 | Dawn Harbour | 5 |
| 2 | Noon Market | 6 |
| 3 | Rain Garden | 7 |
| 4 | Dusk Promenade | 8 |
| 5 | Lantern Night | 9 |

## How to play

- Click (or tap) either picture — a correct spot is marked with a numbered ring on both pictures, and the remaining-differences counter ticks down.
- Wrong clicks cost time, so look before you tap.
- Finding differences in quick succession builds a combo.
- Hints are limited per level — spend them wisely.
- Each level runs against a countdown; find them all before it reaches zero.

### Keyboard

- Arrow keys / WASD — move the crosshair
- Space — confirm a spot
- Tab — switch sides
- H — hint
- P — pause
- R — restart
- M — mute

## How to run

The game is plain static files — no build step and no dependencies. Open `game/index.html` directly in a browser, or serve the folder with any static file server, e.g.:

```sh
npx serve game
```

`main.ts` at the repository root is the make.fun handoff entry point:

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

See [LICENSE](LICENSE).
