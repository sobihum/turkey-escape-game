// Gobble the turkey — movement, lives, brief invulnerability after a hit,
// knockback, and the squash-and-stretch waddle that sells the run.

import { PLAYER } from './config.js';
import { circleHitsRect } from './levels.js';

export class Turkey {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.radius = PLAYER.radius;
    this.angle = -Math.PI / 2; // facing up at spawn
    this.lives = PLAYER.lives;
    this.alive = true;
    this.invuln = 0;          // seconds of blinking safety left
    this.hidden = false;      // standing behind a haystack / crate
    this.squash = 0;          // 1 right after a step, decays to 0
    this.walkPhase = 0;
    this.moving = false;
    this.stepTimer = 0;
  }

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.angle = -Math.PI / 2;
    this.invuln = 0;
    this.hidden = false;
    this.alive = true;
    this.squash = 0;
    this.moving = false;
  }

  // Move by a unit vector; slide along walls instead of stopping dead.
  move(dir, dt, stage) {
    if (!this.alive) return;
    const speed = PLAYER.speed;
    const nx = this.x + dir.x * speed * dt;
    const ny = this.y + dir.y * speed * dt;
    this.moving = true;
    this.angle = Math.atan2(dir.y, dir.x);
    this.walkPhase += dt * 11;
    this.squash = 1;
    this.stepTimer -= dt;
    if (!this.collides(nx, this.y, stage)) this.x = nx;
    if (!this.collides(this.x, ny, stage)) this.y = ny;
  }

  collides(x, y, stage) {
    for (const wall of stage.walls) {
      if (circleHitsRect(x, y, this.radius, wall)) return true;
    }
    for (const oven of stage.ovens) {
      if (circleHitsRect(x, y, this.radius, oven)) return true;
    }
    return false;
  }

  // Standing behind a haystack breaks the farmer's line of sight.
  updateHiding(stage) {
    this.hidden = false;
    for (const hay of stage.haystacks) {
      if (Math.hypot(this.x - hay.x, this.y - hay.y) < hay.r + this.radius * 0.4) {
        this.hidden = true;
        return;
      }
    }
  }

  update(dt) {
    this.invuln = Math.max(0, this.invuln - dt);
    this.squash = Math.max(0, this.squash - dt * 6);
  }

  // Take one hit: lose a life, blink, and get knocked away from the source.
  // Returns true when this hit caught the turkey for good (0 lives left).
  hurt(sourceX, sourceY) {
    if (this.invuln > 0 || !this.alive) return false;
    this.lives -= 1;
    this.invuln = PLAYER.invulnSeconds;
    const dx = this.x - sourceX;
    const dy = this.y - sourceY;
    const len = Math.hypot(dx, dy) || 1;
    this.x += (dx / len) * 34;
    this.y += (dy / len) * 34;
    if (this.lives <= 0) {
      this.alive = false;
      return true;
    }
    return false;
  }
}
