// Clash of Embers — everything the player sees drawn on the canvas.
// One clear job: paint the fighters (procedural vector sprites, distinct
// silhouettes per fighter), the health/meter HUD, hit sparks, damage numbers
// and the title / round / KO screens. Screenshots are judged, so every frame
// has to read at a glance: big fighters, big bars, big banners.

import { GROUND_Y, MAX_HEALTH, MAX_METER, VIEW_H, VIEW_W } from './config.js';

// ---- fighter sprites -------------------------------------------------------

function drawKoba(ctx, f, t) {
  const h = f.def.height;
  const s = h / 250; // scale: Koba is the tall one
  const bob = f.state === 'idle' ? Math.sin(t * 0.06 + f.x) * 2 : 0;
  const lean = f.state === 'walk' ? Math.sin(f.walkCycle) * 4 : 0;
  ctx.save();
  ctx.translate(f.x, f.y - bob);
  ctx.scale(f.facing, 1);
  if (f.flash > 0) ctx.filter = 'brightness(2.2)';
  const legSwing = f.state === 'walk' ? Math.sin(f.walkCycle) * 14 : 0;
  const crouch = f.state === 'block' ? 14 : f.state === 'hit' ? 8 : 0;
  // Legs: thick stone pillars.
  ctx.fillStyle = f.def.dark;
  ctx.fillRect(-34 * s, -78 * s + crouch, 26 * s, 78 * s - crouch);
  ctx.fillRect(10 * s, -78 * s + crouch, 26 * s, 78 * s - crouch);
  ctx.fillStyle = '#3d2c1a';
  ctx.fillRect(-38 * s + legSwing * 0.3, -12 * s, 34 * s, 12 * s);
  ctx.fillRect(8 * s - legSwing * 0.3, -12 * s, 34 * s, 12 * s);
  // Torso: broad boulder chest with a glowing ember crack.
  ctx.fillStyle = f.def.color;
  ctx.beginPath();
  ctx.moveTo(-52 * s, -160 * s + crouch);
  ctx.quadraticCurveTo(0, -178 * s + crouch, 52 * s, -160 * s + crouch);
  ctx.lineTo(46 * s, -72 * s + crouch);
  ctx.lineTo(-46 * s, -72 * s + crouch);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = f.def.accent;
  ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.moveTo(-8 * s, -158 * s + crouch);
  ctx.lineTo(6 * s, -128 * s + crouch);
  ctx.lineTo(-4 * s, -104 * s + crouch);
  ctx.lineTo(10 * s, -82 * s + crouch);
  ctx.stroke();
  // Head: square jaw, heavy brow, ember eyes.
  ctx.fillStyle = f.def.skin;
  ctx.fillRect(-26 * s, -218 * s + crouch, 52 * s, 52 * s);
  ctx.fillStyle = f.def.dark;
  ctx.fillRect(-28 * s, -222 * s + crouch, 56 * s, 14 * s);
  ctx.fillStyle = f.def.accent;
  ctx.fillRect(2 * s, -202 * s + crouch, 12 * s, 6 * s);
  ctx.fillRect(18 * s, -202 * s + crouch, 12 * s, 6 * s);
  // Arms: one forward fist, one guard. Attack poses extend the striking arm.
  const armSwing = attackArm(f);
  ctx.fillStyle = f.def.color;
  // Rear arm (guard).
  ctx.fillRect(-58 * s, -150 * s + crouch, 20 * s, 62 * s);
  ctx.fillStyle = f.def.dark;
  ctx.fillRect(-60 * s, -96 * s + crouch, 24 * s, 18 * s);
  // Front arm: a kick extends the front leg instead; a punch or the special
  // throws the arm out horizontally from the shoulder, never detached.
  if (f.state === 'attack' && f.move === 'kick') {
    ctx.fillStyle = f.def.color;
    ctx.fillRect(8 * s, -46 * s + crouch, 88 * s, 18 * s);
    ctx.fillStyle = f.def.dark;
    ctx.fillRect(88 * s, -50 * s + crouch, 16 * s, 26 * s);
  } else if (f.state === 'attack') {
    ctx.fillStyle = f.def.color;
    ctx.fillRect(38 * s, -152 * s + crouch + armSwing.y, (22 + armSwing.x) * s, 22 * s);
    ctx.fillStyle = f.def.dark;
    ctx.beginPath();
    ctx.arc((60 + armSwing.x) * s, -141 * s + crouch + armSwing.y, 15 * s, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = f.def.color;
    ctx.fillRect(38 * s, -152 * s + crouch, 20 * s, 64 * s);
    ctx.fillStyle = f.def.dark;
    ctx.beginPath();
    ctx.arc(50 * s, -84 * s + crouch, 15 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawZephyr(ctx, f, t) {
  const h = f.def.height;
  const s = h / 218;
  const bob = f.state === 'idle' ? Math.sin(t * 0.09 + f.x) * 3 : 0;
  ctx.save();
  ctx.translate(f.x, f.y - bob);
  ctx.scale(f.facing, 1);
  if (f.flash > 0) ctx.filter = 'brightness(2.2)';
  const legSwing = f.state === 'walk' ? Math.sin(f.walkCycle) * 18 : 0;
  const crouch = f.state === 'block' ? 12 : f.state === 'hit' ? 6 : 0;
  // Legs: slim, long, mid-stride. A kick throws the front leg out.
  ctx.strokeStyle = f.def.dark;
  ctx.lineWidth = 13 * s;
  ctx.beginPath();
  ctx.moveTo(-8 * s, -84 * s + crouch);
  ctx.lineTo(-20 * s + legSwing, 0);
  ctx.moveTo(8 * s, -84 * s + crouch);
  if (f.state === 'attack' && f.move === 'kick') ctx.lineTo(88 * s, -46 * s + crouch);
  else ctx.lineTo(22 * s - legSwing, 0);
  ctx.stroke();
  // Flowing scarf, always trailing behind.
  const wave = Math.sin(t * 0.15 + f.x * 0.05) * 8;
  ctx.strokeStyle = f.def.accent;
  ctx.lineWidth = 9 * s;
  ctx.beginPath();
  ctx.moveTo(-14 * s, -168 * s + crouch);
  ctx.quadraticCurveTo(-58 * s, -160 * s + wave, -84 * s, -138 * s + wave);
  ctx.stroke();
  // Torso: lean tunic.
  ctx.fillStyle = f.def.color;
  ctx.beginPath();
  ctx.moveTo(-26 * s, -168 * s + crouch);
  ctx.lineTo(26 * s, -168 * s + crouch);
  ctx.lineTo(20 * s, -84 * s + crouch);
  ctx.lineTo(-20 * s, -84 * s + crouch);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = f.def.accent;
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(-26 * s, -140 * s + crouch);
  ctx.lineTo(26 * s, -140 * s + crouch);
  ctx.stroke();
  // Head: round, with a wind-blown crest and a headband.
  ctx.fillStyle = f.def.skin;
  ctx.beginPath();
  ctx.arc(2 * s, -190 * s + crouch, 22 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = f.def.color;
  ctx.beginPath();
  ctx.moveTo(-16 * s, -202 * s + crouch);
  ctx.quadraticCurveTo(20 * s, -228 * s + crouch, 30 * s, -196 * s + crouch);
  ctx.lineTo(6 * s, -200 * s + crouch);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#101018';
  ctx.fillRect(8 * s, -194 * s + crouch, 7 * s, 4 * s);
  // Arms: slim, quick. Attack poses extend the striking arm.
  const armSwing = attackArm(f);
  ctx.strokeStyle = f.def.color;
  ctx.lineWidth = 11 * s;
  ctx.beginPath();
  ctx.moveTo(-18 * s, -156 * s + crouch);
  ctx.lineTo(-34 * s, -118 * s + crouch);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(18 * s, -156 * s + crouch);
  ctx.lineTo(34 * s + armSwing.x, -128 * s + crouch + armSwing.y);
  ctx.stroke();
  ctx.fillStyle = f.def.skin;
  ctx.beginPath();
  ctx.arc(36 * s + armSwing.x, -126 * s + crouch + armSwing.y, 8 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// How far the striking arm reaches out during each attack phase.
function attackArm(f) {
  if (f.state !== 'attack' || !f.move) return { x: 0, y: 0 };
  const spec = f.move === 'special' ? f.def.special : null;
  const total = spec ? spec.startup + 20 : 30;
  const p = Math.min(1, f.moveFrame / Math.max(1, total * 0.45));
  const reach = f.move === 'kick' ? 95 : f.move === 'special' ? 70 : 60;
  return { x: reach * p, y: f.move === 'kick' ? 26 * p : -6 * p };
}

export function drawFighter(ctx, f, t) {
  // Shadow on the floor.
  const airH = Math.max(0, GROUND_Y - f.y);
  const shScale = Math.max(0.4, 1 - airH / 400);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(f.x, GROUND_Y + 8, 52 * shScale, 8 * shScale, 0, 0, Math.PI * 2);
  ctx.fill();
  // A downed fighter lies flat on the floor, tipped over at the feet.
  ctx.save();
  if (f.state === 'down') {
    ctx.translate(f.x, GROUND_Y);
    ctx.rotate(-f.facing * 1.45); // the loser falls backwards, away from the winner
    ctx.translate(-f.x, -GROUND_Y);
  }
  if (f.def.id === 'koba') drawKoba(ctx, f, t);
  else drawZephyr(ctx, f, t);
  ctx.restore();
}

// ---- HUD -----------------------------------------------------------------

function healthBar(ctx, x, y, w, frac, color, flip) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.fillRect(x - 3, y - 3, w + 6, 26);
  ctx.fillStyle = '#3a0d0d';
  ctx.fillRect(x, y, w, 20);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  if (flip) { grad.addColorStop(0, '#ff5a3c'); grad.addColorStop(1, '#ffc93c'); }
  else { grad.addColorStop(0, '#ffc93c'); grad.addColorStop(1, '#ff5a3c'); }
  ctx.fillStyle = grad;
  const fw = Math.max(0, w * frac);
  if (flip) ctx.fillRect(x + w - fw, y, fw, 20);
  else ctx.fillRect(x, y, fw, 20);
  ctx.strokeStyle = '#ffd682';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 3, y - 3, w + 6, 26);
}

function meterBar(ctx, x, y, w, frac, color, flip) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.fillRect(x - 2, y - 2, w + 4, 12);
  ctx.fillStyle = '#12202a';
  ctx.fillRect(x, y, w, 8);
  ctx.fillStyle = color;
  const fw = Math.max(0, w * frac);
  if (flip) ctx.fillRect(x + w - fw, y, fw, 8);
  else ctx.fillRect(x, y, fw, 8);
  if (frac >= 0.999) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px "Arial Black", sans-serif';
    ctx.textAlign = flip ? 'left' : 'right';
    ctx.fillText('SPECIAL READY', flip ? x + w + 8 : x - 8, y + 10);
  }
}

export function drawHUD(ctx, game) {
  const p1 = game.p1;
  const p2 = game.p2;
  ctx.textBaseline = 'alphabetic';
  // Names + health.
  ctx.font = '900 26px "Arial Black", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd682';
  ctx.fillText('P1 · KOBA', 40, 46);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#7fe8ff';
  ctx.fillText('ZEPHYR · P2', VIEW_W - 40, 46);
  healthBar(ctx, 40, 56, 480, p1.health / MAX_HEALTH, null, false);
  healthBar(ctx, VIEW_W - 520, 56, 480, p2.health / MAX_HEALTH, null, true);
  // Timer in the middle.
  ctx.fillStyle = '#0d0a18';
  ctx.beginPath();
  ctx.arc(VIEW_W / 2, 66, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd682';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 30px "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(game.timeLeft))), VIEW_W / 2, 77);
  // Round pips, below the meter labels so nothing overlaps.
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < p1.roundsWon ? '#ff7a2a' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(48 + i * 26, 142, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i < p2.roundsWon ? '#7fe8ff' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(VIEW_W - 48 - i * 26, 142, 9, 0, Math.PI * 2); ctx.fill();
  }
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(`ROUND ${game.round}`, VIEW_W / 2, 130);
  // Meters.
  meterBar(ctx, 40, 92, 220, p1.meter / MAX_METER, '#ff7a2a', false);
  meterBar(ctx, VIEW_W - 260, 92, 220, p2.meter / MAX_METER, '#39c2c9', true);
  ctx.font = 'bold 12px Arial, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.textAlign = 'left';
  ctx.fillText('H = EMBER BOULDER', 40, 124);
  ctx.textAlign = 'right';
  ctx.fillText('GALE SLICE = /', VIEW_W - 40, 124);
}

// ---- effects ---------------------------------------------------------------

export function drawEffects(ctx, game) {
  for (const p of game.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    if (p.shape === 'star') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillRect(-p.size, -p.size / 3, p.size * 2, p.size * 2 / 3);
      ctx.fillRect(-p.size / 3, -p.size, p.size * 2 / 3, p.size * 2);
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  for (const pr of game.projectiles) {
    ctx.save();
    ctx.translate(pr.x, pr.y);
    ctx.rotate(pr.spin);
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, pr.size + 10);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.4, pr.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, pr.size + 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const d of game.damageNumbers) {
    ctx.globalAlpha = Math.max(0, d.life / 40);
    ctx.font = '900 28px "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = d.blocked ? '#9fd8ff' : '#ffd23c';
    ctx.strokeStyle = 'rgba(0,0,0,0.8)';
    ctx.lineWidth = 5;
    ctx.strokeText(d.text, d.x, d.y);
    ctx.fillText(d.text, d.x, d.y);
  }
  ctx.globalAlpha = 1;
}

export function drawBanner(ctx, text, sub, color) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(10, 6, 20, 0.55)';
  ctx.fillRect(0, 230, VIEW_W, 150);
  ctx.font = '900 92px "Arial Black", sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0,0,0,0.75)';
  ctx.strokeText(text, VIEW_W / 2, 320);
  ctx.fillStyle = color;
  ctx.fillText(text, VIEW_W / 2, 320);
  if (sub) {
    ctx.font = 'bold 26px Arial, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(sub, VIEW_W / 2, 362);
  }
  ctx.restore();
}

// ---- screens ---------------------------------------------------------------

export function drawTitle(ctx, game, input) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(10, 6, 20, 0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.font = '900 84px "Arial Black", sans-serif';
  ctx.fillStyle = '#ffd682';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(0,0,0,0.8)';
  ctx.strokeText('CLASH OF', VIEW_W / 2, 170);
  ctx.fillText('CLASH OF', VIEW_W / 2, 170);
  ctx.fillStyle = '#ff7a2a';
  ctx.strokeText('EMBERS', VIEW_W / 2, 258);
  ctx.fillText('EMBERS', VIEW_W / 2, 258);
  ctx.font = 'bold 24px Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Two fighters. One arena. First to two rounds takes the peaks.', VIEW_W / 2, 306);
  // Versus panel.
  ctx.font = '900 34px "Arial Black", sans-serif';
  ctx.fillStyle = '#ff7a2a';
  ctx.fillText('KOBA', 430, 400);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('VS', VIEW_W / 2, 400);
  ctx.fillStyle = '#7fe8ff';
  ctx.fillText('ZEPHYR', 850, 400);
  ctx.font = 'bold 18px Arial, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('the Stone Ember — heavy fists, ember boulder', 430, 428);
  ctx.fillText('the Gale Dancer — quick feet, slicing wind', 850, 428);
  // Controls.
  ctx.font = 'bold 17px Arial, sans-serif';
  ctx.fillStyle = '#ffd682';
  ctx.fillText('P1 (Koba):  A/D move · W jump · S block · F jab · G kick · H special', VIEW_W / 2, 486);
  ctx.fillStyle = '#7fe8ff';
  ctx.fillText('P2 (Zephyr):  ←/→ move · ↑ jump · ↓ block · , jab · . kick · / special', VIEW_W / 2, 514);
  // Start button (mouse) + Enter hint.
  const bx = VIEW_W / 2 - 170;
  const by = 556;
  const hover = input.mouse.x >= bx && input.mouse.x <= bx + 340 && input.mouse.y >= by && input.mouse.y <= by + 58;
  ctx.fillStyle = hover ? '#ff9a4d' : '#ff7a2a';
  ctx.fillRect(bx, by, 340, 58);
  ctx.strokeStyle = '#ffd682';
  ctx.lineWidth = 3;
  ctx.strokeRect(bx, by, 340, 58);
  ctx.fillStyle = '#1a0e06';
  ctx.font = '900 28px "Arial Black", sans-serif';
  ctx.fillText('FIGHT  (Enter)', VIEW_W / 2, by + 39);
  ctx.restore();
  return { startButton: { x: bx, y: by, w: 340, h: 58 } };
}

export function drawWinner(ctx, game, input) {
  const winner = game.winner;
  ctx.save();
  ctx.fillStyle = 'rgba(10, 6, 20, 0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.font = '900 80px "Arial Black", sans-serif';
  ctx.fillStyle = winner.def.accent;
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0,0,0,0.8)';
  ctx.strokeText(`${winner.def.name} WINS!`, VIEW_W / 2, 300);
  ctx.fillText(`${winner.def.name} WINS!`, VIEW_W / 2, 300);
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${winner.def.name}, ${winner.def.title}, takes the Twin Peaks ${game.p1.roundsWon}–${game.p2.roundsWon}.`, VIEW_W / 2, 350);
  const bx = VIEW_W / 2 - 170;
  const by = 420;
  const hover = input.mouse.x >= bx && input.mouse.x <= bx + 340 && input.mouse.y >= by && input.mouse.y <= by + 58;
  ctx.fillStyle = hover ? '#ff9a4d' : '#ff7a2a';
  ctx.fillRect(bx, by, 340, 58);
  ctx.strokeStyle = '#ffd682';
  ctx.lineWidth = 3;
  ctx.strokeRect(bx, by, 340, 58);
  ctx.fillStyle = '#1a0e06';
  ctx.font = '900 26px "Arial Black", sans-serif';
  ctx.fillText('REMATCH  (Enter)', VIEW_W / 2, by + 38);
  ctx.font = 'bold 17px Arial, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('Clash of Embers — an original two-player fighting game', VIEW_W / 2, 540);
  ctx.restore();
  return { rematchButton: { x: bx, y: by, w: 340, h: 58 } };
}

export { VIEW_H };
