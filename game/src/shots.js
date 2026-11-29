// Clash of Embers — staged screenshot scenes.
// One clear job: given ?shot=<name>&seed=1, put the match into a fixed,
// readable pose so the screenshots are real renders of the game's own code
// in a dramatic moment. The game itself is unchanged; only its state is set.

import { Projectile } from './fighter.js';

export function applyShot(match, name) {
  match.staged = true;
  const p1 = match.p1;
  const p2 = match.p2;
  if (name === 'start') {
    // Title screen, both fighters posed on the arena behind the panel.
    match.screen = 'title';
    p1.x = 380; p1.y = 600; p1.facing = 1; p1.state = 'idle';
    p2.x = 900; p2.y = 600; p2.facing = -1; p2.state = 'idle';
  } else if (name === 'fight') {
    // Mid-fight: close together, Zephyr mid-kick, Koba blocking, health
    // bars partway down, meters half full, sparks flying.
    match.screen = 'fight';
    match.round = 1;
    match.timeLeft = 47;
    p1.health = 68; p1.meter = 55;
    p2.health = 81; p2.meter = 40;
    p1.x = 560; p1.y = 600; p1.facing = 1; p1.state = 'block';
    p2.x = 700; p2.y = 600; p2.facing = -1;
    p2.state = 'attack'; p2.move = 'kick'; p2.moveFrame = 11; p2.attackHasHit = true;
    match.spawnSparks(640, 470, 12, '#ffcf3c');
    match.damageNumbers.push({ x: 640, y: 420, text: '9', life: 40, blocked: false });
  } else if (name === 'special') {
    // Special moment: Koba's Ember Boulder crossing the arena at Zephyr.
    match.screen = 'fight';
    match.round = 2;
    match.timeLeft = 33;
    p1.health = 74; p1.meter = 22;
    p2.health = 59; p2.meter = 78;
    p1.x = 420; p1.y = 600; p1.facing = 1;
    p1.state = 'attack'; p1.move = 'special'; p1.moveFrame = 20; p1.attackHasHit = true;
    p2.x = 860; p2.y = 600; p2.facing = -1; p2.state = 'idle';
    p1.roundsWon = 1;
    const boulder = new Projectile(p1);
    boulder.x = 640; // mid-flight, crossing the arena at Zephyr
    boulder.y = 452;
    match.projectiles.push(boulder);
    match.spawnSparks(640, 452, 8, '#ff7a2a');
  } else if (name === 'ko') {
    // The round's end: K.O. banner, Koba down, Zephyr standing victorious.
    match.screen = 'roundEnd';
    match.round = 2;
    match.timeLeft = 12;
    p1.health = 0; p1.meter = 30;
    p2.health = 44; p2.meter = 62;
    p1.x = 560; p1.y = 600; p1.facing = 1; p1.state = 'down';
    p2.x = 760; p2.y = 600; p2.facing = -1; p2.state = 'win';
    p2.roundsWon = 1;
    match.winner = null;
    match.showBanner('K.O.!', 'ZEPHYR takes round 2', '#ff5a3c', 99999);
    match.bannerFrames = 99999;
    match.spawnSparks(600, 480, 18, '#ffcf3c');
    match.damageNumbers.push({ x: 600, y: 430, text: '11', life: 40, blocked: false });
  }
  match.t = 120;
}
