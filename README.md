# Sunny Patch — a gardening game

[![make.fun bounty](https://img.shields.io/badge/make.fun-bounty-7c3aed)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Sunny Patch](https://img.shields.io/badge/game-Sunny_Patch-brightgreen)](https://github.com/SARIP-afk/sunny-patch-gardening-game)

An original 2D gardening game in vanilla JavaScript (canvas, no libraries, no network
requests). Plant seeds, water them every day, harvest when ripe, sell the harvest for
coins — and reach 150 coins before the end of day 28. Four seasons change what grows
best: carrots love spring, tomatoes and sunflowers love summer, pumpkins love autumn.
Rain waters every plot for free; dry soil grows nothing.

## How to play

Serve `game/` with any static server (for example `node serve.ts`, then open
http://localhost:8080) and play in a desktop browser.

- **Plant:** pick a seed (click a seed row, or press 1-4), then click an empty plot.
- **Water:** pick the watering can (W, or click the tool), then click a planted plot.
  The can holds 10 units — refill it at the pond (click the pond, or press R).
- **Harvest:** click a ripe plant (or pick the harvest tool with H, then click it).
- **Sell:** press S, or click "Jual Panen", to sell everything in the harvest basket.
- **Next day:** press N, Space on the button, or click "Hari Berikut". A day also ends
  on its own after 45 seconds. Rainy days water all plots for free.
- **Buy seeds:** click "+ Beli" on a seed row (costs coins).
- **Pause:** P. **Sound:** M (synthesised WebAudio effects, no audio files).

Win by holding 150 coins when day 28 ends. The season calendar in the top bar shows
the current season, the day, and the weather.

## Screenshots

`shots.json` lists the four scenes, staged by `game/src/shots.js` from real play
with seed 1: `1-start.jpg` (title over day-1 sprouts), `2-play.jpg` (day 9, summer),
`3-harvest.jpg` (day 18, autumn, ripe pumpkins), `4-final.jpg` (end-of-season result).
Retake them with `node take-shots.mjs`.

## Files

- `game/index.html` — the page, one canvas.
- `game/src/config.js` — crops, seasons, layout rects, palette.
- `game/src/random.js` — seeded RNG (mulberry32).
- `game/src/world.js` — rules and state: planting, watering, growth, seasons, weather,
  selling, the 28-day run and the win check.
- `game/src/render.js` — all drawing: beds, five growth stages per crop, the farmer
  with the watering can, calendar, inventories, panels.
- `game/src/input.js` — keyboard and pointer input.
- `game/src/audio.js` — synthetic WebAudio sounds.
- `game/src/shots.js` — the four screenshot scenes, played forward by a deterministic
  autopilot using the real rules.
- `game/src/main.js` — boot, the game loop, screens, click routing.
