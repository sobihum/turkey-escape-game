// Gobble's Great Escape — shared constants, stage configs and the autumn palette.
// Every number the game tunes lives here so the other modules stay small and honest.

export const CANVAS_W = 1280;
export const CANVAS_H = 720;
export const TILE = 40;

export const PALETTE = {
  grass: '#5d7a3a',
  grassDark: '#4c6630',
  dirt: '#8a6b45',
  dirtLight: '#a08050',
  wood: '#7a5230',
  woodDark: '#5e3d22',
  wall: '#6b4a2f',
  wallTop: '#8a5f3c',
  hay: '#e0b64f',
  hayDark: '#c99a2e',
  orange: '#e07b2e',
  orangeDark: '#b85e1d',
  cream: '#f7e8c8',
  creamDark: '#e8d5a8',
  red: '#c0392b',
  redDark: '#96281b',
  brown: '#6b4423',
  brownDark: '#4e3018',
  greenDark: '#2f4a24',
  blue: '#3b6ea5',
  blueDark: '#2c5480',
  straw: '#f2d06b',
  fire: '#ff8c1a',
  fireCore: '#ffd23f',
  knife: '#dfe6ea',
  knifeDark: '#9aa5ad',
  text: '#2b1d0e',
  hudBg: 'rgba(43, 29, 14, 0.72)',
  hudText: '#f7e8c8',
  alert: '#ff3b30',
  gold: '#ffcf3f',
};

export const PLAYER = {
  radius: 20,
  speed: 235,          // px/s — a touch faster than a patrolling farmer
  chaseEscapeSpeed: 250,
  lives: 3,
  invulnSeconds: 2.0,
  knockback: 260,
};

export const FARMER = {
  radius: 22,
  patrolSpeed: 150,
  chaseSpeed: 262,     // faster than the turkey in a straight line...
  turnRate: 3.4,       // ...but turns slower, so corners save the turkey
  visionRange: 300,
  visionHalfAngle: 0.62, // ~71 degrees total cone
  loseSightSeconds: 2.0,
  searchSeconds: 3.0,
  knifeCooldownSeconds: 2.6,
  knifeSpeed: 420,
};

export const SCORING = {
  corn: 10,
  key: 50,
  stageClear: 150,
  escapeBonus: 500,
  timeBonusPerSecond: 5,
};

export const STAGE_NAMES = ['Farmyard', 'Barn', 'Kitchen'];
export const STAGE_COUNT = 3;

// Gate distance in "meters" shown on the HUD (1 m = 20 px).
export function pxToMeters(px) {
  return Math.max(0, Math.round(px / 20));
}
