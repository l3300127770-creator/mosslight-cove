// Procedural storybook painting of Mosslight Cove.
// drawScene paints one panel; `altered` flips the right-hand picture's
// differences on. Both panels share one seeded scatter of decoy detail
// (stars, rain, petals, cobbles) so only the listed differences differ.

import { PANEL_W, PANEL_H } from './levels.js';

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function blob(ctx, x, y, r, fill) {
  circle(ctx, x, y, r, fill);
  circle(ctx, x - r * 0.8, y + r * 0.25, r * 0.7, fill);
  circle(ctx, x + r * 0.85, y + r * 0.2, r * 0.75, fill);
  circle(ctx, x + r * 0.1, y - r * 0.45, r * 0.65, fill);
}

function box(ctx, x, y, w, h, fill, ink) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
  if (ink) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
  }
}

function tri(ctx, x1, y1, x2, y2, x3, y3, fill, ink) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (ink) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function line(ctx, x1, y1, x2, y2, colour, width) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.stroke();
}

export function drawScene(ctx, originX, originY, level, altered, nowMs) {
  const p = level.palette;
  const has = (id) => altered && level.diffs.some((d) => d.id === id);
  const rnd = seeded(1234 + level.name.length * 77);

  ctx.save();
  ctx.beginPath();
  ctx.rect(originX, originY, PANEL_W, PANEL_H);
  ctx.clip();
  ctx.translate(originX, originY);

  drawSky(ctx, p, rnd, has, nowMs);
  drawHills(ctx, p);
  drawLighthouse(ctx, p, nowMs);
  drawHouses(ctx, p, has);
  drawClockTower(ctx, p, has);
  drawTrees(ctx, p, has, rnd);
  drawLanternString(ctx, p, has, nowMs);
  drawStalls(ctx, p, has);
  drawSignpost(ctx, p, has);
  drawDockAndWater(ctx, p, rnd, nowMs);
  drawBoats(ctx, p, has, nowMs);
  drawDockProps(ctx, p, has, rnd);
  drawCat(ctx, p, has);
  drawWeather(ctx, p, level.weather, rnd, nowMs);

  ctx.restore();
}

function drawSky(ctx, p, rnd, has, nowMs) {
  const grad = ctx.createLinearGradient(0, 0, 0, 340);
  grad.addColorStop(0, p.skyTop);
  grad.addColorStop(0.55, p.skyMid);
  grad.addColorStop(1, p.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);

  if (p.night) {
    for (let i = 0; i < 90; i++) {
      const x = rnd() * PANEL_W;
      const y = rnd() * 230;
      const tw = 0.5 + 0.5 * Math.sin(nowMs / 700 + i * 1.7);
      ctx.globalAlpha = 0.35 + 0.6 * tw;
      circle(ctx, x, y, i % 7 === 0 ? 2.2 : 1.3, '#ffffff');
    }
    ctx.globalAlpha = 1;
  }

  // Sun / moon in the top-right corner (a possible difference).
  const ox = 540;
  const oy = 58;
  circle(ctx, ox, oy, 40, p.orbRing + '55');
  circle(ctx, ox, oy, 27, p.orb);
  ctx.strokeStyle = p.orbRing;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(ox, oy, 27, 0, Math.PI * 2);
  ctx.stroke();
  if (has('moon')) {
    // Crescent bite taken out of the orb.
    circle(ctx, ox + 14, oy - 8, 21, p.skyTop);
  } else {
    circle(ctx, ox - 8, oy - 4, 3, p.ink);
    circle(ctx, ox + 9, oy - 4, 3, p.ink);
    ctx.beginPath();
    ctx.arc(ox, oy + 4, 10, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = p.ink;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    circle(ctx, ox - 16, oy + 7, 5, '#ff9e9e88');
    circle(ctx, ox + 17, oy + 7, 5, '#ff9e9e88');
  }

  // Clouds.
  const cloud = p.night ? '#2c4468' : '#ffffff';
  ctx.globalAlpha = p.night ? 0.85 : 0.92;
  blob(ctx, 110, 66, 26, cloud);
  blob(ctx, 300, 44, 20, cloud);
  blob(ctx, 448, 118, 22, cloud);
  blob(ctx, 180, 128, 17, cloud);
  ctx.globalAlpha = 1;

  // Kite (a possible difference: it vanishes).
  if (!has('kite')) {
    const kx = 512;
    const ky = 128 + Math.sin(nowMs / 900) * 4;
    tri(ctx, kx, ky - 26, kx + 18, ky, kx, ky + 30, '#e63946', p.ink);
    tri(ctx, kx, ky - 26, kx - 18, ky, kx, ky + 30, '#ffd166', p.ink);
    ctx.beginPath();
    ctx.moveTo(kx, ky + 30);
    ctx.quadraticCurveTo(kx - 16, ky + 62, kx + 4, ky + 92);
    ctx.strokeStyle = p.ink;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    for (let i = 0; i < 3; i++) {
      circle(ctx, kx - 6 + i * 5, ky + 48 + i * 18, 4, i % 2 ? '#06d6a0' : '#118ab2');
    }
  }

  // Gulls (one is a possible difference).
  drawGull(ctx, 150, 92, p.ink, nowMs, 0);
  drawGull(ctx, 392, 70, p.ink, nowMs, 2);
  if (!has('bird')) drawGull(ctx, 452, 96, p.ink, nowMs, 4);
  drawGull(ctx, 238, 118, p.ink, nowMs, 1);
}

function drawGull(ctx, x, y, ink, nowMs, phase) {
  const flap = Math.sin(nowMs / 260 + phase) * 5;
  ctx.beginPath();
  ctx.moveTo(x - 15, y + flap);
  ctx.quadraticCurveTo(x - 5, y - 7, x, y);
  ctx.quadraticCurveTo(x + 5, y - 7, x + 15, y + flap);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.stroke();
  circle(ctx, x, y + 1, 2.6, ink);
}

function drawHills(ctx, p) {
  ctx.beginPath();
  ctx.moveTo(0, 300);
  ctx.quadraticCurveTo(120, 210, 250, 272);
  ctx.quadraticCurveTo(400, 205, 596, 285);
  ctx.lineTo(596, 400);
  ctx.lineTo(0, 400);
  ctx.closePath();
  ctx.fillStyle = p.hillFar;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(0, 345);
  ctx.quadraticCurveTo(160, 285, 330, 332);
  ctx.quadraticCurveTo(470, 292, 596, 340);
  ctx.lineTo(596, 420);
  ctx.lineTo(0, 420);
  ctx.closePath();
  ctx.fillStyle = p.hillNear;
  ctx.fill();

  // Tiny pines sprinkled on the hills.
  const pines = [40, 88, 205, 262, 470, 528, 566, 130, 420];
  for (const x of pines) {
    const y = 318 - Math.abs(x - 300) * 0.06;
    tri(ctx, x, y - 30, x - 11, y, x + 11, y, p.hillNear, null);
    tri(ctx, x, y - 44, x - 8, y - 18, x + 8, y - 18, p.hillNear, null);
  }
}

function drawLighthouse(ctx, p, nowMs) {
  const x = 52;
  // Beam sweeping gently at dusk and night.
  if (p.night || p.skyTop === '#5b4a8a') {
    ctx.save();
    ctx.globalAlpha = 0.16;
    const sway = Math.sin(nowMs / 2400) * 26;
    tri(ctx, x, 138, 300, 96 + sway, 300, 176 + sway, '#ffe9a8', null);
    ctx.restore();
  }
  box(ctx, x - 17, 160, 34, 150, '#f8f4e8', p.ink);
  box(ctx, x - 17, 196, 34, 26, '#d64541', p.ink);
  box(ctx, x - 17, 252, 34, 26, '#d64541', p.ink);
  box(ctx, x - 13, 132, 26, 28, '#ffd166', p.ink);
  tri(ctx, x, 104, x - 20, 134, x + 20, 134, '#37474f', p.ink);
  circle(ctx, x, 146, 7, '#fff6c9');
  box(ctx, x - 7, 282, 14, 28, '#5d4037', p.ink);
  circle(ctx, x, 240, 6, '#37474f');
}

function drawHouses(ctx, p, has) {
  const houses = [
    { x: 92, w: 78, top: 252 },
    { x: 178, w: 70, top: 266 },
    { x: 356, w: 82, top: 248 },
    { x: 446, w: 72, top: 262 },
    { x: 520, w: 66, top: 256 },
  ];
  houses.forEach((h, i) => {
    const base = 368;
    box(ctx, h.x, h.top + 26, h.w, base - h.top - 26, p.walls[i], p.ink);
    tri(ctx, h.x + h.w / 2, h.top - 8, h.x - 8, h.top + 30, h.x + h.w + 8, h.top + 30, p.roofs[i], p.ink);
    // Roof tiles.
    ctx.globalAlpha = 0.25;
    for (let t = 0; t < 3; t++) {
      line(ctx, h.x + 6 + t * 4, h.top + 22 - t * 8, h.x + h.w - 6 - t * 4, h.top + 22 - t * 8, '#000000', 2);
    }
    ctx.globalAlpha = 1;
    // Windows: two up, one down; lit warm at night.
    const lit = p.night ? '#ffd166' : '#bfe6f2';
    const win = (wx, wy, dark) => {
      box(ctx, wx, wy, 17, 21, dark ? '#546e7a' : lit, p.ink);
      line(ctx, wx + 8.5, wy, wx + 8.5, wy + 21, p.ink, 1.6);
      line(ctx, wx, wy + 10.5, wx + 17, wy + 10.5, p.ink, 1.6);
      box(ctx, wx - 3, wy + 21, 23, 5, '#7a9a5b', p.ink);
      circle(ctx, wx + 3, wy + 20, 3, '#ef6f9c');
      circle(ctx, wx + 13, wy + 20, 3, '#ffd166');
    };
    const darkWindow = has('window') && i === 3;
    win(h.x + 10, h.top + 42, darkWindow);
    win(h.x + h.w - 27, h.top + 42, false);
    // Door (house 3's door is a possible difference).
    const doorColour = has('door') && i === 2 ? '#2a9d8f' : ['#7a4a2b', '#5d6e9e', '#a63d2a', '#6a7f4f', '#7a4a6e'][i];
    box(ctx, h.x + h.w / 2 - 11, base - 42, 22, 42, doorColour, p.ink);
    circle(ctx, h.x + h.w / 2 + 6, base - 20, 2.6, '#ffd166');
    circle(ctx, h.x + h.w / 2, base - 50, 8, lit);
    ctx.strokeStyle = p.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(h.x + h.w / 2, base - 50, 8, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Chimney with smoke on the fourth house (smoke is a difference).
  box(ctx, 456, 232, 16, 34, '#9a6a52', p.ink);
  const puffs = has('smoke') ? 1 : 4;
  for (let i = 0; i < puffs; i++) {
    ctx.globalAlpha = 0.75 - i * 0.14;
    blob(ctx, 468 + i * 13, 218 - i * 17, 10 + i * 3.5, '#ffffff');
  }
  ctx.globalAlpha = 1;
  // Second chimney, always smoking, as a decoy.
  box(ctx, 112, 224, 15, 32, '#9a6a52', p.ink);
  for (let i = 0; i < 3; i++) {
    ctx.globalAlpha = 0.7 - i * 0.15;
    blob(ctx, 122 + i * 11, 210 - i * 15, 9 + i * 3, '#ffffff');
  }
  ctx.globalAlpha = 1;
}

function drawClockTower(ctx, p, has) {
  const x = 282;
  box(ctx, x, 150, 50, 218, '#efe3cc', p.ink);
  box(ctx, x - 5, 138, 60, 16, '#8a6242', p.ink);
  tri(ctx, x + 25, 66, x - 8, 140, x + 58, 140, '#37505e', p.ink);
  // Stone courses.
  ctx.globalAlpha = 0.18;
  for (let y = 196; y < 360; y += 26) line(ctx, x + 3, y, x + 47, y, '#000000', 2);
  ctx.globalAlpha = 1;
  // Arched doorway and slit windows.
  box(ctx, x + 14, 322, 22, 46, '#5d4037', p.ink);
  box(ctx, x + 19, 236, 12, 24, p.night ? '#ffd166' : '#bfe6f2', p.ink);
  box(ctx, x + 19, 282, 12, 24, p.night ? '#ffd166' : '#bfe6f2', p.ink);

  // Clock face (hands are a possible difference).
  circle(ctx, 307, 158, 24, '#fffdf4');
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(307, 158, 24, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    circle(ctx, 307 + Math.sin(a) * 19, 158 - Math.cos(a) * 19, i % 3 === 0 ? 2.4 : 1.3, p.ink);
  }
  const hourAngle = has('clock') ? (8.4 / 12) * Math.PI * 2 : (4.1 / 12) * Math.PI * 2;
  const minAngle = has('clock') ? (0.78) * Math.PI * 2 : (0.08) * Math.PI * 2;
  line(ctx, 307, 158, 307 + Math.sin(hourAngle) * 12, 158 - Math.cos(hourAngle) * 12, p.ink, 4);
  line(ctx, 307, 158, 307 + Math.sin(minAngle) * 18, 158 - Math.cos(minAngle) * 18, '#c1502e', 3);
  circle(ctx, 307, 158, 3.4, '#c1502e');

  // Flag on the spire (colour is a possible difference).
  line(ctx, 307, 66, 307, 34, p.ink, 3);
  const flagColour = has('flag') ? '#2a9d8f' : '#e63946';
  ctx.beginPath();
  ctx.moveTo(307, 36);
  ctx.quadraticCurveTo(326, 40, 340, 46);
  ctx.quadraticCurveTo(326, 54, 307, 58);
  ctx.closePath();
  ctx.fillStyle = flagColour;
  ctx.fill();
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 2;
  ctx.stroke();
  circle(ctx, 307, 32, 4, '#ffd166');
}

function drawTrees(ctx, p, has, rnd) {
  const tree = (x, baseY, s, apples) => {
    box(ctx, x - 5 * s, baseY - 44 * s, 10 * s, 44 * s, '#6e4a2f', p.ink);
    blob(ctx, x, baseY - 78 * s, 34 * s, p.night ? '#234434' : '#4e7d46');
    blob(ctx, x - 22 * s, baseY - 56 * s, 22 * s, p.night ? '#1d3a2c' : '#5d8f52');
    blob(ctx, x + 23 * s, baseY - 58 * s, 23 * s, p.night ? '#2a4f3a' : '#679c58');
    if (apples) {
      const spots = [[-18, -84], [6, -98], [20, -70], [-4, -64], [14, -88], [-24, -62]];
      for (const [dx, dy] of spots) circle(ctx, x + dx * s, baseY + dy * s, 5 * s, '#e63946');
    }
  };
  // The apple tree by the second cottage (fruit is a difference).
  tree(146, 372, 1.0, !has('apples'));
  tree(262, 376, 0.8, false);
  tree(566, 374, 0.9, true);
  // Bushes and flower drifts along the lane.
  for (let i = 0; i < 14; i++) {
    const x = 24 + rnd() * 548;
    const y = 366 + rnd() * 14;
    blob(ctx, x, y, 9 + rnd() * 7, p.night ? '#22402f' : '#5d8f52');
    if (i % 3 === 0) circle(ctx, x + 4, y - 6, 3, ['#ef6f9c', '#ffd166', '#ffffff'][i % 3]);
  }
}

function drawLanternString(ctx, p, has, nowMs) {
  // Two swags of festival lanterns across the top of the scene.
  const swags = [
    { x1: 8, y1: 40, x2: 300, y2: 26, sag: 58 },
    { x1: 300, y1: 26, x2: 590, y2: 44, sag: 62 },
  ];
  const colours = ['#ef476f', '#ffd166', '#06d6a0', '#118ab2', '#f78c6b'];
  let index = 0;
  for (const s of swags) {
    ctx.beginPath();
    ctx.moveTo(s.x1, s.y1);
    ctx.quadraticCurveTo((s.x1 + s.x2) / 2, Math.max(s.y1, s.y2) + s.sag * 2, s.x2, s.y2);
    ctx.strokeStyle = p.ink;
    ctx.lineWidth = 2;
    ctx.stroke();
    for (let i = 1; i <= 7; i++) {
      const t = i / 8;
      const x = (1 - t) * (1 - t) * s.x1 + 2 * (1 - t) * t * ((s.x1 + s.x2) / 2) + t * t * s.x2;
      const y = (1 - t) * (1 - t) * s.y1 + 2 * (1 - t) * t * (Math.max(s.y1, s.y2) + s.sag * 2) + t * t * s.y2;
      const sway = Math.sin(nowMs / 800 + index * 1.3) * 2;
      let colour = colours[index % colours.length];
      // The lantern near (410, 84) is a possible difference.
      if (has('lantern') && Math.abs(x - 410) < 26) colour = '#b388ff';
      if (p.night) circle(ctx, x + sway, y + 13, 17, colour + '44');
      line(ctx, x, y, x + sway, y + 5, p.ink, 1.6);
      ctx.beginPath();
      ctx.ellipse(x + sway, y + 14, 8.5, 10.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = colour;
      ctx.fill();
      ctx.strokeStyle = p.ink;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      line(ctx, x + sway - 5, y + 6, x + sway - 5, y + 22, p.ink + '66', 1.2);
      line(ctx, x + sway + 5, y + 6, x + sway + 5, y + 22, p.ink + '66', 1.2);
      index++;
    }
  }
}

function drawStalls(ctx, p, has) {
  // Left market stall (awning stripes are a possible difference).
  const stall = (x, stripeA, stripeB, goods) => {
    box(ctx, x, 372, 86, 34, '#8a6242', p.ink);
    line(ctx, x + 4, 372, x + 4, 338, p.ink, 4);
    line(ctx, x + 82, 372, x + 82, 338, p.ink, 4);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? stripeA : stripeB;
      ctx.beginPath();
      ctx.moveTo(x - 6 + i * 16.5, 338);
      ctx.lineTo(x + 10.5 + i * 16.5, 338);
      ctx.lineTo(x + 6 + i * 16.5, 318);
      ctx.lineTo(x - 11 + i * 16.5, 318);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = p.ink;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      circle(ctx, x + 2 + i * 16.5, 340, 5, i % 2 ? stripeA : stripeB);
    }
    goods.forEach((colour, i) => {
      const gx = x + 12 + (i % 4) * 19;
      const gy = 362 - Math.floor(i / 4) * 13;
      circle(ctx, gx, gy, 7, colour);
      circle(ctx, gx - 2, gy - 2, 2, '#ffffff88');
    });
  };
  const leftA = has('awning') ? '#2a9d8f' : '#e63946';
  stall(74, leftA, '#fff6e0', ['#f4845f', '#ffd166', '#e63946', '#f2cc8f', '#e76f51', '#ffd166', '#f4845f', '#e63946']);
  stall(452, '#118ab2', '#fff6e0', ['#90be6d', '#43aa8b', '#f9c74f', '#90be6d', '#577590', '#43aa8b', '#f9c74f', '#90be6d']);
}

function drawSignpost(ctx, p, has) {
  const x = 352;
  box(ctx, x - 3, 318, 7, 62, '#6e4a2f', p.ink);
  circle(ctx, x, 314, 6, '#ffd166');
  const dir = has('sign') ? -1 : 1;
  // Top board points one way or the other (a possible difference).
  ctx.beginPath();
  ctx.moveTo(x - 30 * dir, 326);
  ctx.lineTo(x + 26 * dir, 326);
  ctx.lineTo(x + 38 * dir, 334);
  ctx.lineTo(x + 26 * dir, 342);
  ctx.lineTo(x - 30 * dir, 342);
  ctx.closePath();
  ctx.fillStyle = '#a47148';
  ctx.fill();
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fff6e0';
  ctx.font = 'bold 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('PIER', x - 2 * dir, 338);
  // Lower board always points left, as a decoy.
  ctx.beginPath();
  ctx.moveTo(x + 28, 348);
  ctx.lineTo(x - 24, 348);
  ctx.lineTo(x - 36, 355);
  ctx.lineTo(x - 24, 362);
  ctx.lineTo(x + 28, 362);
  ctx.closePath();
  ctx.fillStyle = '#8a6242';
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff6e0';
  ctx.fillText('BAKERY', x + 2, 359);
}

function drawDockAndWater(ctx, p, rnd, nowMs) {
  // Lane, then dock planks, then water.
  ctx.fillStyle = p.ground;
  ctx.fillRect(0, 368, PANEL_W, 44);
  ctx.globalAlpha = 0.3;
  for (let i = 0; i < 40; i++) {
    circle(ctx, rnd() * PANEL_W, 374 + rnd() * 32, 3 + rnd() * 4, '#00000033');
  }
  ctx.globalAlpha = 1;

  ctx.fillStyle = p.dock;
  ctx.fillRect(0, 406, PANEL_W, 22);
  for (let x = 0; x < PANEL_W; x += 34) line(ctx, x, 406, x, 428, p.ink + '88', 2);
  line(ctx, 0, 406, PANEL_W, 406, p.ink, 2.5);
  for (let x = 26; x < PANEL_W; x += 92) box(ctx, x, 424, 11, 34, '#5d4037', p.ink);

  const grad = ctx.createLinearGradient(0, 428, 0, PANEL_H);
  grad.addColorStop(0, p.water);
  grad.addColorStop(1, p.waterDark);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 428, PANEL_W, PANEL_H - 428);
  // Wavelets, identical in both panels.
  ctx.strokeStyle = '#ffffff66';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const x = rnd() * PANEL_W;
    const y = 438 + rnd() * 52;
    const w = 12 + rnd() * 20;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + w / 2, y - 4, x + w, y);
    ctx.stroke();
  }
  // Sparkle path under the orb.
  ctx.globalAlpha = 0.5;
  for (let i = 0; i < 8; i++) {
    const y = 436 + i * 8;
    const w = 14 + i * 5 + Math.sin(nowMs / 500 + i) * 4;
    line(ctx, 540 - w / 2, y, 540 + w / 2, y, '#ffe9a8', 2.5);
  }
  ctx.globalAlpha = 1;
}

function drawBoats(ctx, p, has, nowMs) {
  const bob = Math.sin(nowMs / 1100) * 2.5;
  // Main fishing boat (sail stripe is a possible difference).
  const bx = 196;
  const by = 452 + bob;
  line(ctx, bx, by - 62, bx, by + 6, '#5d4037', 4);
  tri(ctx, bx + 3, by - 60, bx + 3, by - 4, bx + 44, by - 4, '#fff6e0', p.ink);
  if (!has('sail')) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(bx + 3, by - 60);
    ctx.lineTo(bx + 3, by - 4);
    ctx.lineTo(bx + 44, by - 4);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = '#e63946';
    ctx.fillRect(bx, by - 34, 50, 13);
    ctx.restore();
  }
  tri(ctx, bx - 3, by - 52, bx - 3, by - 4, bx - 32, by - 4, '#ffd166', p.ink);
  ctx.beginPath();
  ctx.moveTo(bx - 52, by + 4);
  ctx.lineTo(bx + 56, by + 4);
  ctx.lineTo(bx + 40, by + 24);
  ctx.lineTo(bx - 36, by + 24);
  ctx.closePath();
  ctx.fillStyle = '#a63d2a';
  ctx.fill();
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  line(ctx, bx - 48, by + 12, bx + 50, by + 12, '#fff6e0', 3);
  circle(ctx, bx + 18, by + 13, 4, '#ffd166');
  circle(ctx, bx - 16, by + 13, 4, '#ffd166');

  // Small rowing boat on the right, a decoy.
  const rx = 452;
  const ry = 468 - bob;
  ctx.beginPath();
  ctx.moveTo(rx - 42, ry);
  ctx.lineTo(rx + 46, ry);
  ctx.lineTo(rx + 30, ry + 16);
  ctx.lineTo(rx - 28, ry + 16);
  ctx.closePath();
  ctx.fillStyle = '#2a7f8f';
  ctx.fill();
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  line(ctx, rx - 6, ry - 2, rx - 34, ry - 20, '#8a6242', 3.5);
  box(ctx, rx - 12, ry - 12, 26, 12, '#c9a876', p.ink);
  circle(ctx, rx + 22, ry - 6, 7, '#ef476f');
}

function drawDockProps(ctx, p, has, rnd) {
  // Crates on the left.
  box(ctx, 22, 378, 30, 28, '#b08968', p.ink);
  box(ctx, 30, 354, 26, 26, '#c9a876', p.ink);
  line(ctx, 22, 378, 52, 406, p.ink + '77', 2);
  line(ctx, 52, 378, 22, 406, p.ink + '77', 2);

  // Barrels on the right (one is a possible difference).
  const barrel = (x, y) => {
    ctx.beginPath();
    ctx.ellipse(x, y, 15, 20, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#9a6a42';
    ctx.fill();
    ctx.strokeStyle = p.ink;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(x, y - 14, 12, 5, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#c9a876';
    ctx.fill();
    ctx.stroke();
    line(ctx, x - 14, y - 4, x + 14, y - 4, p.ink, 2.5);
    line(ctx, x - 13, y + 10, x + 13, y + 10, p.ink, 2.5);
  };
  barrel(516, 392);
  if (!has('barrels')) barrel(548, 396);
  barrel(578, 390);

  // Flower pots along the lane (an extra bloom is a difference).
  const pot = (x, blooms) => {
    tri(ctx, x - 11, 392, x + 11, 392, x + 7, 410, '#b8552f', p.ink);
    tri(ctx, x - 11, 392, x - 7, 410, x + 7, 410, '#b8552f', p.ink);
    blob(ctx, x, 386, 10, '#4e7d46');
    const spots = [[-7, 380], [6, 378], [0, 372], [-11, 388], [11, 387]];
    for (let i = 0; i < blooms; i++) {
      circle(ctx, x + spots[i][0], spots[i][1], 4.5, ['#ef476f', '#ffd166', '#ffffff', '#f78c6b', '#b388ff'][i]);
      circle(ctx, x + spots[i][0], spots[i][1], 1.8, '#fff3b0');
    }
  };
  pot(96, has('flowers') ? 5 : 3);
  pot(292, 4);
  pot(402, 3);

  // Lamp posts.
  for (const x of [176, 428]) {
    line(ctx, x, 408, x, 330, '#37474f', 4.5);
    circle(ctx, x, 322, 16, '#ffd16655');
    circle(ctx, x, 322, 9, '#ffe9a8');
    ctx.strokeStyle = p.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, 322, 9, 0, Math.PI * 2);
    ctx.stroke();
    tri(ctx, x, 302, x - 12, 316, x + 12, 316, '#37474f', p.ink);
  }

  // Bicycle leaning by the bakery sign.
  const bx = 318;
  const by = 398;
  for (const dx of [-17, 17]) {
    ctx.beginPath();
    ctx.arc(bx + dx, by, 12, 0, Math.PI * 2);
    ctx.strokeStyle = p.ink;
    ctx.lineWidth = 2.6;
    ctx.stroke();
    circle(ctx, bx + dx, by, 2.4, p.ink);
  }
  line(ctx, bx - 17, by, bx - 2, by - 18, '#c1502e', 3.5);
  line(ctx, bx - 2, by - 18, bx + 17, by, '#c1502e', 3.5);
  line(ctx, bx - 2, by - 18, bx + 2, by, '#c1502e', 3.5);
  line(ctx, bx + 13, by - 24, bx + 17, by, p.ink, 3);
  line(ctx, bx - 8, by - 22, bx + 2, by - 22, p.ink, 3.5);

  // Scattered shells and pebbles on the dock.
  for (let i = 0; i < 10; i++) {
    circle(ctx, 20 + rnd() * 556, 410 + rnd() * 12, 2.4, '#fff6e0');
  }
}

function drawCat(ctx, p, has) {
  // The dock cat sits on a crate; its scarf is a possible difference.
  const x = 238;
  const y = 414;
  box(ctx, x - 22, y + 8, 46, 20, '#b08968', p.ink);
  line(ctx, x - 22, y + 8, x + 24, y + 28, p.ink + '66', 2);
  // Tail curling round.
  ctx.beginPath();
  ctx.arc(x + 20, y + 4, 13, -0.4, Math.PI * 1.15);
  ctx.strokeStyle = '#e8873a';
  ctx.lineWidth = 6;
  ctx.stroke();
  // Body and head.
  ctx.beginPath();
  ctx.ellipse(x, y - 4, 16, 15, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#f4a259';
  ctx.fill();
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 2;
  ctx.stroke();
  circle(ctx, x - 2, y - 24, 12, '#f4a259');
  ctx.strokeStyle = p.ink;
  ctx.beginPath();
  ctx.arc(x - 2, y - 24, 12, 0, Math.PI * 2);
  ctx.stroke();
  tri(ctx, x - 12, y - 32, x - 13, y - 44, x - 3, y - 35, '#f4a259', p.ink);
  tri(ctx, x + 2, y - 35, x + 9, y - 45, x + 10, y - 31, '#f4a259', p.ink);
  // Stripes.
  line(ctx, x - 8, y - 12, x - 2, y - 6, '#c96a28', 2.5);
  line(ctx, x + 4, y - 13, x + 9, y - 7, '#c96a28', 2.5);
  // Face.
  circle(ctx, x - 7, y - 25, 1.8, p.ink);
  circle(ctx, x + 3, y - 25, 1.8, p.ink);
  tri(ctx, x - 3, y - 20, x - 1, y - 20, x - 2, y - 18, '#ef6f9c', null);
  // Scarf.
  const scarf = has('cat') ? '#2a9d8f' : '#e63946';
  ctx.beginPath();
  ctx.ellipse(x - 2, y - 13, 12, 5, 0, 0, Math.PI * 2);
  ctx.fillStyle = scarf;
  ctx.fill();
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  box(ctx, x + 6, y - 12, 7, 16, scarf, p.ink);
  // Paws.
  circle(ctx, x - 9, y + 9, 5, '#f4a259');
  circle(ctx, x + 7, y + 9, 5, '#f4a259');
}

function drawWeather(ctx, p, weather, rnd, nowMs) {
  if (weather === 'rain') {
    ctx.strokeStyle = '#ffffff88';
    ctx.lineWidth = 1.8;
    for (let i = 0; i < 70; i++) {
      const x = rnd() * PANEL_W;
      const y = (rnd() * PANEL_H + nowMs / 6) % PANEL_H;
      line(ctx, x, y, x - 4, y + 13, '#ffffff88', 1.8);
    }
    // Puddles.
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.ellipse(50 + rnd() * 500, 382 + rnd() * 26, 22 + rnd() * 18, 5, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#bfe6f288';
      ctx.fill();
    }
  } else if (weather === 'petals' || weather === 'leaves') {
    const colour = weather === 'petals' ? '#ffb7c5' : '#f2a65a';
    for (let i = 0; i < 26; i++) {
      const x = (rnd() * PANEL_W + nowMs / 40 + i * 37) % PANEL_W;
      const y = (rnd() * 380 + nowMs / 26 + i * 53) % 420;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(nowMs / 600 + i);
      ctx.beginPath();
      ctx.ellipse(0, 0, 5, 3, 0, 0, Math.PI * 2);
      ctx.fillStyle = colour;
      ctx.globalAlpha = 0.85;
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  } else if (weather === 'fireflies') {
    for (let i = 0; i < 30; i++) {
      const x = rnd() * PANEL_W + Math.sin(nowMs / 900 + i * 2.1) * 9;
      const y = 240 + rnd() * 220 + Math.cos(nowMs / 1100 + i * 1.4) * 7;
      const glow = 0.4 + 0.6 * Math.abs(Math.sin(nowMs / 700 + i));
      ctx.globalAlpha = glow;
      circle(ctx, x, y, 5.5, '#ffe9a866');
      circle(ctx, x, y, 2.2, '#fff3b0');
    }
    ctx.globalAlpha = 1;
  }
}
