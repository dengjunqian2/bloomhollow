// Rendering: every picture is drawn in code on one 1280x800 canvas.
// HUD, garden, crops, pond, stall, Wren, weather, particles and overlays.
import { VIEW_W, VIEW_H, POND, STALL, CAN_MAX, GOAL_COINS, DAY_LENGTH } from './tuning.js';
import { CROPS, CROP_ORDER, stageOf } from './crops.js';
import { PALETTES, SEASON_NAMES, SEASONS, seasonOfDay, dayInSeason } from './seasons.js';
import { pouchCount, pouchValue, season } from './state.js';
import { nearestBed, nearPond, nearStall } from './world.js';

const FONT = 'Trebuchet MS, Verdana, sans-serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, font, color, align = 'left') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function circle(ctx, x, y, r, color) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

// ---------------------------------------------------------------- garden

function drawBackground(ctx, pal, time) {
  ctx.fillStyle = pal.grass;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Mown stripes for a tended-garden feel.
  ctx.fillStyle = pal.grassLight;
  for (let i = 0; i < 8; i += 2) {
    ctx.fillRect(0, 76 + i * 92, VIEW_W, 46);
  }
  // Dirt paths: a walkway down the middle-right and along the bottom.
  ctx.fillStyle = pal.path;
  ctx.fillRect(648, 76, 56, 704);
  ctx.fillRect(0, 636, VIEW_W, 52);
  ctx.fillRect(648, 250, 380, 40);
  // Flower dots scattered on the grass.
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 24; i++) {
    const x = ((i * 173) % 1240) + 20;
    const y = 100 + ((i * 97) % 620);
    if (x > 60 && x < 640 && y > 90 && y < 560) continue; // keep beds clear
    circle(ctx, x, y, 2.5, i % 3 === 0 ? '#f7b8c4' : i % 3 === 1 ? '#ffffff' : '#ffd94d');
  }
}

function drawPond(ctx, state, pal, time) {
  // Animated ripples: expanding rings that loop.
  ellipse(ctx, POND.x, POND.y, POND.rx, POND.ry, '#3f8fbf');
  ellipse(ctx, POND.x, POND.y, POND.rx - 10, POND.ry - 8, '#5fb2de');
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const ph = ((time * 0.25 + i / 3) % 1);
    ctx.beginPath();
    ctx.ellipse(POND.x, POND.y, POND.rx * (0.25 + 0.65 * ph), POND.ry * (0.25 + 0.65 * ph), 0, 0, Math.PI * 2);
    ctx.globalAlpha = 0.5 * (1 - ph);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // Lily pads and reeds.
  ellipse(ctx, POND.x - 52, POND.y + 18, 22, 10, '#3f9e4d');
  ellipse(ctx, POND.x + 58, POND.y - 12, 18, 8, '#3f9e4d');
  ctx.strokeStyle = '#2f7d3a';
  ctx.lineWidth = 3;
  for (const [rx, ry] of [[POND.x - 118, POND.y - 30], [POND.x - 108, POND.y - 18], [POND.x + 112, POND.y + 28]]) {
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + 4, ry - 26);
    ctx.stroke();
  }
  text(ctx, 'POND', POND.x, POND.y - POND.ry - 8, `bold 13px ${FONT}`, '#2b6b8f', 'center');
  text(ctx, 'refills your can', POND.x, POND.y + POND.ry + 18, `12px ${FONT}`, '#2b6b8f', 'center');
}

function drawBed(ctx, bed, pal, time) {
  const wet = bed.moisture > 30;
  rr(ctx, bed.x, bed.y, bed.w, bed.h, 12);
  ctx.fillStyle = wet ? '#6b4526' : pal.soil;
  ctx.fill();
  ctx.strokeStyle = pal.soilDark;
  ctx.lineWidth = 3;
  ctx.stroke();
  // Furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(bed.x + 10, bed.y + (bed.h / 3) * i);
    ctx.lineTo(bed.x + bed.w - 10, bed.y + (bed.h / 3) * i);
    ctx.stroke();
  }
  // Moisture bar under the bed.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(bed.x + 8, bed.y + bed.h - 10, bed.w - 16, 5);
  ctx.fillStyle = bed.moisture > 50 ? '#4db2e8' : bed.moisture > 15 ? '#7cc4e8' : '#c98f4d';
  ctx.fillRect(bed.x + 8, bed.y + bed.h - 10, (bed.w - 16) * (bed.moisture / 100), 5);

  if (bed.weed) {
    ctx.strokeStyle = '#2e5d23';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 5; i++) {
      const wx = bed.x + 30 + i * 26;
      const wy = bed.y + bed.h / 2 + (i % 2) * 8 - 4;
      ctx.beginPath();
      ctx.moveTo(wx, wy + 12);
      ctx.lineTo(wx - 6, wy - 8);
      ctx.moveTo(wx, wy + 12);
      ctx.lineTo(wx, wy - 12);
      ctx.moveTo(wx, wy + 12);
      ctx.lineTo(wx + 6, wy - 8);
      ctx.stroke();
    }
  }

  if (bed.crop) drawCrop(ctx, bed, time);
  if (bed.aphid) drawAphid(ctx, bed);
}

function drawCrop(ctx, bed, time) {
  const def = CROPS[bed.crop.kind];
  const stage = stageOf(bed.crop.progress);
  const cx = bed.cx;
  const cy = bed.cy + 6;
  let scale = 1;
  if (bed.popT > 0) scale = 1 + 0.35 * Math.sin(Math.PI * (1 - bed.popT / 0.35));
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  const golden = bed.crop.golden;
  const leaf = golden ? '#d9b23a' : def.leaf;
  const fruit = golden ? '#ffd94d' : def.fruit;
  const fruitDark = golden ? '#c99a1e' : def.fruitDark;

  if (stage === 0) {
    // Sprout: two small leaves.
    ctx.strokeStyle = leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.lineTo(0, -6);
    ctx.stroke();
    ellipse(ctx, -7, -8, 7, 4, leaf);
    ellipse(ctx, 7, -8, 7, 4, leaf);
  } else if (stage === 1) {
    ctx.strokeStyle = leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.lineTo(0, -8);
    ctx.stroke();
    for (const [dx, dy, r] of [[-12, -10, 9], [12, -10, 9], [0, -16, 10]]) {
      ellipse(ctx, dx, dy, r, r * 0.55, leaf);
    }
  } else if (stage === 2) {
    for (const [dx, dy, r] of [[-16, -8, 12], [16, -8, 12], [0, -18, 13], [-8, -2, 10], [8, -2, 10]]) {
      ellipse(ctx, dx, dy, r, r * 0.6, leaf);
    }
    if (bed.crop.kind === 'carrot') {
      circle(ctx, -8, 8, 5, fruit);
      circle(ctx, 8, 8, 5, fruit);
    } else if (bed.crop.kind === 'tomato') {
      circle(ctx, -10, 0, 5, '#7fae4e');
      circle(ctx, 10, 0, 5, '#7fae4e');
    } else if (bed.crop.kind === 'pumpkin') {
      circle(ctx, 0, 6, 9, fruit);
    } else {
      ellipse(ctx, 0, 2, 14, 9, def.fruit);
    }
  } else {
    // Mature: clearly different per crop.
    if (bed.crop.kind === 'carrot') {
      for (const [dx, dy] of [[-22, 0], [0, -2], [22, 0]]) {
        ctx.fillStyle = fruit;
        ctx.beginPath();
        ctx.moveTo(dx - 7, dy - 2);
        ctx.lineTo(dx + 7, dy - 2);
        ctx.lineTo(dx, dy + 20);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = fruitDark;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      for (const dx of [-22, 0, 22]) {
        ellipse(ctx, dx - 5, -10, 8, 4, leaf);
        ellipse(ctx, dx + 5, -10, 8, 4, leaf);
      }
    } else if (bed.crop.kind === 'tomato') {
      ellipse(ctx, 0, 0, 26, 14, leaf);
      for (const [dx, dy] of [[-14, -4], [2, 4], [14, -6], [-2, -8]]) {
        circle(ctx, dx, dy, 8, fruit);
        circle(ctx, dx - 2, dy - 2, 2.5, '#ff8a7a');
      }
    } else if (bed.crop.kind === 'pumpkin') {
      circle(ctx, 0, 2, 22, fruit);
      ctx.strokeStyle = fruitDark;
      ctx.lineWidth = 2;
      for (const off of [-10, 0, 10]) {
        ctx.beginPath();
        ctx.ellipse(0, 2, 10 + Math.abs(off) * 0.4, 20, 0, -Math.PI / 2.4, Math.PI / 2.4);
        ctx.stroke();
      }
      ctx.strokeStyle = '#4a7d2e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.quadraticCurveTo(4, -26, 10, -24);
      ctx.stroke();
    } else {
      // Frost lettuce: a full pale-green head.
      for (const r of [20, 15, 10]) {
        circle(ctx, 0, 0, r, r === 20 ? def.leaf : r === 15 ? def.fruit : '#d8f2c0');
      }
    }
  }
  if (golden) {
    // Golden sparkle: a bright outline and twinkling stars.
    ctx.strokeStyle = 'rgba(255, 217, 77, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.stroke();
    const tw = 0.5 + 0.5 * Math.sin(time * 6);
    ctx.fillStyle = `rgba(255, 217, 77, ${0.4 + 0.6 * tw})`;
    for (const [sx, sy] of [[-26, -22], [24, -26], [28, 14]]) {
      ctx.fillRect(sx - 2, sy - 2, 4, 4);
    }
  }
  ctx.restore();
}

function drawAphid(ctx, bed) {
  const x = bed.cx + 18;
  const y = bed.cy - 18;
  circle(ctx, x, y, 6, '#2b2b2b');
  ctx.strokeStyle = '#2b2b2b';
  ctx.lineWidth = 1.5;
  for (const [dx, dy] of [[-6, -4], [-6, 4], [6, -4], [6, 4], [-8, 0], [8, 0]]) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + dx, y + dy);
    ctx.stroke();
  }
  circle(ctx, x + 4, y - 3, 1.5, '#ff5a5a');
  text(ctx, '!', x + 14, y - 8, `bold 16px ${FONT}`, '#c22');
}

function drawStall(ctx, state, near) {
  const { x, y, w, h } = STALL;
  // Awning.
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#c0392b' : '#fdf6e3';
    ctx.fillRect(x + i * (w / 6), y - 34, w / 6, 34);
  }
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(x, y, w, h - 20);
  ctx.fillStyle = '#a06a35';
  ctx.fillRect(x, y, w, 14);
  // Baskets of produce.
  const baskets = [['#e8821e', 30], ['#e23b2e', 90], ['#f08c1a', 150], ['#a8e08a', 210]];
  for (const [color, bx] of baskets) {
    ctx.fillStyle = '#6e4a2c';
    ctx.fillRect(x + bx, y + 52, 44, 22);
    for (let i = 0; i < 3; i++) circle(ctx, x + bx + 10 + i * 12, y + 50, 8, color);
  }
  text(ctx, 'MARKET', x + w / 2, y + 108, `bold 20px ${FONT}`, '#fdf6e3', 'center');
  text(ctx, near ? 'B — buy seed · S — sell harvest' : 'Market stall', x + w / 2, y + 132, `14px ${FONT}`, '#f2d8a0', 'center');
  if (near) {
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 3;
    rr(ctx, x - 6, y - 40, w + 12, h + 14, 10);
    ctx.stroke();
  }
}

function drawPlayer(ctx, state, time) {
  const p = state.player;
  const bob = p.moving ? Math.sin(p.walkPhase) * 2 : 0;
  // Shadow.
  ellipse(ctx, p.x, p.y + 16, 18, 6, 'rgba(0,0,0,0.25)');
  // Body: green apron tunic.
  ctx.fillStyle = '#3f7d3a';
  rr(ctx, p.x - 11, p.y - 8 + bob, 22, 22, 8);
  ctx.fill();
  ctx.fillStyle = '#5a9e4d';
  ctx.fillRect(p.x - 11, p.y - 8 + bob, 22, 8);
  // Head and straw hat.
  circle(ctx, p.x, p.y - 16 + bob, 11, '#f2c89b');
  ctx.fillStyle = '#e8c95a';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y - 22 + bob, 18, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9b23a';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y - 26 + bob, 10, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Eyes look the way Wren faces.
  circle(ctx, p.x + p.facing * 4, p.y - 17 + bob, 1.6, '#222');
  // Watering can in hand while watering.
  if (p.watering) {
    ctx.fillStyle = '#4a7fb5';
    rr(ctx, p.x + p.facing * 12, p.y - 2 + bob, 16, 12, 4);
    ctx.fill();
    ctx.strokeStyle = '#4a7fb5';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.x + p.facing * 26, p.y + 2 + bob);
    ctx.lineTo(p.x + p.facing * 38, p.y + 14 + bob);
    ctx.stroke();
  }
}

// ---------------------------------------------------------------- weather & critters

function drawWeather(ctx, view, seasonName) {
  for (const p of view.weather) {
    if (seasonName === 'winter') {
      circle(ctx, p.x, p.y, p.size, 'rgba(255,255,255,0.9)');
    } else if (seasonName === 'spring') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.globalAlpha = 1;
    } else if (seasonName === 'autumn') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = 0.9;
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      ctx.restore();
      ctx.globalAlpha = 1;
    }
  }
}

function drawButterflies(ctx, view, time) {
  for (const b of view.butterflies) {
    const x = b.x + Math.sin(time * b.speed + b.phase) * 40;
    const y = b.y + Math.cos(time * b.speed * 0.8 + b.phase) * 18;
    const flap = Math.sin(time * 10 + b.phase) * 0.7;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.ellipse(-5, 0, 6, 4 + flap * 3, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(5, 0, 6, 4 + flap * 3, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#333';
    ctx.fillRect(-1, -4, 2, 8);
    ctx.restore();
  }
}

function drawFireflies(ctx, view, time) {
  for (const f of view.fireflies) {
    const x = f.x + Math.sin(time * 0.5 + f.phase) * 30;
    const y = f.y + Math.cos(time * 0.4 + f.phase) * 20;
    const glow = 0.35 + 0.65 * Math.max(0, Math.sin(time * 2 + f.phase * 3));
    ctx.fillStyle = `rgba(255, 240, 130, ${glow})`;
    ctx.beginPath();
    ctx.arc(x, y, 3 + glow * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(255, 240, 130, ${glow * 0.9})`;
    ctx.beginPath();
    ctx.arc(x, y, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawParticles(ctx, state) {
  for (const b of state.bursts) {
    const k = b.t / 0.7;
    for (let i = 0; i < b.n; i++) {
      const a = (i / b.n) * Math.PI * 2;
      const r = 12 + k * 46;
      ctx.globalAlpha = 1 - k;
      circle(ctx, b.x + Math.cos(a) * r, b.y + Math.sin(a) * r - k * 18, 3.5, b.color);
    }
  }
  ctx.globalAlpha = 1;
  for (const d of state.waterDrops) {
    ctx.globalAlpha = 1 - d.t / 0.6;
    circle(ctx, d.x, d.y, 2.5, '#7cc4e8');
  }
  ctx.globalAlpha = 1;
  for (const c of state.coinsFlying) {
    if (c.t < c.delay) continue;
    const k = Math.min(1, (c.t - c.delay) / c.dur);
    const e = 1 - (1 - k) * (1 - k);
    const x = c.x + (36 - c.x) * e;
    const y = c.y + (36 - c.y) * e - Math.sin(k * Math.PI) * 60;
    circle(ctx, x, y, 8, '#ffd94d');
    ctx.strokeStyle = '#c99a1e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.stroke();
    text(ctx, '¢', x, y + 4, `bold 11px ${FONT}`, '#8a6d1a', 'center');
  }
}

// ---------------------------------------------------------------- HUD

function drawCalendar(ctx, state) {
  const x0 = 1055;
  const y0 = 8;
  const bw = 50;
  const bh = 56;
  for (let s = 0; s < 4; s++) {
    const x = x0 + s * (bw + 4);
    const name = SEASONS[s];
    const cur = season(state) === name;
    ctx.fillStyle = cur ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.16)';
    rr(ctx, x, y0, bw, bh, 8);
    ctx.fill();
    if (cur) {
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 2.5;
      rr(ctx, x, y0, bw, bh, 8);
      ctx.stroke();
    }
    text(ctx, SEASON_NAMES[name][0], x + bw / 2, y0 + 16, `bold 13px ${FONT}`, cur ? '#333' : '#fff', 'center');
    for (let d = 0; d < 3; d++) {
      const dayNum = s * 3 + d + 1;
      const dx = x + 12 + d * 13;
      const dy = y0 + 34;
      const past = state.day > dayNum;
      const now = state.day === dayNum;
      circle(ctx, dx, dy, now ? 6 : 5, past ? '#2f7d3a' : now ? '#e8b23a' : 'rgba(255,255,255,0.55)');
      if (now) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(dx, dy, 8, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    text(ctx, name.slice(0, 3), x + bw / 2, y0 + 52, `9px ${FONT}`, cur ? '#333' : 'rgba(255,255,255,0.75)', 'center');
  }
}

function drawHud(ctx, state) {
  ctx.fillStyle = 'rgba(24, 48, 28, 0.82)';
  ctx.fillRect(0, 0, VIEW_W, 72);
  // Coins.
  circle(ctx, 34, 36, 17, '#ffd94d');
  ctx.strokeStyle = '#c99a1e';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(34, 36, 17, 0, Math.PI * 2);
  ctx.stroke();
  text(ctx, '¢', 34, 42, `bold 18px ${FONT}`, '#8a6d1a', 'center');
  ctx.font = `bold 28px ${FONT}`;
  text(ctx, `${state.coins}`, 60, 45, `bold 28px ${FONT}`, '#fff');
  const coinsW = ctx.measureText(`${state.coins}`).width;
  ctx.font = `16px ${FONT}`;
  text(ctx, `/ ${GOAL_COINS}`, 60 + coinsW + 10, 45, `16px ${FONT}`, 'rgba(255,255,255,0.7)');
  const goalW = ctx.measureText(`/ ${GOAL_COINS}`).width;
  // Day and season, placed after the coins so three-digit totals never collide.
  text(ctx, `Day ${state.day} · ${SEASON_NAMES[season(state)]}`, 60 + coinsW + 10 + goalW + 24, 45, `bold 19px ${FONT}`, '#fff');
  // Seed slots.
  let sx = 400;
  for (const key of CROP_ORDER) {
    const def = CROPS[key];
    const sel = state.selected === key;
    ctx.fillStyle = sel ? 'rgba(255, 217, 77, 0.95)' : 'rgba(255,255,255,0.14)';
    rr(ctx, sx, 12, 96, 48, 8);
    ctx.fill();
    if (sel) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      rr(ctx, sx, 12, 96, 48, 8);
      ctx.stroke();
    }
    const fg = sel ? '#333' : '#fff';
    circle(ctx, sx + 16, 28, 7, def.fruit);
    text(ctx, `${def.seedKey.slice(-1)} ${def.name.split(' ')[1]}`, sx + 28, 30, `bold 13px ${FONT}`, fg);
    text(ctx, `x${state.seeds[key]} · ${def.seedCost}c`, sx + 28, 48, `12px ${FONT}`, fg);
    sx += 102;
  }
  // Watering can.
  text(ctx, 'Can', 816, 30, `bold 13px ${FONT}`, '#fff');
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.fillRect(816, 36, 92, 12);
  ctx.fillStyle = state.can > 25 ? '#4db2e8' : '#e8a33d';
  ctx.fillRect(816, 36, 92 * (state.can / CAN_MAX), 12);
  text(ctx, `${Math.round(state.can)}%`, 816, 64, `11px ${FONT}`, 'rgba(255,255,255,0.8)');
  // Harvest pouch.
  const pc = pouchCount(state);
  const pv = pouchValue(state);
  text(ctx, 'Pouch', 928, 30, `bold 13px ${FONT}`, '#fff');
  let px = 928;
  for (const key of CROP_ORDER) {
    if (state.pouch[key] === 0) continue;
    circle(ctx, px + 6, 46, 6, CROPS[key].fruit);
    text(ctx, `${state.pouch[key]}`, px + 16, 50, `13px ${FONT}`, '#fff');
    px += 34;
  }
  if (pc === 0) text(ctx, 'empty', 928, 50, `13px ${FONT}`, 'rgba(255,255,255,0.6)');
  text(ctx, pc > 0 ? `sell ${pv}c` : '', 928, 66, `12px ${FONT}`, '#ffd94d');
  drawCalendar(ctx, state);
}

function hintFor(state) {
  const p = state.player;
  const { bed, dist } = nearestBed(state.beds, p.x, p.y);
  if (dist < 135) {
    if (bed.aphid) return 'Space — shoo the aphid!';
    if (bed.weed) return 'Space — clear the weeds';
    if (bed.crop) {
      if (stageOf(bed.crop.progress) >= 3) {
        return `F — harvest the ripe ${CROPS[bed.crop.kind].name}${bed.crop.golden ? ' (golden! worth triple)' : ''}`;
      }
      return `Hold E — water the ${CROPS[bed.crop.kind].name} (moisture ${Math.round(bed.moisture)}%)`;
    }
    if (state.seeds[state.selected] > 0) return `F — plant ${CROPS[state.selected].name} seed`;
    return 'No seeds of this kind — go to the stall and press B';
  }
  if (nearPond(p.x, p.y)) {
    return state.can < 99 ? 'Pond — your can is refilling…' : 'Pond — your can is full';
  }
  if (nearStall(p.x, p.y)) {
    const def = CROPS[state.selected];
    const pv = pouchValue(state);
    return `Stall — B buy ${def.name} seed (${def.seedCost}c)${pv > 0 ? ` · S sell harvest (${pv}c)` : ''}`;
  }
  return 'WASD walk · 1-4 pick a seed · F plant · hold E water · Space shoo / clear weeds';
}

// ---------------------------------------------------------------- overlays

function overlay(ctx, alpha = 0.55) {
  ctx.fillStyle = `rgba(10, 25, 15, ${alpha})`;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(253, 246, 227, 0.97)';
  rr(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = 3;
  rr(ctx, x, y, w, h, 16);
  ctx.stroke();
}

function drawTitle(ctx, state, time) {
  overlay(ctx, 0.5);
  const pulse = 0.6 + 0.4 * Math.sin(time * 3);
  text(ctx, 'Bloomhollow', VIEW_W / 2, 220, `bold 84px ${FONT}`, '#fdf6e3', 'center');
  text(ctx, 'A little garden, a twelve-day year, and one harvest festival to fund.', VIEW_W / 2, 268, `20px ${FONT}`, '#fff', 'center');
  text(ctx, `Earn ${GOAL_COINS} coins by the end of Winter — plant, water, harvest, sell.`, VIEW_W / 2, 300, `bold 20px ${FONT}`, '#ffd94d', 'center');
  panel(ctx, 390, 340, 500, 210);
  const lines = [
    'WASD — walk around the garden',
    '1 – 4 — pick a seed (carrot, tomato, pumpkin, lettuce)',
    'F — plant a seed / harvest a ripe crop',
    'Hold E — water the nearest bed · pond refills the can',
    'Space — shoo an aphid / clear weeds',
    'B — buy seeds at the stall · S — sell the harvest',
    'P — pause · M — mute · R — restart',
  ];
  lines.forEach((l, i) => text(ctx, l, 640, 372 + i * 26, `16px ${FONT}`, '#333', 'center'));
  ctx.globalAlpha = pulse;
  text(ctx, '— Click or press ENTER to start —', VIEW_W / 2, 610, `bold 24px ${FONT}`, '#fff', 'center');
  ctx.globalAlpha = 1;
}

function drawSummary(ctx, state) {
  overlay(ctx, 0.5);
  const s = state.summary;
  const isLast = s.day >= 12;
  panel(ctx, 390, 180, 500, 330);
  text(ctx, isLast ? `The year is over` : `Dawn of Day ${s.day + 1}`, 640, 232, `bold 34px ${FONT}`, '#333', 'center');
  text(ctx, `${SEASON_NAMES[seasonOfDay(Math.min(12, s.day + 1))]} · Day ${Math.min(12, s.day + 1)} of 12`, 640, 264, `17px ${FONT}`, '#666', 'center');
  // The coins tally counts up over a short animation.
  const shown = Math.round(s.shown);
  text(ctx, `Coins earned: ${shown}`, 640, 318, `bold 22px ${FONT}`, '#8a6d1a', 'center');
  text(ctx, `Crops grown: ${s.grown}`, 640, 352, `18px ${FONT}`, '#333', 'center');
  text(ctx, s.withered > 0 ? `Beds withered: ${s.withered} — dry beds die after two dry dawns` : 'Beds withered: 0', 640, 384, `18px ${FONT}`, s.withered > 0 ? '#c22' : '#333', 'center');
  if (s.bonus > 0) text(ctx, `Season-turn bonus: +${s.bonus} coins`, 640, 416, `18px ${FONT}`, '#2f7d3a', 'center');
  if (s.golden) text(ctx, 'A golden sprout appeared — worth triple when harvested!', 640, 448, `bold 17px ${FONT}`, '#b8860b', 'center');
  text(ctx, isLast ? 'Press ENTER to see how the year ends' : 'Press ENTER or click to start the day', 640, 492, `bold 18px ${FONT}`, '#2f7d3a', 'center');
}

function drawEnd(ctx, state, won) {
  overlay(ctx, 0.6);
  panel(ctx, 340, 200, 600, 320);
  if (won) {
    text(ctx, 'The festival is funded!', 640, 268, `bold 40px ${FONT}`, '#2f7d3a', 'center');
    text(ctx, `You earned ${state.coins} coins — the harvest festival goes ahead,`, 640, 316, `19px ${FONT}`, '#333', 'center');
    text(ctx, 'and Bloomhollow feasts under the lanterns.', 640, 344, `19px ${FONT}`, '#333', 'center');
  } else {
    text(ctx, 'The festival fund fell short', 640, 268, `bold 38px ${FONT}`, '#a03d2a', 'center');
    text(ctx, `You earned ${state.coins} of ${GOAL_COINS} coins. The garden keeps`, 640, 316, `19px ${FONT}`, '#333', 'center');
    text(ctx, 'its secrets for another year — plant earlier, water often.', 640, 344, `19px ${FONT}`, '#333', 'center');
  }
  text(ctx, `Days: ${state.day} · Harvested: ${state.stats.harvested} · Sold: ${state.stats.sold} coins`, 640, 396, `16px ${FONT}`, '#666', 'center');
  text(ctx, 'Press R to play again', 640, 452, `bold 20px ${FONT}`, '#2f7d3a', 'center');
}

function drawPaused(ctx) {
  overlay(ctx, 0.5);
  text(ctx, 'Paused', 640, 380, `bold 48px ${FONT}`, '#fff', 'center');
  text(ctx, 'P — resume · R — restart', 640, 424, `20px ${FONT}`, '#fff', 'center');
}

// ---------------------------------------------------------------- main draw

export function drawGame(ctx, state, view, time) {
  const pal = PALETTES[season(state)];
  const sName = season(state);
  drawBackground(ctx, pal, time);
  drawPond(ctx, state, pal, time);
  for (const bed of state.beds) drawBed(ctx, bed, pal, time);
  drawStall(ctx, state, nearStall(state.player.x, state.player.y));
  drawPlayer(ctx, state, time);
  drawParticles(ctx, state);
  drawWeather(ctx, view, sName);
  if (sName === 'spring') drawButterflies(ctx, view, time);
  if (sName === 'summer' && state.dayTime > DAY_LENGTH * 0.55) drawFireflies(ctx, view, time);
  // Seasonal daylight wash.
  ctx.fillStyle = pal.light;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Summer sun.
  if (sName === 'summer') {
    circle(ctx, 1180, 110, 34, 'rgba(255, 236, 150, 0.95)');
    ctx.strokeStyle = 'rgba(255, 236, 150, 0.7)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(1180 + Math.cos(a) * 44, 110 + Math.sin(a) * 44);
      ctx.lineTo(1180 + Math.cos(a) * 58, 110 + Math.sin(a) * 58);
      ctx.stroke();
    }
  }
  drawHud(ctx, state);
  // Day progress bar under the HUD.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(0, 72, VIEW_W, 5);
  ctx.fillStyle = '#ffd94d';
  ctx.fillRect(0, 72, VIEW_W * (state.dayTime / DAY_LENGTH), 5);
  // Hint bar.
  if (state.mode === 'playing') {
    ctx.fillStyle = 'rgba(24, 48, 28, 0.75)';
    rr(ctx, 240, 756, 800, 32, 10);
    ctx.fill();
    text(ctx, hintFor(state), 640, 778, `16px ${FONT}`, '#fff', 'center');
  }
  if (state.messageT > 0) {
    ctx.globalAlpha = Math.min(1, state.messageT);
    text(ctx, state.message, 640, 120, `bold 22px ${FONT}`, '#ffd94d', 'center');
    ctx.globalAlpha = 1;
  }
  if (state.mode === 'title') drawTitle(ctx, state, time);
  if (state.mode === 'summary') drawSummary(ctx, state);
  if (state.mode === 'paused') drawPaused(ctx);
  if (state.mode === 'won') drawEnd(ctx, state, true);
  if (state.mode === 'lost') drawEnd(ctx, state, false);
}
