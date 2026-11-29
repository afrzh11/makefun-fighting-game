// Clash of Embers — shared constants, fighter definitions and the move table.
// One clear job: every number the combat system uses lives here, so tuning
// the match-up means editing this file and nothing else.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 600;
export const ARENA_LEFT = 70;
export const ARENA_RIGHT = VIEW_W - 70;
export const ROUND_TIME = 60;
export const MAX_HEALTH = 100;
export const MAX_METER = 100;
export const ROUNDS_TO_WIN = 2;

// A move: how far it reaches, how hard it hits, and how long each phase lasts
// (frames at 60fps). Distinct reach and recovery per move is the whole match-up.
export const MOVES = {
  jab:   { range: 78,  damage: 5,  startup: 4,  active: 3,  recovery: 9,  knockback: 5,  meterGain: 8 },
  kick:  { range: 118, damage: 9,  startup: 9,  active: 4,  recovery: 15, knockback: 9,  meterGain: 12 },
  sweep: { range: 100, damage: 7,  startup: 12, active: 4, recovery: 18, knockback: 12, meterGain: 10 },
};

export const SPECIAL = {
  koba:    { name: 'Ember Boulder', damage: 14, startup: 15, active: 6, recovery: 22, cost: 50, speed: 6.5, size: 26, color: '#ff7a2a' },
  zephyr:  { name: 'Gale Slice',    damage: 12, startup: 11, active: 6, recovery: 18, cost: 50, speed: 11,  size: 18, color: '#7fe8ff' },
};

// Fighter definitions: silhouette, palette and tempo. Koba is the heavy
// brawler (slow feet, hard hands); Zephyr is the quick striker (fast feet,
// longer kicks, weaker punches). Same health, different match-up.
export const FIGHTERS = {
  koba: {
    id: 'koba',
    name: 'KOBA',
    title: 'the Stone Ember',
    color: '#c98a4b',
    dark: '#6e4520',
    accent: '#ff7a2a',
    skin: '#8a6a4a',
    height: 250,
    width: 96,
    walkSpeed: 2.3,
    jumpSpeed: 13.5,
    jabDamage: 6,
    kickDamage: 11,
    special: SPECIAL.koba,
  },
  zephyr: {
    id: 'zephyr',
    name: 'ZEPHYR',
    title: 'the Gale Dancer',
    color: '#39c2c9',
    dark: '#14555e',
    accent: '#7fe8ff',
    skin: '#d8e8e6',
    height: 218,
    width: 70,
    walkSpeed: 3.6,
    jumpSpeed: 15,
    jabDamage: 4,
    kickDamage: 9,
    special: SPECIAL.zephyr,
  },
};

// Keyboard map. Player 1 (left, Koba) uses WASD + F/G/H; Player 2 (right,
// Zephyr) uses the arrows + comma/period/slash. Mouse clicks the buttons.
export const KEYS = {
  p1: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', jab: 'KeyF', kick: 'KeyG', special: 'KeyH' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', jab: 'Comma', kick: 'Period', special: 'Slash' },
};

export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a, b, t) => a + (b - a) * t;
