// Stage layouts: walls, haystacks (hiding), ovens (hazards), corn, the gate key,
// the forest gate and each farmer's patrol route. Plus the small geometry
// helpers the farmer's line-of-sight and the collision code share.

export function rectsOverlapCircle(rect, cx, cy, radius) {
  const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy < radius * radius;
}

export function circleHitsRect(cx, cy, radius, rect) {
  return rectsOverlapCircle(rect, cx, cy, radius);
}

// Does segment (x1,y1)-(x2,y2) cross the axis-aligned rect?
export function segmentHitsRect(x1, y1, x2, y2, rect) {
  // Quick reject by bounding box.
  const minX = Math.min(x1, x2);
  const maxX = Math.max(x1, x2);
  const minY = Math.min(y1, y2);
  const maxY = Math.max(y1, y2);
  if (maxX < rect.x || minX > rect.x + rect.w || maxY < rect.y || minY > rect.y + rect.h) return false;
  if (x1 >= rect.x && x1 <= rect.x + rect.w && y1 >= rect.y && y1 <= rect.y + rect.h) return true;
  if (x2 >= rect.x && x2 <= rect.x + rect.w && y2 >= rect.y && y2 <= rect.y + rect.h) return true;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const edges = [
    [rect.x, rect.y, rect.x + rect.w, rect.y],
    [rect.x + rect.w, rect.y, rect.x + rect.w, rect.y + rect.h],
    [rect.x + rect.w, rect.y + rect.h, rect.x, rect.y + rect.h],
    [rect.x, rect.y + rect.h, rect.x, rect.y],
  ];
  for (const [ax, ay, bx, by] of edges) {
    const denom = (bx - ax) * dy - (by - ay) * dx;
    if (denom === 0) continue;
    const t = ((ax - x1) * dy - (ay - y1) * dx) / denom;
    const u = ((ax - x1) * (by - ay) - (ay - y1) * (bx - ax)) / denom;
    if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return true;
  }
  return false;
}

// Does segment (x1,y1)-(x2,y2) pass through the circle?
export function segmentHitsCircle(x1, y1, x2, y2, cx, cy, radius) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(cx - x1, cy - y1) < radius;
  let t = ((cx - x1) * dx + (cy - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const px = x1 + t * dx;
  const py = y1 + t * dy;
  return Math.hypot(cx - px, cy - py) < radius;
}

// Border fence walls shared by every stage (the playfield edge).
export function borderWalls() {
  return [
    { x: 0, y: 0, w: 1280, h: 24 },
    { x: 0, y: 696, w: 1280, h: 24 },
    { x: 0, y: 0, w: 24, h: 720 },
    { x: 1256, y: 0, w: 24, h: 720 },
  ];
}

function cornRow(y, xs) {
  return xs.map((x) => ({ x, y, taken: false }));
}

// Stage 1 — Farmyard: open grass, fences, haystacks to hide behind.
function stageFarmyard() {
  return {
    name: 'Farmyard',
    floor: 'grass',
    turkeyStart: { x: 90, y: 620 },
    key: { x: 1180, y: 90, taken: false },
    gate: { x: 1150, y: 300, w: 90, h: 120, label: 'FOREST GATE' },
    walls: [
      ...borderWalls(),
      { x: 300, y: 180, w: 220, h: 26 },   // fence run
      { x: 700, y: 420, w: 220, h: 26 },   // fence run
      { x: 520, y: 90, w: 26, h: 170 },    // barn wall stub
    ],
    haystacks: [
      { x: 240, y: 300, r: 52 },
      { x: 640, y: 200, r: 56 },
      { x: 880, y: 560, r: 52 },
      { x: 420, y: 520, r: 48 },
      { x: 1060, y: 220, r: 50 },
    ],
    ovens: [],
    corn: [
      ...cornRow(140, [180, 260, 340]),
      ...cornRow(360, [180, 560, 760, 980]),
      ...cornRow(600, [300, 620, 1080]),
      { x: 1150, y: 620, taken: false },
    ],
    farmers: [
      {
        x: 640, y: 360, speed: 150,
        waypoints: [
          { x: 200, y: 150 }, { x: 700, y: 150 }, { x: 1050, y: 350 },
          { x: 900, y: 600 }, { x: 400, y: 600 }, { x: 200, y: 400 },
        ],
      },
    ],
  };
}

// Stage 2 — Barn: wooden floor, stalls to weave through, two farmers, hot ovens.
function stageBarn() {
  return {
    name: 'Barn',
    floor: 'wood',
    turkeyStart: { x: 90, y: 620 },
    key: { x: 90, y: 90, taken: false },
    gate: { x: 1150, y: 300, w: 90, h: 120, label: 'BARN DOOR' },
    walls: [
      ...borderWalls(),
      { x: 300, y: 24, w: 26, h: 260 },
      { x: 300, y: 420, w: 26, h: 276 },
      { x: 620, y: 24, w: 26, h: 220 },
      { x: 620, y: 380, w: 26, h: 316 },
      { x: 940, y: 200, w: 26, h: 260 },
      { x: 940, y: 24, w: 26, h: 120 },
    ],
    haystacks: [
      { x: 200, y: 200, r: 54 },
      { x: 480, y: 560, r: 56 },
      { x: 800, y: 140, r: 50 },
      { x: 1100, y: 560, r: 52 },
    ],
    ovens: [
      { x: 480, y: 90, w: 84, h: 64 },
      { x: 800, y: 560, w: 84, h: 64 },
    ],
    corn: [
      ...cornRow(140, [180, 420, 540, 760]),
      ...cornRow(360, [140, 480, 700, 1060]),
      ...cornRow(620, [200, 540, 880, 1160]),
    ],
    farmers: [
      {
        x: 480, y: 300, speed: 158,
        waypoints: [
          { x: 150, y: 120 }, { x: 480, y: 120 }, { x: 480, y: 330 },
          { x: 150, y: 330 }, { x: 150, y: 600 }, { x: 480, y: 600 },
        ],
      },
      {
        x: 800, y: 420, speed: 158,
        waypoints: [
          { x: 800, y: 120 }, { x: 1120, y: 120 }, { x: 1120, y: 600 },
          { x: 800, y: 600 }, { x: 800, y: 330 }, { x: 1120, y: 330 },
        ],
      },
    ],
  };
}

// Stage 3 — Kitchen: tiled floor, tables and crates, three ovens, one fast
// knife-throwing farmer. The back door is the way out.
function stageKitchen() {
  return {
    name: 'Kitchen',
    floor: 'tile',
    turkeyStart: { x: 90, y: 620 },
    key: { x: 1180, y: 620, taken: false },
    gate: { x: 1150, y: 80, w: 90, h: 120, label: 'BACK DOOR' },
    walls: [
      ...borderWalls(),
      { x: 240, y: 140, w: 260, h: 40 },   // kitchen table
      { x: 240, y: 480, w: 260, h: 40 },   // kitchen table
      { x: 780, y: 300, w: 260, h: 40 },   // counter
      { x: 780, y: 120, w: 40, h: 120 },   // pantry wall
    ],
    haystacks: [
      // Crates play the hiding role in the kitchen.
      { x: 620, y: 180, r: 46 },
      { x: 620, y: 540, r: 46 },
      { x: 1080, y: 420, r: 46 },
    ],
    ovens: [
      { x: 60, y: 90, w: 88, h: 66 },
      { x: 560, y: 330, w: 88, h: 66 },
      { x: 1120, y: 520, w: 88, h: 66 },
    ],
    corn: [
      ...cornRow(110, [220, 420, 700, 980]),
      ...cornRow(260, [140, 420, 700, 900]),
      ...cornRow(430, [180, 420, 640, 1000]),
      ...cornRow(620, [180, 420, 700, 940]),
    ],
    farmers: [
      {
        x: 640, y: 360, speed: 185, throwsKnives: true,
        waypoints: [
          { x: 180, y: 100 }, { x: 640, y: 100 }, { x: 1080, y: 260 },
          { x: 1080, y: 600 }, { x: 640, y: 600 }, { x: 180, y: 420 },
        ],
      },
    ],
  };
}

export function buildStage(index) {
  const builders = [stageFarmyard, stageBarn, stageKitchen];
  const stage = builders[index]();
  // Deep-copy the mutable bits so a retry starts fresh.
  stage.corn = stage.corn.map((c) => ({ ...c }));
  stage.key = { ...stage.key };
  stage.farmers = stage.farmers.map((f) => ({
    ...f,
    waypoints: f.waypoints.map((w) => ({ ...w })),
  }));
  return stage;
}
