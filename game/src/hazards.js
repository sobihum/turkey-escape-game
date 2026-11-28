// Hazards: thrown carving knives and the glowing-hot ovens.
// A knife flies straight until it hits a wall or the turkey; an oven is a
// hot floor zone that burns on contact (with a per-oven cooldown so one
// touch is one hit, not a drain).

import { FARMER } from './config.js';
import { circleHitsRect, segmentHitsRect } from './levels.js';

export class Knife {
  constructor(x, y, angle) {
    this.x = x;
    this.y = y;
    this.vx = Math.cos(angle) * FARMER.knifeSpeed;
    this.vy = Math.sin(angle) * FARMER.knifeSpeed;
    this.angle = angle;
    this.spin = 0;
    this.dead = false;
    this.radius = 10;
  }

  update(dt, stage) {
    const nx = this.x + this.vx * dt;
    const ny = this.y + this.vy * dt;
    this.spin += dt * 14;
    for (const wall of stage.walls) {
      if (segmentHitsRect(this.x, this.y, nx, ny, wall)) {
        this.dead = true;
        return;
      }
    }
    this.x = nx;
    this.y = ny;
    if (this.x < 0 || this.x > 1280 || this.y < 0 || this.y > 720) this.dead = true;
  }
}

export class OvenField {
  constructor(stage) {
    // Per-oven hit cooldown, keyed by oven index.
    this.cooldowns = stage.ovens.map(() => 0);
  }

  update(dt, turkey, stage, events) {
    for (let i = 0; i < stage.ovens.length; i += 1) {
      this.cooldowns[i] = Math.max(0, this.cooldowns[i] - dt);
      const oven = stage.ovens[i];
      if (this.cooldowns[i] > 0) continue;
      if (circleHitsRect(turkey.x, turkey.y, turkey.radius * 0.8, oven)) {
        this.cooldowns[i] = 1.2;
        events.push({ type: 'oven-burn', x: turkey.x, y: turkey.y, oven });
      }
    }
  }
}
