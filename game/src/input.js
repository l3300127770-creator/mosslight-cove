// Mouse and keyboard controls. Clicks land on either picture;
// the keyboard drives a crosshair that can hop between the two.

import { PANELS, VIEW_W, VIEW_H, getButtons } from './render.js';
import { PANEL_W, PANEL_H } from './levels.js';
import { MODES, guessAt, useHint, togglePause, nextLevel, restartRun, restartLevel } from './state.js';
import { unlockAudio } from './audio.js';

function toViewCoords(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
    y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
  };
}

export function panelAt(viewX, viewY) {
  for (let side = 0; side < PANELS.length; side++) {
    const o = PANELS[side];
    if (viewX >= o.x && viewX <= o.x + PANEL_W && viewY >= o.y && viewY <= o.y + PANEL_H) {
      return { side, x: viewX - o.x, y: viewY - o.y };
    }
  }
  return null;
}

export function pressButton(state, id) {
  switch (id) {
    case 'hint':
      useHint(state);
      break;
    case 'pause':
    case 'resume':
      togglePause(state);
      break;
    case 'restart':
      restartRun(state);
      break;
    case 'restart-level':
    case 'replay-level':
    case 'retry':
      restartLevel(state);
      break;
    case 'next':
      nextLevel(state);
      break;
    case 'sound':
      state.muted = !state.muted;
      break;
    default:
      break;
  }
}

export function attachInput(canvas, state) {
  canvas.addEventListener('pointerdown', (event) => {
    unlockAudio();
    const { x, y } = toViewCoords(canvas, event);
    for (const b of getButtons(state)) {
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        pressButton(state, b.id);
        return;
      }
    }
    const hit = panelAt(x, y);
    if (hit && state.mode === MODES.PLAYING) {
      state.crosshair = { side: hit.side, x: hit.x, y: hit.y, visible: true };
      guessAt(state, hit.x, hit.y, hit.side);
    }
  });

  canvas.addEventListener('pointermove', (event) => {
    const { x, y } = toViewCoords(canvas, event);
    const hit = panelAt(x, y);
    canvas.style.cursor = hit && state.mode === MODES.PLAYING ? 'crosshair' : 'pointer';
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    const c = state.crosshair;
    const step = event.shiftKey ? 42 : 16;
    const moves = {
      arrowleft: [-step, 0], a: [-step, 0],
      arrowright: [step, 0], d: [step, 0],
      arrowup: [0, -step], w: [0, -step],
      arrowdown: [0, step], s: [0, step],
    };
    if (moves[key] && state.mode === MODES.PLAYING) {
      event.preventDefault();
      unlockAudio();
      c.visible = true;
      c.x = Math.max(8, Math.min(PANEL_W - 8, c.x + moves[key][0]));
      c.y = Math.max(8, Math.min(PANEL_H - 8, c.y + moves[key][1]));
      return;
    }
    switch (key) {
      case 'tab':
        event.preventDefault();
        c.side = c.side === 0 ? 1 : 0;
        c.visible = true;
        break;
      case ' ':
      case 'enter':
        event.preventDefault();
        unlockAudio();
        if (state.mode === MODES.PLAYING) {
          c.visible = true;
          guessAt(state, c.x, c.y, c.side);
        } else if (state.mode === MODES.LEVEL_DONE) nextLevel(state);
        else if (state.mode === MODES.VICTORY || state.mode === MODES.TIME_UP) pressButton(state, state.mode === MODES.VICTORY ? 'restart' : 'retry');
        break;
      case 'h':
        unlockAudio();
        useHint(state);
        break;
      case 'p':
      case 'escape':
        togglePause(state);
        break;
      case 'r':
        if (state.mode === MODES.VICTORY) restartRun(state);
        else restartLevel(state);
        break;
      case 'm':
        state.muted = !state.muted;
        break;
      case 'n':
        if (state.mode === MODES.LEVEL_DONE) nextLevel(state);
        break;
      default:
        break;
    }
  });
}
