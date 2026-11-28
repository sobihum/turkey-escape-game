// Farmer Bram — patrol / chase / search AI with a vision cone and
// line-of-sight blocked by walls and haystacks. In the kitchen he also
// throws carving knives while chasing.

import { FARMER } from './config.js';
import { segmentHitsRect, segmentHitsCircle } from './levels.js';

export const FARMER_STATE = {
  PATROL: 'patrol',
  CHASE: 'chase',
  SEARCH: 'search',
};

export class Farmer {
  constructor(def) {
    this.x = def.x;
    this.y = def.y;
    this.radius = FARMER.radius;
    this.speed = def.speed || FARMER.patrolSpeed;
    this.waypoints = def.waypoints;
    this.waypointIndex = 0;
    this.angle = Math.atan2(
      this.waypoints[0].y - this.y,
      this.waypoints[0].x - this.x,
    );
    this.state = FARMER_STATE.PATROL;
    this.lastSeen = null;      // {x, y} where the turkey was last spotted
    this.loseSightTimer = 0;
    this.searchTimer = 0;
    this.throwsKnives = Boolean(def.throwsKnives);
    this.knifeTimer = 0;
    this.spottedFlash = 0;     // counts down after a fresh spot (for the "!" pop)
    this.walkPhase = 0;
    this.moving = false;
  }

  // True when the turkey is inside the vision cone with a clear line of sight.
  canSee(turkey, stage) {
    const dx = turkey.x - this.x;
    const dy = turkey.y - this.y;
    const dist = Math.hypot(dx, dy);
    if (dist > FARMER.visionRange) return false;
    const angleTo = Math.atan2(dy, dx);
    let diff = angleTo - this.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) > FARMER.visionHalfAngle && dist > 46) return false;
    // Walls block sight; haystacks/crates hide the turkey behind them.
    for (const wall of stage.walls) {
      if (segmentHitsRect(this.x, this.y, turkey.x, turkey.y, wall)) return false;
    }
    for (const hay of stage.haystacks) {
      if (segmentHitsCircle(this.x, this.y, turkey.x, turkey.y, hay.x, hay.y, hay.r * 0.85)) {
        return false;
      }
    }
    return true;
  }

  update(dt, turkey, stage, events) {
    this.spottedFlash = Math.max(0, this.spottedFlash - dt);
    this.knifeTimer = Math.max(0, this.knifeTimer - dt);

    const sees = turkey.alive && !turkey.hidden && this.canSee(turkey, stage);
    if (sees) {
      if (this.state !== FARMER_STATE.CHASE) {
        this.spottedFlash = 0.9;
        events.push({ type: 'spotted', x: this.x, y: this.y });
      }
      this.state = FARMER_STATE.CHASE;
      this.lastSeen = { x: turkey.x, y: turkey.y };
      this.loseSightTimer = 0;
    } else if (this.state === FARMER_STATE.CHASE) {
      this.loseSightTimer += dt;
      if (this.loseSightTimer >= FARMER.loseSightSeconds) {
        this.state = FARMER_STATE.SEARCH;
        this.searchTimer = FARMER.searchSeconds;
      }
    }

    if (this.state === FARMER_STATE.PATROL) {
      const target = this.waypoints[this.waypointIndex];
      this.moveToward(target.x, target.y, this.speed, dt, stage);
      if (Math.hypot(target.x - this.x, target.y - this.y) < 14) {
        this.waypointIndex = (this.waypointIndex + 1) % this.waypoints.length;
      }
    } else if (this.state === FARMER_STATE.CHASE) {
      const target = this.lastSeen;
      this.moveToward(target.x, target.y, FARMER.chaseSpeed, dt, stage);
      // Knife thrower: hurl a carving knife when close enough and cooled down.
      if (this.throwsKnives && this.knifeTimer <= 0) {
        const dist = Math.hypot(turkey.x - this.x, turkey.y - this.y);
        if (dist < 420) {
          events.push({
            type: 'throw-knife',
            x: this.x,
            y: this.y,
            angle: Math.atan2(turkey.y - this.y, turkey.x - this.x),
          });
          this.knifeTimer = FARMER.knifeCooldownSeconds;
        }
      }
    } else if (this.state === FARMER_STATE.SEARCH) {
      this.searchTimer -= dt;
      if (this.lastSeen) {
        this.moveToward(this.lastSeen.x, this.lastSeen.y, this.speed * 0.9, dt, stage);
      }
      if (this.searchTimer <= 0) {
        this.state = FARMER_STATE.PATROL;
        this.lastSeen = null;
      }
    }
  }

  // Steer toward a point with a limited turn rate, then step forward.
  // Sliding along walls keeps the farmer from getting stuck on corners.
  moveToward(tx, ty, speed, dt, stage) {
    const desired = Math.atan2(ty - this.y, tx - this.x);
    let diff = desired - this.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const maxTurn = FARMER.turnRate * dt;
    this.angle += Math.max(-maxTurn, Math.min(maxTurn, diff));

    const step = speed * dt;
    const nx = this.x + Math.cos(this.angle) * step;
    const ny = this.y + Math.sin(this.angle) * step;
    this.moving = true;
    this.walkPhase += dt * 10;
    if (!this.collides(nx, this.y, stage)) this.x = nx;
    if (!this.collides(this.x, ny, stage)) this.y = ny;
  }

  collides(x, y, stage) {
    for (const wall of stage.walls) {
      const closestX = Math.max(wall.x, Math.min(x, wall.x + wall.w));
      const closestY = Math.max(wall.y, Math.min(y, wall.y + wall.h));
      if (Math.hypot(x - closestX, y - closestY) < this.radius) return true;
    }
    // Farmers walk around the hot ovens too — they are not dinner.
    for (const oven of stage.ovens) {
      const closestX = Math.max(oven.x, Math.min(x, oven.x + oven.w));
      const closestY = Math.max(oven.y, Math.min(y, oven.y + oven.h));
      if (Math.hypot(x - closestX, y - closestY) < this.radius) return true;
    }
    return false;
  }
}
