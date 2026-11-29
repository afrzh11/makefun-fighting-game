// Clash of Embers — the arena.
// One clear job: paint the stage behind the fighters. Twin Peaks at dusk:
// a gradient ember sky, a low sun, layered mountain silhouettes, stone
// torches with live flame, and the cracked stone floor the duel stands on.
// Pure canvas drawing, no image files, so the stage loads offline.

import { GROUND_Y, VIEW_H, VIEW_W } from './config.js';

function ridge(ctx, baseY, color, peaks) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, VIEW_H);
  ctx.lineTo(0, baseY);
  for (const [x, y] of peaks) ctx.lineTo(x, y);
  ctx.lineTo(VIEW_W, baseY + 30);
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.closePath();
  ctx.fill();
}

export function drawArena(ctx, t, shakeX, shakeY) {
  ctx.save();
  ctx.translate(shakeX, shakeY);

  // Ember dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#1b1035');
  sky.addColorStop(0.45, '#57204a');
  sky.addColorStop(0.75, '#b34a2e');
  sky.addColorStop(1, '#e07b35');
  ctx.fillStyle = sky;
  ctx.fillRect(-20, -20, VIEW_W + 40, GROUND_Y + 20);

  // Low sun with a warm halo.
  const sunX = VIEW_W / 2;
  const sunY = 330;
  const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 260);
  halo.addColorStop(0, 'rgba(255, 214, 130, 0.85)');
  halo.addColorStop(0.35, 'rgba(255, 150, 70, 0.35)');
  halo.addColorStop(1, 'rgba(255, 150, 70, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 260, sunY - 260, 520, 520);
  ctx.fillStyle = '#ffd682';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 58, 0, Math.PI * 2);
  ctx.fill();

  // Drifting ember motes.
  ctx.fillStyle = 'rgba(255, 180, 90, 0.7)';
  for (let i = 0; i < 26; i++) {
    const x = ((i * 173 + t * (12 + (i % 5) * 4)) % (VIEW_W + 40)) - 20;
    const y = 120 + ((i * 97) % 380) - Math.sin(t * 0.02 + i) * 14;
    ctx.globalAlpha = 0.25 + 0.45 * Math.abs(Math.sin(t * 0.03 + i * 1.7));
    ctx.fillRect(x, y, 3, 3);
  }
  ctx.globalAlpha = 1;

  // Mountain layers: far purple ridge, near dark ridge, then the arena wall.
  ridge(ctx, 470, '#3a2350', [[180, 380], [360, 430], [560, 360], [760, 430], [980, 375], [1150, 425]]);
  ridge(ctx, 520, '#241633', [[120, 470], [320, 500], [520, 455], [740, 505], [960, 460], [1180, 495]]);
  ctx.fillStyle = '#1a1024';
  ctx.fillRect(-20, 545, VIEW_W + 40, GROUND_Y - 545);

  // Stone floor with cracks and a glowing centre emblem.
  const floor = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW_H);
  floor.addColorStop(0, '#4a3a52');
  floor.addColorStop(1, '#241a2e');
  ctx.fillStyle = floor;
  ctx.fillRect(-20, GROUND_Y, VIEW_W + 40, VIEW_H - GROUND_Y);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const x = 60 + i * 140;
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y);
    ctx.lineTo(x + 40, VIEW_H);
    ctx.stroke();
  }
  // Centre circle emblem.
  ctx.strokeStyle = 'rgba(255, 122, 42, 0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(VIEW_W / 2, GROUND_Y + 62, 150, 26, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(127, 232, 255, 0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(VIEW_W / 2, GROUND_Y + 62, 110, 18, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Torches at both ends of the floor, flames flickering.
  drawTorch(ctx, 96, GROUND_Y, t, 0);
  drawTorch(ctx, VIEW_W - 96, GROUND_Y, t, 1.3);

  ctx.restore();
}

function drawTorch(ctx, x, y, t, phase) {
  ctx.fillStyle = '#2c1c12';
  ctx.fillRect(x - 5, y - 74, 10, 74);
  ctx.fillStyle = '#5a3a1c';
  ctx.fillRect(x - 9, y - 80, 18, 10);
  const flick = Math.sin(t * 0.35 + phase) * 4 + Math.sin(t * 0.9 + phase * 2) * 2;
  const flame = ctx.createRadialGradient(x, y - 96 + flick, 2, x, y - 96 + flick, 26);
  flame.addColorStop(0, 'rgba(255, 230, 150, 0.95)');
  flame.addColorStop(0.5, 'rgba(255, 140, 40, 0.7)');
  flame.addColorStop(1, 'rgba(255, 80, 20, 0)');
  ctx.fillStyle = flame;
  ctx.beginPath();
  ctx.ellipse(x, y - 96 + flick, 16, 26, 0, 0, Math.PI * 2);
  ctx.fill();
}
