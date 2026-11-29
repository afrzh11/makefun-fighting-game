// Clash of Embers — the Fighter.
// One clear job: one combatant's body, physics and move state. It walks,
// jumps, blocks, throws jabs, kicks and a special, takes hits, and reports
// what it did this frame so the match can spark, shake and sound it.

import { ARENA_LEFT, ARENA_RIGHT, FIGHTERS, GROUND_Y, MAX_HEALTH, MAX_METER, MOVES, clamp } from './config.js';

const GRAVITY = 0.85;
const HITSTUN_JAB = 10;
const HITSTUN_KICK = 16;

export class Fighter {
  constructor(defId, x, facing) {
    this.def = FIGHTERS[defId];
    this.x = x;
    this.y = GROUND_Y;
    this.vy = 0;
    this.facing = facing; // +1 faces right, -1 faces left
    this.health = MAX_HEALTH;
    this.meter = 0;
    this.roundsWon = 0;
    this.state = 'idle'; // idle | walk | jump | block | attack | hit | down | win | lose
    this.move = null; // active move key: jab | kick | sweep | special
    this.moveFrame = 0;
    this.hitstun = 0;
    this.blockstun = 0;
    this.walkCycle = 0;
    this.attackHasHit = false;
    this.specialCooldown = 0;
    this.flash = 0; // white flash frames after taking a hit
    this.buffer = null; // attack pressed while busy, fired when free
  }

  get width() { return this.def.width; }
  get height() { return this.def.height; }
  get alive() { return this.health > 0; }
  get onGround() { return this.y >= GROUND_Y; }
  get busy() { return this.state === 'attack' || this.hitstun > 0 || this.blockstun > 0 || this.state === 'down'; }

  frontEdge() { return this.x + this.facing * (this.width / 2); }
  bodyLeft() { return this.x - this.width / 2; }
  bodyRight() { return this.x + this.width / 2; }

  resetRound(x, facing) {
    this.x = x;
    this.y = GROUND_Y;
    this.vy = 0;
    this.facing = facing;
    this.health = MAX_HEALTH;
    this.meter = Math.min(this.meter, MAX_METER);
    this.state = 'idle';
    this.move = null;
    this.moveFrame = 0;
    this.hitstun = 0;
    this.blockstun = 0;
    this.attackHasHit = false;
    this.flash = 0;
    this.buffer = null;
  }

  startMove(key) {
    this.move = key;
    this.moveFrame = 0;
    this.state = 'attack';
    this.attackHasHit = false;
    if (key === 'special') this.specialCooldown = 50;
  }

  // One frame of this fighter. `act` is the player's input for the frame,
  // `foe` the opponent (for facing and hit checks). Returns an event object
  // the match consumes: { type: 'hit'|'blocked'|'whiff'|'special', ... }.
  update(act, foe) {
    if (this.flash > 0) this.flash--;
    if (this.specialCooldown > 0) this.specialCooldown--;
    if (this.hitstun > 0) { this.hitstun--; if (this.hitstun === 0 && this.state === 'hit') this.state = 'idle'; }
    if (this.blockstun > 0) { this.blockstun--; if (this.blockstun === 0 && this.state === 'block') this.state = 'idle'; }

    // Face the opponent while free.
    if (!this.busy && this.state !== 'win' && this.state !== 'lose') {
      this.facing = foe.x >= this.x ? 1 : -1;
    }

    if (this.state === 'attack') {
      this.moveFrame++;
      const spec = this.move === 'special' ? this.def.special : MOVES[this.move];
      const total = spec.startup + spec.active + spec.recovery;
      const inActive = this.moveFrame > spec.startup && this.moveFrame <= spec.startup + spec.active;
      if (inActive && !this.attackHasHit) {
        const ev = this.tryHit(foe, spec);
        if (ev) return ev;
      }
      if (this.moveFrame >= total) { this.move = null; this.state = 'idle'; }
      return null;
    }

    // Buffer an attack pressed while busy so it comes out when free.
    if (act.jab || act.kick || act.special) {
      this.buffer = { key: act.jab ? 'jab' : act.kick ? 'kick' : 'special', frames: 16 };
    }

    if (this.busy) return null;

    if (this.buffer) {
      this.buffer.frames--;
      if (this.buffer.frames <= 0) this.buffer = null;
    }

    // Blocking reads first: a held block beats everything else.
    if (act.block && this.onGround) {
      this.state = 'block';
      return null;
    }
    if (this.state === 'block' && !act.block) this.state = 'idle';

    if (act.jump && this.onGround) {
      this.vy = -this.def.jumpSpeed;
      this.state = 'jump';
      return { type: 'jump' };
    }
    const want = act.jab ? 'jab' : act.kick ? 'kick' : act.special ? 'special'
      : this.buffer ? this.buffer.key : null;
    if (want) this.buffer = null;
    if (want === 'jab') { this.startMove('jab'); return { type: 'swing', move: 'jab' }; }
    if (want === 'kick') { this.startMove('kick'); return { type: 'swing', move: 'kick' }; }
    if (want === 'special' && this.meter >= this.def.special.cost && this.specialCooldown <= 0) {
      this.meter -= this.def.special.cost;
      this.startMove('special');
      return { type: 'special', fighter: this };
    }

    // Walking.
    let dir = 0;
    if (act.left) dir -= 1;
    if (act.right) dir += 1;
    if (dir !== 0 && this.onGround) {
      this.x += dir * this.def.walkSpeed;
      this.walkCycle += 0.18;
      this.state = 'walk';
    } else if (this.onGround) {
      this.state = 'idle';
      this.walkCycle += 0.03;
    }

    // Gravity and landing.
    if (!this.onGround || this.vy !== 0) {
      this.vy += GRAVITY;
      this.y += this.vy;
      if (this.y >= GROUND_Y) { this.y = GROUND_Y; this.vy = 0; if (this.state === 'jump') this.state = 'idle'; }
      else this.state = 'jump';
    }

    this.x = clamp(this.x, ARENA_LEFT + this.width / 2, ARENA_RIGHT - this.width / 2);
    return null;
  }

  // During a move's active frames, test the strike against the foe's body.
  // Specials never strike directly: their projectile does the hitting.
  tryHit(foe, spec) {
    if (this.move === 'special') return null;
    const reach = spec.range;
    const hitX = this.frontEdge() + this.facing * reach;
    const inRange = this.facing === 1
      ? hitX >= foe.bodyLeft() - 6 && this.frontEdge() <= foe.bodyRight() + 6
      : hitX <= foe.bodyRight() + 6 && this.frontEdge() >= foe.bodyLeft() - 6;
    if (!inRange) return null;
    this.attackHasHit = true;
    const damage = this.move === 'jab' ? this.def.jabDamage
      : this.move === 'kick' ? this.def.kickDamage : spec.damage;
    return this.applyHitTo(foe, damage, spec.knockback, this.move === 'jab' ? HITSTUN_JAB : HITSTUN_KICK, spec.meterGain ?? 10);
  }

  applyHitTo(foe, damage, knockback, stun, meterGain) {
    const blocked = foe.state === 'block' && foe.onGround && foe.facing === -this.facing;
    if (blocked) {
      foe.health = Math.max(1, foe.health - 1); // chip damage, never a block KO
      foe.blockstun = 8;
      foe.x += this.facing * knockback * 0.4;
      this.meter = Math.min(MAX_METER, this.meter + meterGain * 0.5);
      return { type: 'blocked', x: foe.x - this.facing * foe.width / 2, y: this.y - this.def.height * 0.62 };
    }
    foe.health = Math.max(0, foe.health - damage);
    foe.hitstun = stun;
    foe.state = 'hit';
    foe.flash = 6;
    foe.x += this.facing * knockback;
    foe.x = clamp(foe.x, ARENA_LEFT + foe.width / 2, ARENA_RIGHT - foe.width / 2);
    this.meter = Math.min(MAX_METER, this.meter + meterGain);
    foe.meter = Math.min(MAX_METER, foe.meter + meterGain * 0.6);
    if (!foe.alive) { foe.state = 'down'; }
    return {
      type: 'hit', damage, x: foe.x - this.facing * foe.width / 2, y: this.y - this.def.height * 0.62,
      heavy: damage >= 9, ko: !foe.alive,
    };
  }
}

// A special-move projectile: a fireball or wind blade that crosses the arena.
export class Projectile {
  constructor(fighter) {
    const s = fighter.def.special;
    this.color = s.color;
    this.damage = s.damage;
    this.size = s.size;
    this.x = fighter.frontEdge() + fighter.facing * (s.size + 8);
    this.y = fighter.y - fighter.def.height * 0.62;
    this.vx = fighter.facing * s.speed;
    this.facing = fighter.facing;
    this.owner = fighter;
    this.dead = false;
    this.spin = 0;
  }

  update(foe) {
    this.x += this.vx;
    this.spin += 0.25;
    if (this.x < ARENA_LEFT - 40 || this.x > ARENA_RIGHT + 40) { this.dead = true; return null; }
    const hit = this.facing === 1
      ? this.x + this.size >= foe.bodyLeft() && this.x - this.size <= foe.bodyRight()
      : this.x - this.size <= foe.bodyRight() && this.x + this.size >= foe.bodyLeft();
    const vertical = Math.abs(this.y - (foe.y - foe.def.height * 0.55)) < foe.def.height * 0.7;
    if (hit && vertical && foe.state !== 'down') {
      this.dead = true;
      return this.owner.applyHitTo(foe, this.damage, 10, 18, 6);
    }
    return null;
  }
}
