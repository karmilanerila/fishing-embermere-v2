# Embermere — Lanterns on Black Water

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/karmilanerila/fishing-embermere-v2/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/karmilanerila/fishing-embermere-v2/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

A complete original fishing game on a volcanic crater lake at dusk. One
3:30 day, four spots, twelve invented species, a glowmoth lure you sink to a
depth band, a bite you must hook on the flash, and a tension fight you read
rather than mash: hold to reel in the green, ease off when the fish surges,
never let the line go slack or sing in the red.

## Play

Serve `game/` with any static server and open `index.html` — no network, no
build step, keyboard and mouse.

- `1`–`4` choose a spot (Ember Shallows, Reed Narrows, The Glass Deep, Lantern Market Dock)
- Hold `SPACE` or mouse to charge the cast, release to throw
- `W`/`S` sink or lift the lure; depth decides which mouths can reach it
- On the red `!`, press `SPACE`/click instantly to hook
- Fight: hold to reel, release through surges, keep tension in the green
- `B` Lantern Market (rod / silk line / glowmoth lure / market lantern upgrades, catch log, day worth)
- `TAB` depth map · `H` help · `P` pause · `M` sound (WebAudio oscillators, no audio files)

Spots, depth bands and the hour matter: golden hour favours the shallows,
lantern night wakes the deep. Gear changes the cast, the snap limit, the
rare-fish pull and the dock price. The day ends with a graded tally of what
it was worth.

## Screenshots

1. A Phoenix Carp surging on a taut line, tension in the green, stamina draining
2. Catch counted: species card, weight, rarity and dock price
3. Lantern Market: upgrades, catch log and the day's worth
4. Depth map: four bands and the species that feed in each

## Layout

- `main.ts` — Node 22 hand-in: copies `game/` + `screenshots/` to the output and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `game/src/species.js` — species and spot tables, catch rolling
- `game/src/world.js` — day state, gear, log, day-worth tally
- `game/src/art.js` — crater sky, black water, lantern boat, species-true fish
- `game/src/render.js` — HUD, tension meter, catch card, market, depth map, tally
- `game/src/audio.js` — oscillator sound: cast, splash, bite, reel, snap, catch
- `game/src/main.js` — cast, depth, bite window, tension fight, input, screenshot states

MIT licensed. Built for the make.fun best fishing game bounty:
https://make.fun/c/best-fishing-game-20261213-1200?ref=h379tqrk
