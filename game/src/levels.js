// Level catalogue for Mosslight Cove: five hand-tuned scenes, each hiding
// more (and sneakier) differences in less time than the one before.
// Coordinates are panel-local: every picture is 596 x 500 units.

export const PANEL_W = 596;
export const PANEL_H = 500;

// The full pool of possible differences. `id` is the switch the scene
// painter checks when it draws the altered (right-hand) picture.
// `r` is the click radius; later levels shrink it via `tighten`.
export const DIFFERENCE_POOL = {
  flag:    { x: 318, y: 52,  r: 34, label: 'the tower flag changed colour' },
  clock:   { x: 307, y: 158, r: 34, label: 'the clock tells a different time' },
  bird:    { x: 452, y: 96,  r: 32, label: 'a gull has flown away' },
  window:  { x: 464, y: 314, r: 30, label: 'a cottage window went dark' },
  sail:    { x: 212, y: 420, r: 40, label: 'the boat sail lost its stripe' },
  cat:     { x: 236, y: 402, r: 32, label: 'the dock cat changed its scarf' },
  lantern: { x: 410, y: 109,  r: 30, label: 'one lantern glows a new colour' },
  sign:    { x: 352, y: 338, r: 34, label: 'the signpost arrow flipped' },
  flowers: { x: 96,  y: 398, r: 32, label: 'an extra flower bloomed' },
  smoke:   { x: 482, y: 202, r: 34, label: 'the chimney smoke thinned' },
  awning:  { x: 118, y: 332, r: 38, label: 'the market awning changed stripes' },
  kite:    { x: 512, y: 128, r: 34, label: 'the kite vanished' },
  barrels: { x: 548, y: 394, r: 34, label: 'a barrel went missing' },
  apples:  { x: 146, y: 292, r: 34, label: 'the apple tree lost its fruit' },
  door:    { x: 397, y: 346, r: 30, label: 'a front door was repainted' },
  moon:    { x: 540, y: 58,  r: 36, label: 'the sky orb changed its face' },
};

function makeLevel(name, subtitle, seconds, hints, tighten, palette, weather, ids) {
  return {
    name,
    subtitle,
    seconds,
    hints,
    tighten,
    palette,
    weather,
    diffs: ids.map((id) => ({ id, ...DIFFERENCE_POOL[id] })),
  };
}

export const LEVELS = [
  makeLevel(
    'Dawn Harbour', 'Level 1 · warm-up on the quay', 150, 3, 1.0,
    {
      skyTop: '#ffd9a0', skyMid: '#ffb98a', skyLow: '#fff3d6',
      hillFar: '#c98d6b', hillNear: '#8a9a5b', water: '#3e8e9e', waterDark: '#2c6e7e',
      ground: '#b08968', dock: '#8a6242', ink: '#4a3226',
      roofs: ['#c1502e', '#a63d2a', '#d97742', '#8c4a32', '#b8552f'],
      walls: ['#fff1d6', '#ffe3c2', '#f7ead2', '#ffe9d2', '#fff6e0'],
      orb: '#fff3b0', orbRing: '#ffb703', night: false,
    },
    'petals',
    ['flag', 'sail', 'cat', 'awning', 'kite'],
  ),
  makeLevel(
    'Noon Market', 'Level 2 · stalls, gulls and gossip', 145, 3, 0.95,
    {
      skyTop: '#7ec8e3', skyMid: '#a8dcf0', skyLow: '#e8f7fd',
      hillFar: '#7fb069', hillNear: '#588157', water: '#219ebc', waterDark: '#126782',
      ground: '#c9a876', dock: '#96714c', ink: '#33402e',
      roofs: ['#e63946', '#f4845f', '#e76f51', '#d62828', '#ee6c4d'],
      walls: ['#ffffff', '#fff8e7', '#fefae0', '#ffffff', '#fff3d6'],
      orb: '#fff9c4', orbRing: '#ffd60a', night: false,
    },
    'none',
    ['clock', 'bird', 'window', 'lantern', 'sign', 'barrels'],
  ),
  makeLevel(
    'Rain Garden', 'Level 3 · puddles and flower pots', 140, 3, 0.9,
    {
      skyTop: '#8fb8b0', skyMid: '#b7d3c5', skyLow: '#eef6ec',
      hillFar: '#5f8d6a', hillNear: '#3d6b4f', water: '#4a90a4', waterDark: '#356b7c',
      ground: '#9a8a6a', dock: '#7a6248', ink: '#2e4038',
      roofs: ['#6a8eae', '#527a9e', '#7ba05b', '#5b7f95', '#698c6e'],
      walls: ['#f2f7ee', '#e8f2e4', '#fdf6e3', '#eef4ea', '#f7f3e0'],
      orb: '#f4f1de', orbRing: '#c9c5a5', night: false,
    },
    'rain',
    ['flag', 'window', 'flowers', 'smoke', 'apples', 'door', 'cat'],
  ),
  makeLevel(
    'Dusk Promenade', 'Level 4 · lamps are coming on', 130, 2, 0.85,
    {
      skyTop: '#5b4a8a', skyMid: '#c86b98', skyLow: '#ffb26b',
      hillFar: '#6b5578', hillNear: '#44503f', water: '#3a6ea5', waterDark: '#2a5280',
      ground: '#8a6a52', dock: '#6e5138', ink: '#38283e',
      roofs: ['#8c3b54', '#a44a3f', '#7a3b5e', '#96424a', '#83384f'],
      walls: ['#ffe8d6', '#ffdcc2', '#fdebd0', '#ffe3cc', '#fff0da'],
      orb: '#ffd9a0', orbRing: '#ff9e5e', night: false,
    },
    'leaves',
    ['clock', 'bird', 'sail', 'lantern', 'sign', 'smoke', 'awning', 'moon'],
  ),
  makeLevel(
    'Lantern Night', 'Level 5 · the festival finale', 125, 2, 0.8,
    {
      skyTop: '#14213d', skyMid: '#1d3557', skyLow: '#3a5a80',
      hillFar: '#243b53', hillNear: '#1b2f2a', water: '#16425b', waterDark: '#0f2f42',
      ground: '#5e4a38', dock: '#4a3828', ink: '#101820',
      roofs: ['#6e2b3a', '#7a3348', '#5e2a4a', '#71313e', '#66293d'],
      walls: ['#e8dcc8', '#dccbb2', '#e5d8c0', '#e0d0b4', '#eadfc9'],
      orb: '#f8f4d8', orbRing: '#d9d2a8', night: true,
    },
    'fireflies',
    ['flag', 'clock', 'window', 'cat', 'flowers', 'kite', 'barrels', 'apples', 'door'],
  ),
];

export function remainingCount(state) {
  return state.level.diffs.length - state.found.size;
}
