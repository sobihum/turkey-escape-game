# Gobble's Great Escape

[![rank](https://make.fun/badge/turkey-run-game-01/sobihum/turkey-escape-game/rank.svg)](https://make.fun/c/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/sobihum/turkey-escape-game/reward.svg)](https://make.fun/c/turkey-run-game-01)
[![competition](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/c/turkey-run-game-01)

A top-down stealth-escape game for the [make.fun turkey escape game bounty](https://make.fun/c/turkey-run-game-01).

Thanksgiving night. Farmer Bram has picked Gobble the turkey for dinner.
Sneak past the farmer, hide behind haystacks, dodge the glowing-hot oven
and the flying carving knife, grab the gate key, and run for the forest —
through three stages: **Farmyard → Barn → Kitchen**.

## How to play

- **WASD / arrow keys** — waddle around (or click anywhere to walk there)
- **Hide** behind haystacks and crates — they break the farmer's line of sight
- **Grab the KEY** to unlock the gate, then reach the gate to clear the stage
- **Corn** is +10 score; clearing a stage is +150; escaping is +500 and a time bonus
- **3 hearts**: getting caught, touching a hot oven, or being hit by a knife costs one
- **P / Esc** pause · **M** mute · **R** restart · **F** fullscreen

The farmer patrols with a vision cone. If he spots you he chases — lose him
for ~2 seconds and he searches your last seen spot, then goes back to patrol.
In the kitchen he throws carving knives. He is faster than you in a straight
line but turns slower, so corners are your friend.

## Play it

Serve `game/` with any static server (for example `node serve.ts`, then open
http://localhost:8080) — the game runs entirely offline from its own files,
with all art drawn in canvas code and all sound synthesized with WebAudio.
No network, no external assets.

## Source layout

| File | Job |
| --- | --- |
| `game/index.html` | Page shell + canvas |
| `game/src/config.js` | Constants, stage configs, autumn palette |
| `game/src/random.js` | Seeded RNG for reproducible runs |
| `game/src/input.js` | Keyboard + click-to-move input |
| `game/src/audio.js` | WebAudio synth sounds (gobble, alarm, win…) |
| `game/src/levels.js` | Stage layouts + line-of-sight geometry |
| `game/src/farmer.js` | Farmer AI: patrol / chase / search / knife throws |
| `game/src/turkey.js` | Gobble: movement, lives, invulnerability |
| `game/src/hazards.js` | Carving knives + hot ovens |
| `game/src/render.js` | All canvas drawing: world, actors, HUD, screens |
| `game/src/game.js` | State machine, loop, scoring, screenshot modes |
| `game/src/main.js` | Boot + test hooks |
| `main.ts` | Hand-in: copies game + screenshots, writes dossier.json |
| `serve.ts` | Local static server for testing |

## Screenshots

Deterministic modes via query string (fixed seed): `?shot=start`,
`?shot=play`, `?shot=end` (with `&seed=1`).
