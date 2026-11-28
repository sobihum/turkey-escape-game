// Boot: read ?seed= / ?shot= from the URL, create the game and start the
// loop. Exposes the test hooks on window for headless play-testing.

import { Game } from './game.js';
import { CANVAS_W, CANVAS_H } from './config.js';

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') || '', 10);
const seed = Number.isSafeInteger(seedParam) ? seedParam : 20261128;
const shot = params.get('shot');

const canvas = document.getElementById('game');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

const game = new Game(canvas, { seed, shot });
window.__game = game;
window.render_game_to_text = () => game.renderGameToText();
window.advanceTime = (ms) => game.advanceTime(ms);

game.start();
