// Clash of Embers — the match.
// One clear job: own the fight's state machine (title → intro → fight →
// round end → match end), the round timer, hitstop and screen shake, and the
// particles and damage numbers the hits produce. Fighters own their bodies;
// this owns the bout around them.

import { Fighter, Projectile } from './fighter.js';
import { MAX_METER, ROUND_TIME, ROUNDS_TO_WIN, clamp } from './config.js';

export class Match {
  constructor(sounds) {
    this.sounds = sounds;
    this.p1 = new Fighter('koba', 380, 1);
    this.p2 = new Fighter('zephyr', 900, -1);
    this.screen = 'title'; // title | intro | fight | roundEnd | matchEnd
    this.round = 1;
    this.timeLeft = ROUND_TIME;
    this.timerAcc = 0;
    this.banner = null; // { text, sub, color, frames }
    this.bannerFrames = 0;
    this.winner = null;
    this.hitstop = 0;
    this.shake = 0;
    this.particles = [];
    this.projectiles = [];
    this.damageNumbers = [];
    this.t = 0;
  }

  startMatch() {
    this.p1.roundsWon = 0;
    this.p2.roundsWon = 0;
    this.p1.meter = 0;
    this.p2.meter = 0;
    this.round = 1;
    this.startRound();
  }

  startRound() {
    this.p1.resetRound(380, 1);
    this.p2.resetRound(900, -1);
    this.projectiles = [];
    this.particles = [];
    this.damageNumbers = [];
    this.timeLeft = ROUND_TIME;
    this.timerAcc = 0;
    this.screen = 'intro';
    this.showBanner(`ROUND ${this.round}`, 'First to two rounds takes the peaks', '#ffd682', 110);
    this.sounds.play('bell');
  }

  showBanner(text, sub, color, frames) {
    this.banner = { text, sub, color };
    this.bannerFrames = frames;
  }

  // A hit lands: freeze a few frames (hitstop), shake, spark, number, sound.
  onFighterEvent(ev, actor) {
    if (!ev) return;
    if (ev.type === 'hit') {
      this.hitstop = ev.heavy ? 7 : 4;
      this.shake = ev.heavy ? 9 : 5;
      this.sounds.play(ev.heavy ? 'kick' : 'jab');
      this.spawnSparks(ev.x, ev.y, ev.heavy ? 16 : 9, ev.heavy ? '#ffcf3c' : '#ffffff');
      this.damageNumbers.push({ x: ev.x, y: ev.y - 30, text: String(ev.damage), life: 40, blocked: false });
      if (ev.ko) { this.sounds.play('ko'); this.endRound(actor); }
    } else if (ev.type === 'blocked') {
      this.hitstop = 2;
      this.sounds.play('block');
      this.spawnSparks(ev.x, ev.y, 6, '#9fd8ff');
      this.damageNumbers.push({ x: ev.x, y: ev.y - 30, text: 'BLOCK', life: 30, blocked: true });
    } else if (ev.type === 'swing') {
      this.sounds.play(ev.move === 'kick' ? 'kick' : 'jab');
    } else if (ev.type === 'special') {
      this.sounds.play('special');
      this.projectiles.push(new Projectile(actor));
    } else if (ev.type === 'jump') {
      this.sounds.play('jump');
    }
  }

  spawnSparks(x, y, n, color) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 2 + Math.random() * 6;
      this.particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1,
        size: 2 + Math.random() * 4, color, life: 18 + Math.random() * 10,
        maxLife: 28, rot: Math.random() * Math.PI, shape: Math.random() > 0.5 ? 'star' : 'dot',
      });
    }
  }

  endRound(winnerFighter) {
    const loser = winnerFighter === this.p1 ? this.p2 : this.p1;
    winnerFighter.roundsWon++;
    winnerFighter.state = 'win';
    loser.state = 'lose';
    this.screen = 'roundEnd';
    if (winnerFighter.roundsWon >= ROUNDS_TO_WIN) {
      this.winner = winnerFighter;
      this.showBanner('K.O.!', `${winnerFighter.def.name} takes round ${this.round}`, '#ff5a3c', 150);
      this.sounds.play('win');
      this.matchEndTimer = 150;
    } else {
      this.showBanner('K.O.!', `${winnerFighter.def.name} takes round ${this.round}`, '#ff5a3c', 130);
      this.roundEndTimer = 130;
    }
  }

  endRoundByTimeout() {
    const winnerFighter = this.p1.health === this.p2.health
      ? (this.p1.meter >= this.p2.meter ? this.p1 : this.p2)
      : (this.p1.health > this.p2.health ? this.p1 : this.p2);
    const loser = winnerFighter === this.p1 ? this.p2 : this.p1;
    winnerFighter.roundsWon++;
    winnerFighter.state = 'win';
    loser.state = 'lose';
    this.screen = 'roundEnd';
    this.showBanner('TIME!', `${winnerFighter.def.name} takes round ${this.round} on health`, '#ffd682', 130);
    if (winnerFighter.roundsWon >= ROUNDS_TO_WIN) {
      this.winner = winnerFighter;
      this.sounds.play('win');
      this.matchEndTimer = 150;
    } else {
      this.roundEndTimer = 130;
    }
  }

  update(a1, a2) {
    this.t++;
    // A staged screenshot scene holds its pose: the loop draws it but never
    // advances the fight, so the frame the screenshot takes is the staged one.
    if (this.staged) return;
    if (this.bannerFrames > 0) this.bannerFrames--;
    if (this.shake > 0) this.shake *= 0.85;
    if (this.hitstop > 0) { this.hitstop--; return; }

    if (this.screen === 'intro') {
      if (this.bannerFrames <= 0) { this.screen = 'fight'; this.showBanner('FIGHT!', null, '#ff5a3c', 45); }
      return;
    }
    if (this.screen === 'roundEnd') {
      if (this.winner) {
        if (--this.matchEndTimer <= 0) this.screen = 'matchEnd';
      } else if (--this.roundEndTimer <= 0) {
        this.round++;
        this.startRound();
      }
      return;
    }
    if (this.screen !== 'fight') return;

    // Round timer.
    this.timerAcc++;
    if (this.timerAcc >= 60) {
      this.timerAcc = 0;
      this.timeLeft--;
      if (this.timeLeft <= 0) { this.endRoundByTimeout(); return; }
    }

    // Fighters cannot pass through each other.
    const ev1 = this.p1.update(a1, this.p2);
    const ev2 = this.p2.update(a2, this.p1);
    this.onFighterEvent(ev1, this.p1);
    this.onFighterEvent(ev2, this.p2);
    this.separateBodies();

    for (const pr of this.projectiles) {
      const ev = pr.update(pr.owner === this.p1 ? this.p2 : this.p1);
      if (ev) this.onFighterEvent(ev, pr.owner);
    }
    this.projectiles = this.projectiles.filter((p) => !p.dead);

    for (const p of this.particles) { p.x += p.vx; p.y += p.vy; p.vy += 0.25; p.life--; }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const d of this.damageNumbers) { d.y -= 0.8; d.life--; }
    this.damageNumbers = this.damageNumbers.filter((d) => d.life > 0);
  }

  separateBodies() {
    const minGap = (this.p1.width + this.p2.width) / 2 - 14;
    const overlap = minGap - Math.abs(this.p1.x - this.p2.x);
    if (overlap > 0 && this.p1.onGround && this.p2.onGround) {
      const push = overlap / 2;
      const dir = this.p1.x < this.p2.x ? -1 : 1;
      this.p1.x = clamp(this.p1.x + dir * push, 70 + this.p1.width / 2, 1210 - this.p1.width / 2);
      this.p2.x = clamp(this.p2.x - dir * push, 70 + this.p2.width / 2, 1210 - this.p2.width / 2);
    }
  }

  get shakeX() { return this.shake > 0.5 ? (Math.random() - 0.5) * this.shake : 0; }
  get shakeY() { return this.shake > 0.5 ? (Math.random() - 0.5) * this.shake * 0.6 : 0; }
}
