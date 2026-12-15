// Entry point: canvas setup, the animation loop, sound dispatch,
// and screenshot presets (?shot=cover|night|hint|win) that pose the
// real game mid-hunt so its own rendering can be photographed.

import { createGame, startLevel, guessAt, useHint, tick, MODES } from './state.js';
import { drawFrame, VIEW_W, VIEW_H, PANELS } from './render.js';
import { attachInput, pressButton } from './input.js';
import { playSound } from './audio.js';
import { LEVELS } from './levels.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

const state = createGame();
attachInput(canvas, state);

function findById(id, side = 0) {
  const d = state.level.diffs.find((v) => v.id === id);
  if (d) guessAt(state, d.x, d.y, side);
}

function applyShotPreset(name) {
  if (name === 'cover') {
    // Mid-hunt on level 3: three circled, four still hiding, combo lit.
    startLevel(state, 2, false);
    state.score = 640;
    state.elapsed = 38;
    state.timeLeft = 96;
    findById('flag', 0);
    state.elapsed = 41;
    findById('apples', 1);
    state.elapsed = 44;
    findById('cat', 0);
    state.crosshair = { side: 1, x: 430, y: 300, visible: true };
    state.message = 'Three found — four still hiding!';
    state.messageTimer = 99;
  } else if (name === 'night') {
    // The festival finale, untouched: nine differences to hunt.
    startLevel(state, 4, false);
    state.score = 2850;
    state.stars = [3, 3, 2, 3];
    state.message = 'Lantern Night — nine differences hide here.';
    state.messageTimer = 99;
  } else if (name === 'hint') {
    // Level 4 with the hint lantern glowing and a fresh wrong click.
    startLevel(state, 3, false);
    state.score = 1740;
    state.elapsed = 52;
    state.timeLeft = 71;
    findById('clock', 1);
    state.elapsed = 55;
    findById('sail', 0);
    state.crosshair = { side: 0, x: 410, y: 109, visible: false };
    useHint(state);
    guessAt(state, 250, 330, 1);
    state.message = 'Hint glowing — and a wrong click cost 5s!';
    state.messageTimer = 99;
  } else if (name === 'win') {
    // Victory screen after clearing the finale.
    startLevel(state, 4, false);
    state.score = 3120;
    state.stars = [3, 3, 2, 3];
    state.bestCombo = 5;
    state.mistakes = 2;
    state.totalTime = 402;
    state.elapsed = 88;
    state.timeLeft = 37;
    for (const d of [...state.level.diffs]) {
      state.elapsed += 3;
      guessAt(state, d.x, d.y, 0);
    }
    state.messageTimer = 0;
  }
}

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) applyShotPreset(shot);
const levelParam = Number(params.get('level'));
if (!shot && levelParam >= 1 && levelParam <= LEVELS.length) {
  startLevel(state, levelParam - 1, false);
}

// A small handle for automated play-testing in a headless browser.
window.__mosslight = {
  state,
  panels: PANELS,
  modes: MODES,
  pressButton: (id) => pressButton(state, id),
  guessAt: (x, y, side) => guessAt(state, x, y, side),
  startLevel: (i) => startLevel(state, i, false),
};

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) tick(state, dt);
  else {
    // Posed screenshots: keep animations alive, freeze the clock.
    state.shake = Math.max(0, state.shake - dt);
  }
  while (state.events.length > 0) {
    playSound(state.events.shift(), state.muted || Boolean(shot));
  }
  drawFrame(ctx, state, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
