# Twilight Garden

A spot-the-difference browser game: two hand-drawn garden scenes side by side, click the differences, with markers, hints and a timer.

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/reiinova-lab/twilight-garden/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/reiinova-lab/twilight-garden/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

Entered in the make.fun bounty [Make the best spot the difference game](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400). Referral code: `6k9kp9d0`.

## Play

No build step. Serve the static files and open it in a desktop browser:

```sh
node serve.ts            # then open http://localhost:8080
```

Or open `game/index.html` through any static HTTP server.

Controls: click a difference in either picture · `H` hint · `R` restart level · `N` new level · `Space` start / next.

## Hand it in

`main.ts` copies `game/` and `screenshots/` to the output directory and writes the dossier:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

```
game/index.html        the page
game/src/config.js     tunables: scene size, layout rhythm, colours
game/src/layout.js     where the panels, HUD and footer sit
game/src/scene.js      the garden props and their differences
game/src/render.js     drawing the panels, markers, HUD
game/src/input.js      keyboard and mouse
game/src/main.js       the rules and the loop
screenshots/           renders of the game itself
vendor/                make.fun's dossier library (unchanged)
```

## License

MIT
