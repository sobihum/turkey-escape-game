// Gobble's Great Escape — the game itself: state machine, fixed-timestep
// loop, collisions, scoring, particles, screenshot modes and the test hooks
// (render_game_to_text / advanceTime) used for deterministic play-testing.

import { CANVAS_W, CANVAS_H, PALETTE, PLAYER, SCORING, STAGE_COUNT } from './config.js';
import { buildStage, circleHitsRect } from './levels.js';
import { makeRng, range, pick } from './random.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { Turkey } from './turkey.js';
import { Farmer } from './farmer.js';
import { Knife, OvenField } from './hazards.js';
import { render } from './render.js';

export const MODES = {
  TITLE: 'title',
  PLAYING: 'playing',
  PAUSED: 'paused',
  CAUGHT: 'caught',
  ESCAPED: 'escaped',
};

const LEAF_COLORS = ['#e07b2e', '#c0392b', '#e0b64f', '#b85e1d', '#d98e32'];

export class Game {
  constructor(canvas, options) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.options = options || {};
    this.input = new Input(canvas);
    this.sounds = new SoundBank();
    this.rng = makeRng(this.options.seed || 20261128);
    this.mode = MODES.TITLE;
    this.time = 0;
    this.elapsed = 0;
    this.score = 0;
    this.cornCollected = 0;
    this.bestScore = 0;
    this.stageIndex = 0;
    this.stage = buildStage(0);
    this.turkey = new Turkey(this.stage.turkeyStart.x, this.stage.turkeyStart.y);
    this.farmers = this.stage.farmers.map((def) => new Farmer(def));
    this.ovens = new OvenField(this.stage);
    this.knives = [];
    this.particles = [];
    this.floaters = [];
    this.shake = 0;
    this.stageBanner = 0;
    this.spottedBanner = 0;
    this.muted = false;
    this.stepAccum = 0;
    this.shotMode = this.options.shot || null;
    this.frozen = false; // shot modes freeze the simulation for a clean still
    this.decoration = this.makeDecoration();
    this.rafId = 0;
    this.lastTimestamp = 0;
    this.accumulator = 0;
  }

  makeDecoration() {
    const leaves = [];
    for (let i = 0; i < 26; i += 1) {
      leaves.push({
        x: range(this.rng, 0, CANVAS_W),
        y: range(this.rng, 0, CANVAS_H),
        size: range(this.rng, 5, 10),
        angle: range(this.rng, 0, Math.PI * 2),
        fall: range(this.rng, 12, 34),
        phase: range(this.rng, 0, Math.PI * 2),
        color: pick(this.rng, LEAF_COLORS),
      });
    }
    const straw = [];
    for (let i = 0; i < 40; i += 1) {
      straw.push({ x: range(this.rng, 40, CANVAS_W - 40), y: range(this.rng, 40, CANVAS_H - 40) });
    }
    return { leaves, straw };
  }

  // ---- run lifecycle ------------------------------------------------

  startRun() {
    this.sounds.ensure();
    this.score = 0;
    this.cornCollected = 0;
    this.elapsed = 0;
    this.stageIndex = 0;
    this.loadStage(0);
    this.mode = MODES.PLAYING;
    this.stageBanner = 2.6;
    this.sounds.gobble();
  }

  loadStage(index) {
    this.stageIndex = index;
    this.stage = buildStage(index);
    this.turkey.reset(this.stage.turkeyStart.x, this.stage.turkeyStart.y);
    this.turkey.lives = PLAYER.lives;
    this.farmers = this.stage.farmers.map((def) => new Farmer(def));
    this.ovens = new OvenField(this.stage);
    this.knives = [];
    this.particles = [];
    this.floaters = [];
    this.stageBanner = 2.6;
  }

  endRun(escaped) {
    this.mode = escaped ? MODES.ESCAPED : MODES.CAUGHT;
    if (escaped) {
      const timeBonus = Math.max(0, Math.round((300 - this.elapsed) * SCORING.timeBonusPerSecond));
      this.score += SCORING.escapeBonus + timeBonus;
      this.sounds.win();
    } else {
      this.sounds.caught();
    }
    if (this.score > this.bestScore) this.bestScore = this.score;
  }

  // ---- events from the world ----------------------------------------

  burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = this.rng() * Math.PI * 2;
      const vel = range(this.rng, speed * 0.4, speed);
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * vel,
        vy: Math.sin(angle) * vel,
        life: 0.6, maxLife: 0.6,
        size: range(this.rng, 2, 5),
        color,
      });
    }
  }

  floater(x, y, text, color) {
    this.floaters.push({ x, y, text, color: color || PALETTE.gold, life: 1.1, maxLife: 1.1 });
  }

  handleEvents(events) {
    for (const event of events) {
      if (event.type === 'spotted') {
        this.spottedBanner = 1.4;
        this.sounds.alarm();
        this.floater(event.x, event.y - 60, 'SPOTTED!', '#ff3b30');
      } else if (event.type === 'throw-knife') {
        this.knives.push(new Knife(event.x, event.y, event.angle));
        this.sounds.knifeWhoosh();
      } else if (event.type === 'oven-burn') {
        this.hurtTurkey(event.x, event.y, 'oven');
      }
    }
  }

  hurtTurkey(sourceX, sourceY, cause) {
    if (this.turkey.invuln > 0 || !this.turkey.alive) return;
    const caught = this.turkey.hurt(sourceX, sourceY);
    this.shake = 14;
    this.sounds.hurt();
    this.burst(this.turkey.x, this.turkey.y, '#ff3b30', 18, 160);
    if (cause === 'oven') this.floater(this.turkey.x, this.turkey.y - 40, 'OUCH! HOT!', '#ff8c1a');
    if (caught) {
      this.endRun(false);
    } else {
      // A hit sends Gobble back to the safe start of the stage.
      this.turkey.x = this.stage.turkeyStart.x;
      this.turkey.y = this.stage.turkeyStart.y;
      this.turkey.angle = -Math.PI / 2;
      this.knives = [];
      for (const farmer of this.farmers) {
        farmer.state = 'patrol';
        farmer.lastSeen = null;
      }
    }
  }

  // ---- per-frame update ---------------------------------------------

  update(dt) {
    this.time += dt;
    if (this.mode !== MODES.PLAYING) {
      this.stageBanner = Math.max(0, this.stageBanner - dt);
      this.spottedBanner = Math.max(0, this.spottedBanner - dt);
      return;
    }
    this.elapsed += dt;
    this.stageBanner = Math.max(0, this.stageBanner - dt);
    this.spottedBanner = Math.max(0, this.spottedBanner - dt);
    this.shake = Math.max(0, this.shake - dt * 30);

    // Global keys.
    if (this.input.wasPressed('p', 'Escape')) {
      this.mode = MODES.PAUSED;
      return;
    }
    if (this.input.wasPressed('m')) {
      this.muted = this.sounds.toggleMute();
    }
    if (this.input.wasPressed('r')) {
      this.startRun();
      return;
    }
    if (this.input.wasPressed('f')) {
      if (document.fullscreenElement) void document.exitFullscreen();
      else void this.canvas.requestFullscreen();
    }

    // Turkey movement: keys first, click-to-move second.
    const dir = this.input.moveVector();
    if (dir) {
      this.input.clearMoveTarget();
      this.turkey.move(dir, dt, this.stage);
    } else if (this.input.moveTarget) {
      const target = this.input.moveTarget;
      const dx = target.x - this.turkey.x;
      const dy = target.y - this.turkey.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 8) {
        this.input.clearMoveTarget();
      } else {
        this.turkey.move({ x: dx / dist, y: dy / dist }, dt, this.stage);
      }
    } else {
      this.turkey.moving = false;
    }
    this.turkey.update(dt);
    this.turkey.updateHiding(this.stage);

    // Footstep sounds while walking.
    if (this.turkey.moving) {
      this.stepAccum += dt;
      if (this.stepAccum > 0.28) {
        this.stepAccum = 0;
        this.sounds.step();
      }
    }

    // Farmers.
    const events = [];
    for (const farmer of this.farmers) {
      farmer.update(dt, this.turkey, this.stage, events);
      // Caught on touch (only when not invulnerable).
      if (this.turkey.alive && this.turkey.invuln <= 0) {
        const dist = Math.hypot(farmer.x - this.turkey.x, farmer.y - this.turkey.y);
        if (dist < farmer.radius + this.turkey.radius - 6) {
          this.hurtTurkey(farmer.x, farmer.y, 'farmer');
        }
      }
    }
    this.handleEvents(events);

    // Knives.
    for (const knife of this.knives) knife.update(dt, this.stage);
    this.knives = this.knives.filter((knife) => !knife.dead);
    for (const knife of this.knives) {
      if (this.turkey.alive && this.turkey.invuln <= 0) {
        if (Math.hypot(knife.x - this.turkey.x, knife.y - this.turkey.y) < knife.radius + this.turkey.radius - 4) {
          knife.dead = true;
          this.hurtTurkey(knife.x - knife.vx * 0.05, knife.y - knife.vy * 0.05, 'knife');
        }
      }
    }

    // Ovens.
    const ovenEvents = [];
    this.ovens.update(dt, this.turkey, this.stage, ovenEvents);
    this.handleEvents(ovenEvents);

    // Corn.
    for (const corn of this.stage.corn) {
      if (corn.taken) continue;
      if (Math.hypot(corn.x - this.turkey.x, corn.y - this.turkey.y) < this.turkey.radius + 14) {
        corn.taken = true;
        this.score += SCORING.corn;
        this.cornCollected += 1;
        this.sounds.pickup();
        this.burst(corn.x, corn.y, PALETTE.gold, 10, 120);
        this.floater(corn.x, corn.y - 20, '+10', PALETTE.gold);
      }
    }

    // Gate key.
    if (!this.stage.key.taken) {
      if (Math.hypot(this.stage.key.x - this.turkey.x, this.stage.key.y - this.turkey.y) < this.turkey.radius + 16) {
        this.stage.key.taken = true;
        this.score += SCORING.key;
        this.sounds.keyPickup();
        this.sounds.gateOpen();
        this.burst(this.stage.key.x, this.stage.key.y, PALETTE.gold, 16, 150);
        this.floater(this.stage.key.x, this.stage.key.y - 30, 'KEY! GATE OPEN', '#7ee787');
      }
    }

    // Gate: only open once the key is held.
    if (this.stage.key.taken) {
      const gate = this.stage.gate;
      if (circleHitsRect(this.turkey.x, this.turkey.y, this.turkey.radius, gate)) {
        this.score += SCORING.stageClear;
        if (this.stageIndex + 1 >= STAGE_COUNT) {
          this.endRun(true);
        } else {
          this.loadStage(this.stageIndex + 1);
          this.sounds.gobble();
        }
      }
    }

    // Particles and floaters.
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const f of this.floaters) {
      f.y -= 30 * dt;
      f.life -= dt;
    }
    this.floaters = this.floaters.filter((f) => f.life > 0);
  }

  // ---- main loop ------------------------------------------------------

  frame(timestamp) {
    if (this.lastTimestamp === 0) this.lastTimestamp = timestamp;
    let dt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    if (dt > 0.1) dt = 0.1;
    this.accumulator += dt;
    const step = 1 / 60;
    let guard = 0;
    while (this.accumulator >= step && guard < 5) {
      this.step(step);
      this.accumulator -= step;
      guard += 1;
    }
    render(this.ctx, this);
    this.rafId = window.requestAnimationFrame((t) => this.frame(t));
  }

  // One fixed step: handle menus, then the world.
  step(dt) {
    if (this.frozen) return; // deterministic screenshot still: render only
    if (this.mode === MODES.TITLE) {
      this.time += dt;
      if (this.input.wasPressed('Enter', ' ')) {
        this.startRun();
      } else if (this.input.mouse.down) {
        // Start button lives at (790, 540), 300x64.
        if (this.input.mouse.x >= 640 && this.input.mouse.x <= 940
          && this.input.mouse.y >= 508 && this.input.mouse.y <= 572) {
          this.input.mouse.down = false;
          this.startRun();
        }
      }
      return;
    }
    if (this.mode === MODES.PAUSED) {
      this.time += dt;
      if (this.input.wasPressed('p', 'Escape', 'Enter')) this.mode = MODES.PLAYING;
      if (this.input.wasPressed('r')) this.startRun();
      return;
    }
    if (this.mode === MODES.CAUGHT || this.mode === MODES.ESCAPED) {
      this.time += dt;
      if (this.input.wasPressed('Enter', ' ', 'r')) this.startRun();
      if (this.input.mouse.down) {
        if (this.input.mouse.x >= 470 && this.input.mouse.x <= 810
          && this.input.mouse.y >= 515 && this.input.mouse.y <= 575) {
          this.input.mouse.down = false;
          this.startRun();
        }
      }
      return;
    }
    this.update(dt);
  }

  start() {
    this.applyShotMode();
    this.rafId = window.requestAnimationFrame((t) => this.frame(t));
  }

  stop() {
    if (this.rafId) window.cancelAnimationFrame(this.rafId);
  }

  // ---- deterministic screenshot modes ---------------------------------

  applyShotMode() {
    if (!this.shotMode) return;
    if (this.shotMode === 'start') {
      this.mode = MODES.TITLE;
    } else if (this.shotMode === 'play') {
      this.startRun();
      this.stageBanner = 0;
      // Stage the shot: Gobble mid-yard near a chasing Bram, HUD complete.
      this.turkey.x = 640;
      this.turkey.y = 430;
      this.turkey.angle = Math.PI / 4;
      this.score = 120;
      this.cornCollected = 7;
      this.elapsed = 47;
      const farmer = this.farmers[0];
      farmer.x = 480;
      farmer.y = 300;
      farmer.angle = Math.atan2(this.turkey.y - farmer.y, this.turkey.x - farmer.x);
      farmer.state = 'chase';
      farmer.lastSeen = { x: this.turkey.x, y: this.turkey.y };
      farmer.spottedFlash = 0.9;
      this.spottedBanner = 1.0;
      this.stage.corn[0].taken = true;
      this.stage.corn[1].taken = true;
      this.stage.key.taken = true;
      this.burst(560, 360, PALETTE.gold, 8, 100);
      this.frozen = true; // hold the staged chase for the screenshot
    } else if (this.shotMode === 'end') {
      this.startRun();
      this.score = 1240;
      this.cornCollected = 18;
      this.elapsed = 187;
      this.endRun(true);
    }
  }

  // ---- test hooks -------------------------------------------------------

  // Compact JSON snapshot of the live state, for headless play-testing.
  renderGameToText() {
    return JSON.stringify({
      mode: this.mode,
      stage: this.stageIndex + 1,
      stageName: this.stage.name,
      score: this.score,
      lives: this.turkey.lives,
      turkey: { x: Math.round(this.turkey.x), y: Math.round(this.turkey.y), hidden: this.turkey.hidden },
      farmers: this.farmers.map((f) => ({ x: Math.round(f.x), y: Math.round(f.y), state: f.state })),
      cornLeft: this.stage.corn.filter((c) => !c.taken).length,
      keyTaken: this.stage.key.taken,
      knives: this.knives.length,
      elapsed: Math.round(this.elapsed * 10) / 10,
    });
  }

  // Advance the simulation by ms milliseconds in fixed 1/60s steps.
  advanceTime(ms) {
    const steps = Math.round(ms / (1000 / 60));
    for (let i = 0; i < steps; i += 1) this.step(1 / 60);
    render(this.ctx, this);
  }

  // Teleport helpers for the deterministic play-test driver.
  teleport(x, y) {
    this.turkey.x = x;
    this.turkey.y = y;
  }

  setInputDirection(dx, dy) {
    // Feed a synthetic held key set for headless driving.
    this.input.keys.clear();
    if (dx < 0) this.input.keys.add('a');
    if (dx > 0) this.input.keys.add('d');
    if (dy < 0) this.input.keys.add('w');
    if (dy > 0) this.input.keys.add('s');
  }
}
