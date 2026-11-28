// Every pixel of Gobble's Great Escape is drawn here with canvas paths:
// the farm, the barn, the kitchen, Gobble, Farmer Bram, the hazards, the
// HUD and the title / pause / end screens. No images, no external assets.

import { CANVAS_W, CANVAS_H, PALETTE, FARMER, pxToMeters } from './config.js';
import { FARMER_STATE } from './farmer.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.closePath();
}

function drawLeaf(ctx, x, y, size, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.quadraticCurveTo(size, -size * 0.4, 0, size);
  ctx.quadraticCurveTo(-size, -size * 0.4, 0, -size);
  ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------- floors

function drawFloor(ctx, stage, time, rngState) {
  if (stage.floor === 'grass') {
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    // Mown stripes.
    ctx.fillStyle = PALETTE.grassDark;
    for (let i = 0; i < 9; i += 1) {
      if (i % 2 === 0) ctx.fillRect(0, i * 80, CANVAS_W, 80);
    }
    // Dirt path from the pen to the gate.
    ctx.fillStyle = PALETTE.dirt;
    ctx.beginPath();
    ctx.moveTo(90, 620);
    ctx.lineTo(1150, 360);
    ctx.lineTo(1150, 300);
    ctx.lineTo(90, 560);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.dirtLight;
    ctx.beginPath();
    ctx.moveTo(110, 610);
    ctx.lineTo(1150, 350);
    ctx.lineTo(1150, 315);
    ctx.lineTo(110, 580);
    ctx.closePath();
    ctx.fill();
  } else if (stage.floor === 'wood') {
    ctx.fillStyle = PALETTE.wood;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 2;
    for (let y = 24; y < CANVAS_H; y += 56) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CANVAS_W, y);
      ctx.stroke();
    }
    for (let x = 0; x < CANVAS_W; x += 140) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, CANVAS_H);
      ctx.stroke();
    }
    // Scattered straw.
    ctx.strokeStyle = PALETTE.straw;
    ctx.lineWidth = 2;
    for (const s of rngState.straw) {
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x + 14, s.y + 4);
      ctx.stroke();
    }
  } else {
    // Kitchen tiles.
    ctx.fillStyle = '#d9c8a8';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.strokeStyle = '#b8a67f';
    ctx.lineWidth = 2;
    for (let x = 24; x < CANVAS_W; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, CANVAS_H);
      ctx.stroke();
    }
    for (let y = 24; y < CANVAS_H; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CANVAS_W, y);
      ctx.stroke();
    }
    // Checkered accent band.
    for (let x = 24; x < CANVAS_W; x += 64) {
      ctx.fillStyle = ((x / 64) | 0) % 2 === 0 ? '#c0392b' : '#f7e8c8';
      ctx.fillRect(x, 24, 64, 32);
    }
  }

  // Drifting autumn leaves (pure decoration, seeded positions).
  for (const leaf of rngState.leaves) {
    const ly = (leaf.y + time * leaf.fall) % (CANVAS_H + 40) - 20;
    const lx = leaf.x + Math.sin(time * 0.7 + leaf.phase) * 18;
    drawLeaf(ctx, lx, ly, leaf.size, leaf.angle + time * 0.3, leaf.color);
  }
}

function drawWalls(ctx, stage) {
  for (const wall of stage.walls) {
    ctx.fillStyle = PALETTE.wall;
    ctx.fillRect(wall.x, wall.y, wall.w, wall.h);
    ctx.fillStyle = PALETTE.wallTop;
    if (wall.w >= wall.h) {
      ctx.fillRect(wall.x, wall.y, wall.w, 6);
    } else {
      ctx.fillRect(wall.x, wall.y, 6, wall.h);
    }
  }
}

function drawHaystack(ctx, hay, time) {
  ctx.save();
  ctx.translate(hay.x, hay.y);
  const wobble = Math.sin(time * 1.3 + hay.x) * 0.02;
  ctx.rotate(wobble);
  ctx.fillStyle = PALETTE.hayDark;
  ellipse(ctx, 0, 4, hay.r + 3, hay.r * 0.85 + 3);
  ctx.fill();
  ctx.fillStyle = PALETTE.hay;
  ellipse(ctx, 0, 0, hay.r, hay.r * 0.85);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hayDark;
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(i * hay.r * 0.32, -hay.r * 0.6);
    ctx.quadraticCurveTo(i * hay.r * 0.4, 0, i * hay.r * 0.28, hay.r * 0.62);
    ctx.stroke();
  }
  ctx.restore();
}

function drawOven(ctx, oven, time) {
  const glow = 0.5 + Math.sin(time * 6 + oven.x) * 0.2;
  // Hot floor glow around the oven.
  ctx.fillStyle = `rgba(255, 120, 20, ${0.18 + glow * 0.12})`;
  ellipse(ctx, oven.x + oven.w / 2, oven.y + oven.h / 2, oven.w * 0.85, oven.h * 0.95);
  ctx.fill();
  // Iron body.
  ctx.fillStyle = '#3a3f45';
  roundRect(ctx, oven.x, oven.y, oven.w, oven.h, 8);
  ctx.fill();
  ctx.fillStyle = '#565d66';
  ctx.fillRect(oven.x + 6, oven.y + 6, oven.w - 12, 12);
  // Fire window.
  ctx.fillStyle = PALETTE.fire;
  roundRect(ctx, oven.x + 12, oven.y + 26, oven.w - 24, oven.h - 34, 5);
  ctx.fill();
  ctx.fillStyle = PALETTE.fireCore;
  ellipse(ctx, oven.x + oven.w / 2, oven.y + oven.h - 14, (oven.w - 30) / 2, 8 + glow * 4);
  ctx.fill();
  // Warning chevrons.
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOT!', oven.x + oven.w / 2, oven.y - 6);
}

function drawCorn(ctx, corn, time) {
  const bob = Math.sin(time * 3 + corn.x * 0.05) * 2;
  ctx.save();
  ctx.translate(corn.x, corn.y + bob);
  ctx.fillStyle = PALETTE.greenDark;
  ctx.beginPath();
  ctx.moveTo(-8, 6);
  ctx.quadraticCurveTo(-14, -10, -4, -14);
  ctx.quadraticCurveTo(0, -4, 0, 6);
  ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  ellipse(ctx, 2, 0, 7, 12);
  ctx.fill();
  ctx.strokeStyle = '#d9a521';
  ctx.lineWidth = 1;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(2 + i * 4, -10);
    ctx.lineTo(2 + i * 4, 10);
    ctx.stroke();
  }
  ctx.restore();
}

function drawKey(ctx, key, time) {
  const bob = Math.sin(time * 4) * 3;
  ctx.save();
  ctx.translate(key.x, key.y + bob);
  ctx.fillStyle = 'rgba(255, 207, 63, 0.25)';
  ellipse(ctx, 0, 0, 26, 26);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, -4, 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.lineTo(0, 20);
  ctx.moveTo(0, 14);
  ctx.lineTo(8, 14);
  ctx.moveTo(0, 20);
  ctx.lineTo(8, 20);
  ctx.stroke();
  ctx.restore();
}

function drawGate(ctx, gate, open, time) {
  const cx = gate.x + gate.w / 2;
  const cy = gate.y + gate.h / 2;
  if (open) {
    ctx.fillStyle = '#7ee787';
    ctx.fillRect(gate.x, gate.y, gate.w, gate.h);
    ctx.fillStyle = '#1d5c2e';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('OPEN!', cx, cy - 4);
    ctx.fillText('RUN!', cx, cy + 14);
    ctx.strokeStyle = '#1d5c2e';
    ctx.lineWidth = 3;
    ctx.strokeRect(gate.x, gate.y, gate.w, gate.h);
  } else {
    // Wooden gate with a padlock.
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(gate.x, gate.y, gate.w, gate.h);
    ctx.fillStyle = PALETTE.wood;
    for (let i = 0; i < 4; i += 1) {
      ctx.fillRect(gate.x + 6, gate.y + 8 + i * 28, gate.w - 12, 20);
    }
    ctx.strokeStyle = '#2b1d0e';
    ctx.lineWidth = 3;
    ctx.strokeRect(gate.x, gate.y, gate.w, gate.h);
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2b1d0e';
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.cream;
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LOCKED', cx, gate.y - 8);
  }
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(gate.label, cx, gate.y + gate.h + 18);
}

// ---------------------------------------------------------------- actors

function drawTurkey(ctx, turkey, time) {
  if (!turkey.alive) return;
  // Blink while invulnerable.
  if (turkey.invuln > 0 && Math.floor(time * 12) % 2 === 0) return;
  const squash = turkey.squash;
  const wobble = turkey.moving ? Math.sin(turkey.walkPhase) * 3 : Math.sin(time * 2) * 1;
  ctx.save();
  ctx.translate(turkey.x, turkey.y + wobble * 0.4);
  ctx.rotate(turkey.angle + Math.PI / 2);
  ctx.scale(1 + squash * 0.12, 1 - squash * 0.1);
  // Tail fan.
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.rotate(i * 0.32);
    ctx.fillStyle = i % 2 === 0 ? PALETTE.brown : PALETTE.orange;
    ellipse(ctx, 0, -26, 7, 16);
    ctx.fill();
    ctx.fillStyle = PALETTE.cream;
    ellipse(ctx, 0, -34, 3, 6);
    ctx.fill();
    ctx.restore();
  }
  // Body.
  ctx.fillStyle = PALETTE.brown;
  ellipse(ctx, 0, 0, 17, 20);
  ctx.fill();
  ctx.fillStyle = PALETTE.brownDark;
  ellipse(ctx, 0, 6, 13, 12);
  ctx.fill();
  // Wing.
  ctx.fillStyle = PALETTE.orangeDark;
  ellipse(ctx, -12, 2, 6, 11);
  ctx.fill();
  // Head + beak + wattle.
  ctx.fillStyle = '#8a5a3b';
  ctx.beginPath();
  ctx.arc(0, -22, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.red;
  ellipse(ctx, 3, -14, 3, 6);
  ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.moveTo(-8, -24);
  ctx.lineTo(-16, -20);
  ctx.lineTo(-8, -19);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1d1d1d';
  ctx.beginPath();
  ctx.arc(-3, -24, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Hiding hint: a little "hidden" shimmer.
  if (turkey.hidden) {
    ctx.fillStyle = 'rgba(247, 232, 200, 0.85)';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HIDDEN', turkey.x, turkey.y - 34);
  }
}

function drawFarmer(ctx, farmer, time) {
  const chasing = farmer.state === FARMER_STATE.CHASE;
  const searching = farmer.state === FARMER_STATE.SEARCH;
  // Vision cone.
  ctx.save();
  ctx.translate(farmer.x, farmer.y);
  ctx.rotate(farmer.angle);
  const coneColor = chasing ? 'rgba(255, 59, 48, 0.20)' : 'rgba(255, 207, 63, 0.13)';
  ctx.fillStyle = coneColor;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, FARMER.visionRange, -FARMER.visionHalfAngle, FARMER.visionHalfAngle);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  const wobble = farmer.moving ? Math.sin(farmer.walkPhase) * 2 : 0;
  ctx.save();
  ctx.translate(farmer.x, farmer.y + wobble * 0.3);
  ctx.rotate(farmer.angle + Math.PI / 2);
  // Legs (overalls).
  ctx.fillStyle = PALETTE.blueDark;
  ctx.fillRect(-10, 6, 8, 14);
  ctx.fillRect(2, 6, 8, 14);
  // Body / overalls.
  ctx.fillStyle = PALETTE.blue;
  roundRect(ctx, -15, -12, 30, 26, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.red;
  ctx.fillRect(-15, -6, 30, 8);
  // Arms.
  ctx.fillStyle = '#e8b48a';
  ctx.beginPath();
  ctx.arc(-17, -2, 5, 0, Math.PI * 2);
  ctx.arc(17, -2, 5, 0, Math.PI * 2);
  ctx.fill();
  // Head.
  ctx.fillStyle = '#e8b48a';
  ctx.beginPath();
  ctx.arc(0, -20, 10, 0, Math.PI * 2);
  ctx.fill();
  // Straw hat.
  ctx.fillStyle = PALETTE.straw;
  ellipse(ctx, 0, -26, 17, 5);
  ctx.fill();
  ctx.fillStyle = PALETTE.hayDark;
  ellipse(ctx, 0, -29, 9, 5);
  ctx.fill();
  // Angry eyes when chasing.
  ctx.fillStyle = '#1d1d1d';
  ctx.beginPath();
  ctx.arc(-4, -22, 1.6, 0, Math.PI * 2);
  ctx.arc(4, -22, 1.6, 0, Math.PI * 2);
  ctx.fill();
  if (chasing) {
    ctx.strokeStyle = '#1d1d1d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-7, -26);
    ctx.lineTo(-2, -24);
    ctx.moveTo(7, -26);
    ctx.lineTo(2, -24);
    ctx.stroke();
  }
  ctx.restore();

  // "!" pop when freshly spotted, "?" while searching.
  if (farmer.spottedFlash > 0) {
    ctx.save();
    ctx.translate(farmer.x, farmer.y - 46);
    ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.alert;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 5;
    ctx.strokeText('!', 0, 0);
    ctx.fillText('!', 0, 0);
    ctx.restore();
  } else if (searching) {
    ctx.save();
    ctx.translate(farmer.x, farmer.y - 46);
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.gold;
    ctx.strokeStyle = '#2b1d0e';
    ctx.lineWidth = 4;
    ctx.strokeText('?', 0, 0);
    ctx.fillText('?', 0, 0);
    ctx.restore();
  }
}

function drawKnife(ctx, knife) {
  ctx.save();
  ctx.translate(knife.x, knife.y);
  ctx.rotate(knife.spin);
  ctx.fillStyle = PALETTE.knife;
  ctx.beginPath();
  ctx.moveTo(-14, -3);
  ctx.lineTo(10, -3);
  ctx.lineTo(16, 0);
  ctx.lineTo(10, 3);
  ctx.lineTo(-14, 3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.brownDark;
  ctx.fillRect(-20, -3, 7, 6);
  ctx.restore();
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, floaters) {
  for (const f of floaters) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = f.color;
    ctx.strokeStyle = '#2b1d0e';
    ctx.lineWidth = 4;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------- HUD

function drawHearts(ctx, lives, maxLives) {
  for (let i = 0; i < maxLives; i += 1) {
    const x = 24 + i * 30;
    const y = 26;
    ctx.fillStyle = i < lives ? PALETTE.red : 'rgba(247, 232, 200, 0.25)';
    ctx.beginPath();
    ctx.moveTo(x, y + 8);
    ctx.bezierCurveTo(x - 10, y - 2, x - 6, y - 12, x, y - 5);
    ctx.bezierCurveTo(x + 6, y - 12, x + 10, y - 2, x, y + 8);
    ctx.fill();
  }
}

export function drawHud(ctx, game) {
  const stage = game.stage;
  const turkey = game.turkey;
  ctx.fillStyle = PALETTE.hudBg;
  roundRect(ctx, 12, 10, 420, 58, 10);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`SCORE ${game.score}`, 100, 34);
  ctx.font = '16px sans-serif';
  ctx.fillText(`Stage ${game.stageIndex + 1}/3 · ${stage.name}`, 100, 56);
  drawHearts(ctx, turkey.lives, 3);

  // Right side: distance to gate, key, timer.
  const dist = pxToMeters(Math.hypot(turkey.x - (stage.gate.x + stage.gate.w / 2), turkey.y - (stage.gate.y + stage.gate.h / 2)));
  ctx.fillStyle = PALETTE.hudBg;
  roundRect(ctx, CANVAS_W - 452, 10, 440, 58, 10);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`GATE ${dist}m`, CANVAS_W - 200, 34);
  ctx.font = '16px sans-serif';
  const keyText = stage.key.taken ? 'KEY ✓' : 'KEY ✗ — find it!';
  ctx.fillStyle = stage.key.taken ? '#7ee787' : PALETTE.gold;
  ctx.fillText(keyText, CANVAS_W - 200, 56);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(formatTime(game.elapsed), CANVAS_W - 28, 34);
  ctx.font = '14px sans-serif';
  ctx.fillText(game.muted ? 'MUTED (M)' : 'M mute', CANVAS_W - 28, 56);

  // Stage banner when a stage just started.
  if (game.stageBanner > 0) {
    ctx.globalAlpha = Math.min(1, game.stageBanner);
    ctx.font = 'bold 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.cream;
    ctx.strokeStyle = '#2b1d0e';
    ctx.lineWidth = 8;
    const label = `STAGE ${game.stageIndex + 1} — ${stage.name.toUpperCase()}`;
    ctx.strokeText(label, CANVAS_W / 2, 150);
    ctx.fillText(label, CANVAS_W / 2, 150);
    ctx.font = '20px sans-serif';
    const hint = game.stageIndex === 0
      ? 'Grab the KEY, then run to the FOREST GATE — don\'t let Bram see you!'
      : game.stageIndex === 1
        ? 'Two farmers now. Haystacks hide you. Ovens burn!'
        : 'Bram throws carving knives now. The BACK DOOR is freedom!';
    ctx.strokeText(hint, CANVAS_W / 2, 184);
    ctx.fillText(hint, CANVAS_W / 2, 184);
    ctx.globalAlpha = 1;
  }

  // "SPOTTED!" flash banner.
  if (game.spottedBanner > 0) {
    ctx.globalAlpha = Math.min(1, game.spottedBanner);
    ctx.font = 'bold 52px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.alert;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 8;
    ctx.strokeText('SPOTTED!', CANVAS_W / 2, 250);
    ctx.fillText('SPOTTED!', CANVAS_W / 2, 250);
    ctx.globalAlpha = 1;
  }
}

export function formatTime(seconds) {
  const total = Math.floor(seconds);
  const minutes = Math.floor(total / 60);
  const secs = total % 60;
  return `${minutes}:${String(secs).padStart(2, '0')}`;
}

// ---------------------------------------------------------------- screens

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(43, 29, 14, 0.82)';
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 3;
  ctx.stroke();
}

function drawTitleScreen(ctx, game, time) {
  // Warm autumn backdrop with falling leaves.
  const gradient = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  gradient.addColorStop(0, '#7a4a1f');
  gradient.addColorStop(0.6, '#a8642a');
  gradient.addColorStop(1, '#5d7a3a');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  for (const leaf of game.decoration.leaves) {
    const ly = (leaf.y + time * leaf.fall) % (CANVAS_H + 40) - 20;
    const lx = leaf.x + Math.sin(time * 0.7 + leaf.phase) * 18;
    drawLeaf(ctx, lx, ly, leaf.size * 1.4, leaf.angle + time * 0.3, leaf.color);
  }
  // A big friendly turkey mascot.
  ctx.save();
  ctx.translate(240, 380);
  ctx.scale(2.4, 2.4);
  ctx.rotate(Math.sin(time * 1.5) * 0.05);
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.rotate(i * 0.32);
    ctx.fillStyle = i % 2 === 0 ? PALETTE.brown : PALETTE.orange;
    ellipse(ctx, 0, -26, 7, 16);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = PALETTE.brown;
  ellipse(ctx, 0, 0, 17, 20);
  ctx.fill();
  ctx.fillStyle = '#8a5a3b';
  ctx.beginPath();
  ctx.arc(0, -22, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.red;
  ellipse(ctx, 3, -14, 3, 6);
  ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.moveTo(-8, -24);
  ctx.lineTo(-16, -20);
  ctx.lineTo(-8, -19);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1d1d1d';
  ctx.beginPath();
  ctx.arc(-3, -24, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  panel(ctx, 420, 90, 740, 540);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 58px sans-serif';
  ctx.fillText("GOBBLE'S", 790, 170);
  ctx.fillText('GREAT ESCAPE', 790, 230);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = '20px sans-serif';
  ctx.fillText('Thanksgiving night. Farmer Bram has picked YOU', 790, 285);
  ctx.fillText('for dinner. Sneak past him, dodge the oven', 790, 313);
  ctx.fillText('and the carving knife — and run for the forest!', 790, 341);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '17px sans-serif';
  ctx.fillText('WASD / Arrows — waddle   ·   Click — walk there', 790, 400);
  ctx.fillText('Hide behind haystacks   ·   Grab the KEY, reach the GATE', 790, 428);
  ctx.fillText('P pause   ·   M mute   ·   R restart   ·   F fullscreen', 790, 456);
  // Start button (pulses gently).
  const pulse = 1 + Math.sin(time * 3) * 0.04;
  ctx.save();
  ctx.translate(790, 540);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = PALETTE.orange;
  roundRect(ctx, -150, -32, 300, 64, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.cream;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('▶  START ESCAPE', 0, 10);
  ctx.restore();
  ctx.fillStyle = PALETTE.creamDark;
  ctx.font = '15px sans-serif';
  ctx.fillText('or press ENTER', 790, 600);
  if (game.bestScore > 0) {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(`Best score: ${game.bestScore}`, 790, 628);
  }
}

function drawPauseScreen(ctx) {
  ctx.fillStyle = 'rgba(20, 12, 4, 0.6)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  panel(ctx, 440, 260, 400, 200);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 40px sans-serif';
  ctx.fillText('PAUSED', 640, 330);
  ctx.font = '18px sans-serif';
  ctx.fillText('P / Esc to keep escaping', 640, 380);
  ctx.fillText('R to restart the run', 640, 410);
}

function drawEndScreen(ctx, game) {
  const escaped = game.mode === 'escaped';
  const gradient = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  if (escaped) {
    gradient.addColorStop(0, '#1d5c2e');
    gradient.addColorStop(1, '#2f7a3a');
  } else {
    gradient.addColorStop(0, '#5c1a12');
    gradient.addColorStop(1, '#7a2a1a');
  }
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  for (const leaf of game.decoration.leaves) {
    drawLeaf(ctx, leaf.x, (leaf.y * 3) % CANVAS_H, leaf.size, leaf.angle, leaf.color);
  }
  panel(ctx, 340, 110, 600, 500);
  ctx.textAlign = 'center';
  if (escaped) {
    ctx.fillStyle = '#7ee787';
    ctx.font = 'bold 62px sans-serif';
    ctx.fillText('ESCAPED!', 640, 210);
    ctx.fillStyle = PALETTE.cream;
    ctx.font = '22px sans-serif';
    ctx.fillText('Gobble made it to the forest —', 640, 265);
    ctx.fillText('no turkey dinner tonight!', 640, 295);
  } else {
    ctx.fillStyle = PALETTE.alert;
    ctx.font = 'bold 62px sans-serif';
    ctx.fillText('CAUGHT!', 640, 210);
    ctx.fillStyle = PALETTE.cream;
    ctx.font = '22px sans-serif';
    ctx.fillText('Farmer Bram got his Thanksgiving dinner…', 640, 265);
    ctx.fillText('Better luck next run, Gobble.', 640, 295);
  }
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`SCORE  ${game.score}`, 640, 370);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = '20px sans-serif';
  ctx.fillText(`Time  ${formatTime(game.elapsed)}`, 640, 408);
  ctx.fillText(`Corn collected  ${game.cornCollected}`, 640, 438);
  if (game.score > game.bestScore) {
    ctx.fillStyle = '#7ee787';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('★ NEW BEST SCORE! ★', 640, 478);
  }
  const pulse = 1 + Math.sin(game.time * 3) * 0.04;
  ctx.save();
  ctx.translate(640, 545);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = PALETTE.orange;
  roundRect(ctx, -170, -30, 340, 60, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.cream;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(escaped ? '↻  PLAY AGAIN' : '↻  TRY AGAIN', 0, 9);
  ctx.restore();
  ctx.fillStyle = PALETTE.creamDark;
  ctx.font = '15px sans-serif';
  ctx.fillText('or press ENTER / R', 640, 600);
}

// ---------------------------------------------------------------- entry

export function render(ctx, game) {
  const time = game.time;
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

  if (game.mode === 'title') {
    drawTitleScreen(ctx, game, time);
    return;
  }
  if (game.mode === 'caught' || game.mode === 'escaped') {
    drawEndScreen(ctx, game);
    return;
  }

  // Playing / paused: draw the world.
  ctx.save();
  if (game.shake > 0) {
    ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
  }
  drawFloor(ctx, game.stage, time, game.decoration);
  drawGate(ctx, game.stage.gate, game.stage.key.taken, time);
  for (const oven of game.stage.ovens) drawOven(ctx, oven, time);
  drawWalls(ctx, game.stage);
  for (const hay of game.stage.haystacks) drawHaystack(ctx, hay, time);
  for (const corn of game.stage.corn) {
    if (!corn.taken) drawCorn(ctx, corn, time);
  }
  if (!game.stage.key.taken) drawKey(ctx, game.stage.key, time);
  for (const farmer of game.farmers) drawFarmer(ctx, farmer, time);
  for (const knife of game.knives) drawKnife(ctx, knife);
  drawTurkey(ctx, game.turkey, time);
  drawParticles(ctx, game.particles);
  drawFloaters(ctx, game.floaters);
  ctx.restore();

  drawHud(ctx, game);
  if (game.mode === 'paused') drawPauseScreen(ctx);
}
