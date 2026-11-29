// Clash of Embers — boot and frame loop.
// One clear job: create the canvas, the match and the input, run the 60fps
// loop, route each screen to its renderer, and expose the match on
// window.__game so a play-test (or a screenshot run) can drive and read it.
// With ?shot=<name>&seed=1 the match is staged for a screenshot instead.

import { Match } from './game.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { drawArena } from './arena.js';
import { drawBanner, drawEffects, drawFighter, drawHUD, drawTitle, drawWinner } from './render.js';
import { applyShot } from './shots.js';
import { KEYS, VIEW_H, VIEW_W } from './config.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = new Input(canvas);
const sounds = new SoundBank();
const match = new Match(sounds);

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
if (shotName) applyShot(match, shotName);

let buttons = {};

function pointIn(b, x, y) {
  return b && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
}

function frame() {
  const t = match.t;

  if (match.screen === 'title') {
    if (input.wasPressed('Enter') || (input.mouse.clicked && pointIn(buttons.startButton, input.mouse.x, input.mouse.y))) {
      sounds.ensure();
      sounds.play('click');
      match.startMatch();
    }
  } else if (match.screen === 'matchEnd') {
    if (input.wasPressed('Enter') || (input.mouse.clicked && pointIn(buttons.rematchButton, input.mouse.x, input.mouse.y))) {
      sounds.play('click');
      match.startMatch();
    }
  } else {
    const a1 = input.player(KEYS.p1);
    const a2 = input.player(KEYS.p2);
    match.update(a1, a2);
  }

  // ---- draw ----
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawArena(ctx, t, match.shakeX, match.shakeY);
  drawFighter(ctx, match.p1, t);
  drawFighter(ctx, match.p2, t);
  drawEffects(ctx, match);
  if (match.screen !== 'title') drawHUD(ctx, match);
  if (match.banner && match.bannerFrames > 0) {
    drawBanner(ctx, match.banner.text, match.banner.sub, match.banner.color);
  }
  buttons = {};
  if (match.screen === 'title') buttons = drawTitle(ctx, match, input);
  if (match.screen === 'matchEnd') buttons = drawWinner(ctx, match, input);

  input.endFrame();
  requestAnimationFrame(frame);
}

// Exposed for play-tests and screenshot runs.
window.__game = {
  get screen() { return match.screen; },
  get round() { return match.round; },
  get timeLeft() { return match.timeLeft; },
  get p1health() { return match.p1.health; },
  get p2health() { return match.p2.health; },
  get p1x() { return match.p1.x; },
  get p2x() { return match.p2.x; },
  get p1state() { return match.p1.state; },
  get p2state() { return match.p2.state; },
  get winner() { return match.winner ? match.winner.def.name : null; },
  get p1rounds() { return match.p1.roundsWon; },
  get p2rounds() { return match.p2.roundsWon; },
  get projectiles() { return match.projectiles.length; },
  match,
};
window.__shotReady = true;

requestAnimationFrame(frame);
