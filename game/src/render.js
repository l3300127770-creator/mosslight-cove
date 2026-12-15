// All frame drawing: backdrop, HUD, the twin pictures, found markers,
// hint glow, crosshair, toasts, buttons and end-of-level overlays.

import { PANEL_W, PANEL_H, LEVELS, remainingCount } from './levels.js';
import { drawScene } from './scenes.js';
import { MODES } from './state.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const PANELS = [
  { x: 24, y: 112 },
  { x: 660, y: 112 },
];

const INK = '#17323b';
const PAPER = '#fff8ea';
const GOLD = '#ffb703';
const GREEN = '#06d6a0';
const RED = '#ef476f';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill, stroke) {
  roundRect(ctx, x, y, w, h, 16);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function text(ctx, str, x, y, size, colour, align = 'left', weight = '700') {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function getButtons(state) {
  if (state.mode === MODES.LEVEL_DONE) {
    return [
      { id: 'next', label: 'Next level  ▸', x: 520, y: 478, w: 240, h: 54, primary: true },
      { id: 'replay-level', label: 'Replay level', x: 520, y: 544, w: 240, h: 44 },
    ];
  }
  if (state.mode === MODES.VICTORY) {
    return [{ id: 'restart', label: 'Play again  (R)', x: 520, y: 508, w: 240, h: 54, primary: true }];
  }
  if (state.mode === MODES.TIME_UP) {
    return [
      { id: 'retry', label: 'Try this level again', x: 500, y: 478, w: 280, h: 54, primary: true },
      { id: 'restart', label: 'Restart from level 1', x: 500, y: 544, w: 280, h: 44 },
    ];
  }
  if (state.mode === MODES.PAUSED) {
    return [
      { id: 'resume', label: 'Resume  (P)', x: 520, y: 400, w: 240, h: 54, primary: true },
      { id: 'restart', label: 'Restart run  (R)', x: 520, y: 466, w: 240, h: 44 },
    ];
  }
  return [
    { id: 'hint', label: `💡 Hint ×${state.hintsLeft}  (H)`, x: 24, y: 634, w: 168, h: 52, primary: state.hintsLeft > 0 },
    { id: 'pause', label: '⏸ Pause  (P)', x: 206, y: 634, w: 150, h: 52 },
    { id: 'restart-level', label: '↺ Level  (R)', x: 370, y: 634, w: 150, h: 52 },
    { id: 'sound', label: state.muted ? '🔇 Sound off (M)' : '🔊 Sound on (M)', x: 1088, y: 634, w: 168, h: 52 },
  ];
}

export function drawFrame(ctx, state, nowMs) {
  drawBackdrop(ctx, state);
  const shakeX = state.shake > 0 ? Math.sin(nowMs / 18) * 7 * state.shake : 0;
  ctx.save();
  ctx.translate(shakeX, 0);
  PANELS.forEach((origin, side) => {
    drawPicture(ctx, state, origin, side, nowMs);
  });
  ctx.restore();
  drawHud(ctx, state, nowMs);
  drawBottomBar(ctx, state);
  if (state.messageTimer > 0 && state.mode === MODES.PLAYING) drawToast(ctx, state);
  if (state.mode !== MODES.PLAYING) drawOverlay(ctx, state, nowMs);
}

function drawBackdrop(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, '#0e2a33');
  grad.addColorStop(0.6, '#143a42');
  grad.addColorStop(1, '#0b2229');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Faint harbour planks.
  ctx.globalAlpha = 0.07;
  ctx.fillStyle = '#ffffff';
  for (let x = 0; x < VIEW_W; x += 86) ctx.fillRect(x, 0, 2, VIEW_H);
  ctx.globalAlpha = 1;
  if (state.timeLeft <= 10 && state.mode === MODES.PLAYING) {
    const pulse = 0.1 + 0.08 * Math.sin(performance.now() / 140);
    ctx.strokeStyle = `rgba(239,71,111,${pulse + 0.25})`;
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, VIEW_W - 10, VIEW_H - 10);
  }
}

function drawPicture(ctx, state, origin, side, nowMs) {
  // Frame with a soft shadow.
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 8;
  panel(ctx, origin.x - 6, origin.y - 6, PANEL_W + 12, PANEL_H + 12, PAPER, '#d9c9a3');
  ctx.restore();

  drawScene(ctx, origin.x, origin.y, state.level, side === 1, nowMs);

  // Corner label chip.
  const label = side === 0 ? 'ORIGINAL' : 'ALTERED';
  panel(ctx, origin.x + 12, origin.y + 12, 118, 30, 'rgba(14,42,51,0.78)', null);
  text(ctx, label, origin.x + 71, origin.y + 28, 15, '#ffe9a8', 'center', '800');

  drawFoundMarkers(ctx, state, origin, nowMs);
  drawHintGlow(ctx, state, origin, nowMs);
  drawWrongMarks(ctx, state, origin, side);
  drawBursts(ctx, state, origin, side);
  if (state.crosshair.visible && state.crosshair.side === side && state.mode === MODES.PLAYING) {
    drawCrosshair(ctx, origin.x + state.crosshair.x, origin.y + state.crosshair.y, nowMs);
  }
}

function drawFoundMarkers(ctx, state, origin, nowMs) {
  state.foundOrder.forEach((id, i) => {
    const d = state.level.diffs.find((v) => v.id === id);
    if (!d) return;
    const x = origin.x + d.x;
    const y = origin.y + d.y;
    const pop = 1 + 0.12 * Math.sin(nowMs / 420 + i);
    const r = 30 * pop;
    ctx.beginPath();
    ctx.arc(x, y, r + 5, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,248,234,0.95)';
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.strokeStyle = GREEN;
    ctx.lineWidth = 5;
    ctx.stroke();
    // Number badge at the top-right of the ring.
    const bx = x + r * 0.72;
    const by = y - r * 0.72;
    ctx.beginPath();
    ctx.arc(bx, by, 14, 0, Math.PI * 2);
    ctx.fillStyle = GREEN;
    ctx.fill();
    ctx.strokeStyle = PAPER;
    ctx.lineWidth = 3;
    ctx.stroke();
    text(ctx, String(i + 1), bx, by + 1, 16, '#06392b', 'center', '900');
  });
}

function drawHintGlow(ctx, state, origin, nowMs) {
  if (!state.hintId) return;
  const d = state.level.diffs.find((v) => v.id === state.hintId);
  if (!d) return;
  const x = origin.x + d.x;
  const y = origin.y + d.y;
  const pulse = 44 + Math.sin(nowMs / 160) * 10;
  ctx.beginPath();
  ctx.arc(x, y, pulse, 0, Math.PI * 2);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 5;
  ctx.setLineDash([12, 9]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(x, y, pulse + 14, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,183,3,0.4)';
  ctx.lineWidth = 10;
  ctx.stroke();
  text(ctx, '💡', x, y - pulse - 18, 26, GOLD, 'center');
}

function drawWrongMarks(ctx, state, origin, side) {
  for (const m of state.wrongMarks) {
    if (m.side !== side) continue;
    const age = state.elapsed - m.born;
    const alpha = Math.max(0, 1 - age / 0.9);
    const x = origin.x + m.x;
    const y = origin.y + m.y;
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = RED;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 16, y - 16);
    ctx.lineTo(x + 16, y + 16);
    ctx.moveTo(x + 16, y - 16);
    ctx.lineTo(x - 16, y + 16);
    ctx.stroke();
    text(ctx, '−5s', x, y - 34, 20, RED, 'center', '900');
    ctx.globalAlpha = 1;
  }
}

function drawBursts(ctx, state, origin, side) {
  for (const b of state.bursts) {
    if (b.side !== side) continue;
    const age = state.elapsed - b.born;
    const x = origin.x + b.x;
    const y = origin.y + b.y;
    if (age > 1.1) continue;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const dist = 18 + age * 95;
      ctx.globalAlpha = Math.max(0, 1 - age);
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * dist, y + Math.sin(a) * dist - age * 18, Math.max(0.6, 4.5 - age * 2.5), 0, Math.PI * 2);
      ctx.fillStyle = i % 3 === 0 ? GOLD : GREEN;
      ctx.fill();
    }
    ctx.globalAlpha = Math.max(0, 1 - age / 1.1);
    text(ctx, `+${b.points}`, x, y - 44 - age * 42, 26, '#0a7d5c', 'center', '900');
    ctx.globalAlpha = 1;
  }
}

function drawCrosshair(ctx, x, y, nowMs) {
  const r = 24 + Math.sin(nowMs / 200) * 2.5;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = RED;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineCap = 'round';
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    ctx.beginPath();
    ctx.moveTo(x + dx * (r + 4), y + dy * (r + 4));
    ctx.lineTo(x + dx * (r + 15), y + dy * (r + 15));
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(x, y, 3, 0, Math.PI * 2);
  ctx.fillStyle = RED;
  ctx.fill();
}

function drawHud(ctx, state, nowMs) {
  // Title block.
  text(ctx, '🏮 Mosslight Cove', 24, 34, 31, PAPER, 'left', '900');
  text(ctx, `Spot the difference · ${state.level.name}`, 26, 66, 17, '#bfe3ea', 'left', '600');

  // Remaining counter: the biggest thing on screen.
  const left = remainingCount(state);
  const urgent = left <= 2 && state.mode === MODES.PLAYING;
  panel(ctx, 430, 12, 420, 76, urgent ? '#5c1630' : '#0e2a33', urgent ? RED : GOLD);
  const label = left === 1 ? '1 LEFT TO FIND' : `${left} LEFT TO FIND`;
  text(ctx, label, 640, 40, 37, urgent ? '#ffd6e0' : '#ffe9a8', 'center', '900');
  // Progress dots: filled green = found, hollow = still hiding.
  const total = state.level.diffs.length;
  const dotGap = 30;
  const startX = 640 - ((total - 1) * dotGap) / 2;
  for (let i = 0; i < total; i++) {
    const x = startX + i * dotGap;
    ctx.beginPath();
    ctx.arc(x, 72, 8, 0, Math.PI * 2);
    if (i < state.found.size) {
      ctx.fillStyle = GREEN;
      ctx.fill();
      text(ctx, '✓', x, 73, 11, '#06392b', 'center', '900');
    } else {
      ctx.strokeStyle = '#ffe9a8';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
  }

  // Score, combo and level pips on the right.
  text(ctx, `SCORE ${state.score.toLocaleString('en-US')}`, 1256, 32, 27, PAPER, 'right', '900');
  if (state.combo >= 2) {
    const flame = '🔥'.repeat(Math.min(3, state.combo - 1));
    text(ctx, `${flame} COMBO ×${state.combo}`, 1256, 62, 20, GOLD, 'right', '900');
    panel(ctx, 1096, 76, 160, 8, 'rgba(255,255,255,0.18)', null);
    panel(ctx, 1096, 76, 160 * (state.comboTimer / 7), 8, GOLD, null);
  } else {
    text(ctx, `Level ${state.levelIndex + 1} of ${LEVELS.length}`, 1256, 62, 18, '#bfe3ea', 'right', '700');
  }

  // Countdown bar across the full width.
  const ratio = Math.max(0, state.timeLeft / state.level.seconds);
  const danger = state.timeLeft <= 15;
  panel(ctx, 24, 94, VIEW_W - 48, 12, 'rgba(255,255,255,0.14)', null);
  const barColour = danger ? (Math.sin(nowMs / 150) > 0 ? RED : '#ff8fab') : ratio < 0.35 ? '#f4845f' : GREEN;
  if (ratio > 0) panel(ctx, 24, 94, (VIEW_W - 48) * ratio, 12, barColour, null);
  const secs = Math.ceil(state.timeLeft);
  const clock = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
  panel(ctx, 596, 88, 88, 24, danger ? RED : '#0e2a33', danger ? PAPER : GOLD);
  text(ctx, `⏱ ${clock}`, 640, 101, 16, danger ? '#ffffff' : '#ffe9a8', 'center', '900');
}

function drawBottomBar(ctx, state) {
  for (const b of getButtons(state)) {
    if (state.mode !== MODES.PLAYING) continue;
    drawButton(ctx, b);
  }
  if (state.mode === MODES.PLAYING && state.messageTimer <= 0) {
    text(
      ctx,
      'Click either picture · Arrows/WASD aim · Space confirm · Tab switch side · H hint · P pause',
      800, 660, 16.5, '#9fc6cf', 'center', '600',
    );
  }
}

function drawButton(ctx, b) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  panel(ctx, b.x, b.y, b.w, b.h, b.primary ? GOLD : '#1d4a55', b.primary ? '#ffe9a8' : '#3d7a88');
  ctx.restore();
  text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, 18, b.primary ? '#4a3200' : PAPER, 'center', '800');
}

function drawToast(ctx, state) {
  const alpha = Math.min(1, state.messageTimer / 0.4);
  ctx.globalAlpha = alpha;
  ctx.font = '700 19px "Trebuchet MS", system-ui, sans-serif';
  const w = ctx.measureText(state.message).width + 44;
  panel(ctx, 800 - w / 2, 634, w, 52, 'rgba(14,42,51,0.92)', GOLD);
  text(ctx, state.message, 800, 661, 19, '#ffe9a8', 'center', '700');
  ctx.globalAlpha = 1;
}

function drawStars(ctx, cx, y, earned, size = 30) {
  for (let i = 0; i < 3; i++) {
    const x = cx + (i - 1) * (size * 2 + 14);
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const r = k % 2 === 0 ? size : size * 0.45;
      const a = -Math.PI / 2 + (k / 10) * Math.PI * 2;
      if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fillStyle = i < earned ? GOLD : 'rgba(255,255,255,0.18)';
    ctx.fill();
    ctx.strokeStyle = i < earned ? '#ffe9a8' : 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }
}

function drawOverlay(ctx, state, nowMs) {
  ctx.fillStyle = 'rgba(8,24,30,0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, 400, 150, 480, 470, 'rgba(255,248,234,0.97)', GOLD);

  if (state.mode === MODES.PAUSED) {
    text(ctx, '⏸ Paused', 640, 250, 46, INK, 'center', '900');
    text(ctx, 'The cove waits for you.', 640, 306, 20, '#5a6e73', 'center', '600');
    text(ctx, `${remainingCount(state)} still hiding in ${state.level.name}`, 640, 342, 19, '#5a6e73', 'center', '600');
  } else if (state.mode === MODES.LEVEL_DONE) {
    text(ctx, '🎉 Level complete!', 640, 212, 42, INK, 'center', '900');
    text(ctx, `${state.level.name} — every difference found`, 640, 254, 19, '#5a6e73', 'center', '600');
    drawStars(ctx, 640, 312, state.stars[state.levelIndex] || 1);
    text(ctx, `Level score  ${state.levelScore.toLocaleString('en-US')}`, 640, 376, 24, INK, 'center', '800');
    text(ctx, `Time bonus +${state.timeBonus || 0} · Best combo ×${state.bestCombo} · Mistakes ${state.mistakes}`, 640, 410, 17, '#5a6e73', 'center', '600');
    const next = LEVELS[state.levelIndex + 1];
    text(ctx, `Next: ${next.name} — ${next.diffs.length} differences, ${next.seconds}s`, 640, 442, 17, '#8a6242', 'center', '700');
  } else if (state.mode === MODES.TIME_UP) {
    text(ctx, '⏰ Time up!', 640, 222, 46, INK, 'center', '900');
    text(ctx, `${remainingCount(state)} difference${remainingCount(state) === 1 ? '' : 's'} stayed hidden in ${state.level.name}.`, 640, 276, 19, '#5a6e73', 'center', '600');
    drawStars(ctx, 640, 336, 0);
    text(ctx, `Score so far  ${state.score.toLocaleString('en-US')}`, 640, 402, 24, INK, 'center', '800');
    text(ctx, 'Wrong clicks cost 5 seconds — hunt calmly.', 640, 438, 17, '#5a6e73', 'center', '600');
  } else if (state.mode === MODES.VICTORY) {
    text(ctx, '🏆 Cove Champion!', 640, 206, 44, INK, 'center', '900');
    text(ctx, 'All five scenes cleared — eagle eyes!', 640, 248, 19, '#5a6e73', 'center', '600');
    const totalStars = state.stars.reduce((a, b) => a + (b || 0), 0);
    drawStars(ctx, 640, 302, Math.round(totalStars / LEVELS.length));
    text(ctx, `Final score  ${state.score.toLocaleString('en-US')}`, 640, 362, 30, INK, 'center', '900');
    const mins = Math.floor(state.totalTime / 60);
    const secs = Math.round(state.totalTime % 60);
    text(ctx, `★ ${totalStars} of ${LEVELS.length * 3} stars · Best combo ×${state.bestCombo}`, 640, 404, 18, '#5a6e73', 'center', '700');
    text(ctx, `Hunting time ${mins}:${String(secs).padStart(2, '0')} · Mistakes ${state.mistakes}`, 640, 434, 18, '#5a6e73', 'center', '700');
    // Per-level star row.
    LEVELS.forEach((lv, i) => {
      const x = 640 + (i - 2) * 82;
      text(ctx, lv.name.split(' ')[0], x, 468, 13, '#8a6242', 'center', '700');
      text(ctx, '★'.repeat(state.stars[i] || 0) + '☆'.repeat(3 - (state.stars[i] || 0)), x, 490, 16, '#e09f00', 'center', '800');
    });
    void nowMs;
  }

  for (const b of getButtons(state)) drawButton(ctx, b);
}
