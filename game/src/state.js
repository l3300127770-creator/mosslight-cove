// Game state and rules for Mosslight Cove: scoring, combo chain,
// wrong-click penalty, hints, countdown and level flow. No drawing here.

import { LEVELS } from './levels.js';

export const MODES = {
  PLAYING: 'playing',
  PAUSED: 'paused',
  LEVEL_DONE: 'level-done',
  TIME_UP: 'time-up',
  VICTORY: 'victory',
};

export function createGame() {
  const state = {
    mode: MODES.PLAYING,
    levelIndex: 0,
    level: LEVELS[0],
    found: new Set(),
    foundOrder: [],
    score: 0,
    scoreAtLevelStart: 0,
    mistakesAtLevelStart: 0,
    levelScore: 0,
    combo: 0,
    bestCombo: 0,
    comboTimer: 0,
    mistakes: 0,
    hintsLeft: LEVELS[0].hints,
    hintId: null,
    hintTimer: 0,
    timeLeft: LEVELS[0].seconds,
    elapsed: 0,
    totalTime: 0,
    stars: [],
    events: [],
    bursts: [],
    wrongMarks: [],
    lastFindAt: -10,
    crosshair: { side: 0, x: 298, y: 250, visible: false },
    shake: 0,
    message: '',
    messageTimer: 0,
    muted: false,
  };
  return state;
}

export function startLevel(state, index, keepScore = true) {
  state.levelIndex = Math.max(0, Math.min(LEVELS.length - 1, index));
  state.level = LEVELS[state.levelIndex];
  state.found = new Set();
  state.foundOrder = [];
  state.levelScore = 0;
  if (!keepScore) {
    state.score = 0;
    state.stars = [];
    state.totalTime = 0;
    state.bestCombo = 0;
    state.mistakes = 0;
  }
  state.scoreAtLevelStart = state.score;
  state.mistakesAtLevelStart = state.mistakes;
  state.combo = 0;
  state.comboTimer = 0;
  state.hintsLeft = state.level.hints;
  state.hintId = null;
  state.hintTimer = 0;
  state.timeLeft = state.level.seconds;
  state.elapsed = 0;
  state.bursts = [];
  state.wrongMarks = [];
  state.mode = MODES.PLAYING;
  state.message = state.level.subtitle;
  state.messageTimer = 3.2;
}

export function starsForLevel(state) {
  const timeRatio = state.timeLeft / state.level.seconds;
  if (state.mistakes === 0 && timeRatio > 0.35) return 3;
  if (state.mistakes <= 2 && timeRatio > 0.15) return 2;
  return 1;
}

// A guess in panel-local coordinates; either picture counts.
export function guessAt(state, x, y, side) {
  if (state.mode !== MODES.PLAYING) return 'ignored';
  const hit = state.level.diffs.find((d) => {
    if (state.found.has(d.id)) return false;
    const dx = x - d.x;
    const dy = y - d.y;
    const radius = d.r * state.level.tighten;
    return dx * dx + dy * dy <= radius * radius;
  });

  if (hit) {
    state.found.add(hit.id);
    state.foundOrder.push(hit.id);
    const chained = state.elapsed - state.lastFindAt <= 7;
    state.combo = chained ? state.combo + 1 : 1;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    state.comboTimer = 7;
    state.lastFindAt = state.elapsed;
    const points = 100 + (state.combo - 1) * 40;
    state.score += points;
    state.levelScore += points;
    if (state.hintId === hit.id) {
      state.hintId = null;
      state.hintTimer = 0;
    }
    state.bursts.push({ x: hit.x, y: hit.y, side, born: state.elapsed, points });
    state.message = `Found it — ${hit.label}! +${points}`;
    state.messageTimer = 2.6;
    state.events.push(state.combo >= 3 ? 'combo' : 'find');
    if (state.found.size === state.level.diffs.length) finishLevel(state);
    return 'found';
  }

  // Clicking an already-found spot is forgiven; anywhere else costs time.
  const already = state.level.diffs.some((d) => {
    if (!state.found.has(d.id)) return false;
    const dx = x - d.x;
    const dy = y - d.y;
    return dx * dx + dy * dy <= d.r * d.r;
  });
  if (already) {
    state.message = 'That one is already circled.';
    state.messageTimer = 1.6;
    return 'already';
  }

  state.mistakes += 1;
  state.combo = 0;
  state.comboTimer = 0;
  state.timeLeft = Math.max(0, state.timeLeft - 5);
  state.score = Math.max(0, state.score - 50);
  state.shake = 0.35;
  state.wrongMarks.push({ x, y, side, born: state.elapsed });
  state.message = 'Not there — minus 5 seconds!';
  state.messageTimer = 2.2;
  state.events.push('wrong');
  if (state.timeLeft <= 0) timeUp(state);
  return 'wrong';
}

export function useHint(state) {
  if (state.mode !== MODES.PLAYING) return false;
  if (state.hintsLeft <= 0) {
    state.message = 'No hints left this level.';
    state.messageTimer = 1.8;
    state.events.push('denied');
    return false;
  }
  const missing = state.level.diffs.filter((d) => !state.found.has(d.id));
  if (missing.length === 0) return false;
  // Hint the missing difference nearest the crosshair, so it feels aimed.
  const c = state.crosshair;
  missing.sort((a, b) => {
    const da = (a.x - c.x) ** 2 + (a.y - c.y) ** 2;
    const db = (b.x - c.x) ** 2 + (b.y - c.y) ** 2;
    return da - db;
  });
  state.hintId = missing[0].id;
  state.hintTimer = 3;
  state.hintsLeft -= 1;
  state.score = Math.max(0, state.score - 75);
  state.message = 'A lantern glows near one difference… (−75)';
  state.messageTimer = 2.4;
  state.events.push('hint');
  return true;
}

function finishLevel(state) {
  const bonus = Math.round(state.timeLeft) * 5;
  state.score += bonus;
  state.levelScore += bonus;
  state.timeBonus = bonus;
  state.stars[state.levelIndex] = starsForLevel(state);
  state.totalTime += state.elapsed;
  state.mode = state.levelIndex === LEVELS.length - 1 ? MODES.VICTORY : MODES.LEVEL_DONE;
  state.events.push(state.mode === MODES.VICTORY ? 'victory' : 'level-done');
}

function timeUp(state) {
  state.totalTime += state.elapsed;
  state.mode = MODES.TIME_UP;
  state.events.push('time-up');
}

export function nextLevel(state) {
  if (state.levelIndex < LEVELS.length - 1) startLevel(state, state.levelIndex + 1, true);
}

export function restartRun(state) {
  startLevel(state, 0, false);
}

// Replaying a level rolls score and mistakes back to the level's start,
// so a restart can never be farmed for points.
export function restartLevel(state) {
  state.score = state.scoreAtLevelStart;
  state.mistakes = state.mistakesAtLevelStart;
  startLevel(state, state.levelIndex, true);
}

export function togglePause(state) {
  if (state.mode === MODES.PLAYING) state.mode = MODES.PAUSED;
  else if (state.mode === MODES.PAUSED) state.mode = MODES.PLAYING;
}

export function tick(state, dt) {
  state.shake = Math.max(0, state.shake - dt);
  state.messageTimer = Math.max(0, state.messageTimer - dt);
  if (state.mode !== MODES.PLAYING) return;
  state.elapsed += dt;
  state.timeLeft -= dt;
  state.comboTimer = Math.max(0, state.comboTimer - dt);
  if (state.comboTimer === 0) state.combo = 0;
  state.hintTimer = Math.max(0, state.hintTimer - dt);
  if (state.hintTimer === 0) state.hintId = null;
  state.bursts = state.bursts.filter((b) => state.elapsed - b.born < 1.1);
  state.wrongMarks = state.wrongMarks.filter((m) => state.elapsed - m.born < 0.9);
  if (state.timeLeft <= 10.05 && state.timeLeft + dt > 10.05) state.events.push('hurry');
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    timeUp(state);
  }
}
