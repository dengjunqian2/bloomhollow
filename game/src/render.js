// Rendering: every picture in Bloomhollow is drawn in code on one canvas —
// the lawn, the beds and crops at each growth stage, Wren, the pond, the
// stall, the weather, the HUD, the calendar and every overlay.
import { W, H, CROPS, CROP_ORDER, GOAL_COINS, BEDS, POND, STALL, TREE, bedRect, bedCenter, seasonOfDay, dayInSeason } from './config.js';
import { stageOf, isMature } from './crops.js';
import { palette } from './seasons.js';
import { pouchWorth, seasonOf } from './game.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

function leaf(ctx, x, y, len, ang, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCrop(ctx, bed, cx, cy) {
  if (!bed.crop) return;
  const def = CROPS[bed.crop];
  const stage = stageOf(bed);
  const pop = 1 + bed.stagePop * 0.18;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(pop, pop);
  if (bed.golden) {
    ctx.save();
    ctx.globalAlpha = 0.35 + 0.15 * Math.sin(Date.now() / 240);
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(0, -6, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  if (stage === 0) {
    leaf(ctx, -6, 2, 14, -0.5, def.leaf);
    leaf(ctx, 6, 2, 14, 0.5, def.leaf);
  } else if (stage === 1) {
    leaf(ctx, -12, 4, 18, -0.6, def.leaf);
    leaf(ctx, 0, 0, 22, 0, def.leaf);
    leaf(ctx, 12, 4, 18, 0.6, def.leaf);
  } else if (stage === 2) {
    leaf(ctx, -18, 6, 24, -0.7, def.leaf);
    leaf(ctx, -6, -2, 26, -0.2, def.leaf);
    leaf(ctx, 8, -2, 26, 0.25, def.leaf);
    leaf(ctx, 20, 6, 24, 0.7, def.leaf);
    if (bed.crop === 'tomato' || bed.crop === 'carrot') {
      ctx.fillStyle = def.fruit;
      ctx.beginPath(); ctx.arc(-6, -8, 5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(8, -6, 5, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    // Mature: each crop gets its own unmistakable look.
    if (bed.crop === 'carrot') {
      leaf(ctx, -14, -6, 26, -0.5, def.leaf);
      leaf(ctx, 0, -12, 30, 0, def.leaf);
      leaf(ctx, 14, -6, 26, 0.5, def.leaf);
      ctx.fillStyle = bed.golden ? '#ffd94d' : def.fruit;
      ctx.beginPath(); ctx.ellipse(-8, 8, 7, 12, 0.15, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(8, 8, 7, 12, -0.15, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#b85c14'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-11, 4); ctx.lineTo(-5, 4); ctx.moveTo(5, 4); ctx.lineTo(11, 4); ctx.stroke();
    } else if (bed.crop === 'tomato') {
      leaf(ctx, -18, -4, 26, -0.6, def.leaf);
      leaf(ctx, 0, -12, 28, 0, def.leaf);
      leaf(ctx, 18, -4, 26, 0.6, def.leaf);
      ctx.fillStyle = bed.golden ? '#ffd94d' : def.fruit;
      for (const [fx, fy, fr] of [[-12, 8, 9], [10, 10, 9], [0, -2, 8]]) {
        ctx.beginPath(); ctx.arc(fx, fy, fr, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.arc(-15, 5, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(7, 7, 2.5, 0, Math.PI * 2); ctx.fill();
    } else if (bed.crop === 'pumpkin') {
      leaf(ctx, -24, -8, 26, -0.7, def.leaf);
      leaf(ctx, 24, -8, 26, 0.7, def.leaf);
      leaf(ctx, 0, -16, 24, 0, def.leaf);
      ctx.fillStyle = bed.golden ? '#ffd94d' : def.fruit;
      ctx.beginPath(); ctx.ellipse(0, 8, 24, 18, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(160,70,0,0.5)'; ctx.lineWidth = 2;
      for (const off of [-10, 0, 10]) {
        ctx.beginPath(); ctx.ellipse(off, 8, 5, 16, 0, -Math.PI / 2.4, Math.PI / 2.4); ctx.stroke();
      }
      ctx.strokeStyle = '#3f7a2e'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, -8); ctx.quadraticCurveTo(4, -16, 10, -14); ctx.stroke();
    } else {
      // Frost lettuce: a pale, round head with frilled leaves.
      leaf(ctx, -16, 0, 24, -0.8, def.leaf);
      leaf(ctx, 16, 0, 24, 0.8, def.leaf);
      leaf(ctx, 0, -10, 26, 0, def.leaf);
      ctx.fillStyle = bed.golden ? '#ffe98a' : def.fruit;
      ctx.beginPath(); ctx.arc(0, 6, 15, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#a8cf8a'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(0, 6, 10, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 6, 5, 0, Math.PI * 2); ctx.stroke();
    }
  }
  ctx.restore();
}

function drawBed(ctx, world, i, nearest) {
  const r = bedRect(i);
  const bed = world.beds[i];
  const wet = bed.moisture > 1;
  ctx.save();
  if (i === nearest) {
    ctx.strokeStyle = '#ffe98a';
    ctx.lineWidth = 4;
    rr(ctx, r.x - 5, r.y - 5, r.w + 10, r.h + 10, 14);
    ctx.stroke();
  }
  rr(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fillStyle = wet ? '#54371f' : '#6b4a2f';
  ctx.fill();
  ctx.strokeStyle = '#8a6a45';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Furrows.
  ctx.strokeStyle = wet ? '#3d2716' : '#5a3d24';
  ctx.lineWidth = 2;
  for (let f = 1; f <= 3; f++) {
    const fy = r.y + (r.h * f) / 4;
    ctx.beginPath(); ctx.moveTo(r.x + 14, fy); ctx.lineTo(r.x + r.w - 14, fy); ctx.stroke();
  }
  if (wet) {
    ctx.fillStyle = 'rgba(126,200,240,0.5)';
    for (const [dx, dy] of [[-40, -18], [30, 12], [55, -22], [-60, 22]]) {
      ellipse(ctx, r.x + r.w / 2 + dx, r.y + r.h / 2 + dy, 7, 3);
      ctx.fill();
    }
  }
  const c = bedCenter(i);
  if (bed.withered) {
    ctx.strokeStyle = '#8a7a5a';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(c.x - 12, c.y + 8); ctx.lineTo(c.x, c.y - 12); ctx.lineTo(c.x + 12, c.y + 8); ctx.stroke();
  } else if (bed.crop) {
    drawCrop(ctx, bed, c.x, c.y + 6);
    if (bed.aphid) {
      ctx.fillStyle = '#2e2a1e';
      ctx.beginPath(); ctx.arc(c.x + 34, c.y - 22, 5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#2e2a1e'; ctx.lineWidth = 1.5;
      for (const a of [-0.6, 0, 0.6]) {
        ctx.beginPath(); ctx.moveTo(c.x + 34, c.y - 24); ctx.lineTo(c.x + 34 + Math.sin(a) * 8, c.y - 32); ctx.stroke();
      }
    }
    if (bed.moisture <= 0.5 && !isMature(bed)) {
      // A dry bed shows a little blue droplet asking for water.
      ctx.fillStyle = '#5fb8e0';
      ctx.beginPath();
      ctx.arc(c.x + 62, c.y - 26, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(c.x + 62, c.y - 38);
      ctx.lineTo(c.x + 55, c.y - 26);
      ctx.lineTo(c.x + 69, c.y - 26);
      ctx.closePath();
      ctx.fill();
    }
  } else if (bed.weed) {
    ctx.strokeStyle = '#4d8a2f';
    ctx.lineWidth = 3;
    for (const [wx, wy, s] of [[-30, 0, 1], [0, -8, 1.2], [30, 2, 0.9]]) {
      ctx.beginPath(); ctx.moveTo(c.x + wx, c.y + wy + 10);
      ctx.quadraticCurveTo(c.x + wx - 6, c.y + wy - 8, c.x + wx - 10, c.y + wy - 16);
      ctx.moveTo(c.x + wx, c.y + wy + 10);
      ctx.quadraticCurveTo(c.x + wx + 2, c.y + wy - 10, c.x + wx + 4, c.y + wy - 18);
      ctx.moveTo(c.x + wx, c.y + wy + 10);
      ctx.quadraticCurveTo(c.x + wx + 8, c.y + wy - 6, c.x + wx + 12, c.y + wy - 14);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawPond(ctx, world) {
  const t = world.time;
  ctx.save();
  ellipse(ctx, POND.x, POND.y, POND.rx, POND.ry);
  ctx.fillStyle = '#5fb8e0';
  ctx.fill();
  ctx.strokeStyle = '#3a8fb8';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  for (let k = 0; k < 3; k++) {
    const ph = (t * 0.35 + k / 3) % 1;
    ellipse(ctx, POND.x, POND.y, POND.rx * 0.25 + ph * POND.rx * 0.6, (POND.ry * 0.25 + ph * POND.ry * 0.6) * 0.55);
    ctx.globalAlpha = 0.7 * (1 - ph);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // A couple of lily pads.
  ctx.fillStyle = '#3f9e3a';
  ellipse(ctx, POND.x - 42, POND.y + 12, 12, 6); ctx.fill();
  ellipse(ctx, POND.x + 48, POND.y - 8, 10, 5); ctx.fill();
  ctx.fillStyle = '#f2a7c3';
  ctx.beginPath(); ctx.arc(POND.x - 42, POND.y + 8, 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2e5a8a';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('pond', POND.x, POND.y + POND.ry + 16);
  ctx.restore();
}

function drawStall(ctx, world) {
  const s = STALL;
  ctx.save();
  // Awning.
  ctx.fillStyle = '#e23b2e';
  rr(ctx, s.x, s.y, s.w, 34, 6); ctx.fill();
  ctx.fillStyle = '#fff6e0';
  for (let k = 0; k < 4; k++) {
    ctx.fillRect(s.x + 8 + k * 30, s.y, 15, 34);
  }
  // Posts and counter.
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(s.x + 6, s.y + 34, 8, 78);
  ctx.fillRect(s.x + s.w - 14, s.y + 34, 8, 78);
  ctx.fillStyle = '#a4713d';
  rr(ctx, s.x, s.y + 100, s.w, 46, 6); ctx.fill();
  ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 2; ctx.stroke();
  // Goods on the counter: seed jars and a pumpkin.
  ctx.fillStyle = '#e07b2a'; ctx.beginPath(); ctx.arc(s.x + 26, s.y + 92, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e23b2e'; ctx.beginPath(); ctx.arc(s.x + 52, s.y + 92, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f08c1e'; ctx.beginPath(); ctx.arc(s.x + 78, s.y + 90, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#9ed68a'; ctx.beginPath(); ctx.arc(s.x + 102, s.y + 92, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff6e0';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MARKET', s.x + s.w / 2, s.y + 132);
  ctx.restore();
}

function drawTree(ctx, world, season) {
  const pal = palette(season);
  ctx.save();
  ctx.fillStyle = pal.treeTrunk;
  ctx.fillRect(TREE.x - 6, TREE.y, 12, 44);
  ctx.fillStyle = pal.tree;
  ctx.beginPath(); ctx.arc(TREE.x, TREE.y - 8, 34, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(TREE.x - 24, TREE.y + 8, 22, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(TREE.x + 24, TREE.y + 8, 22, 0, Math.PI * 2); ctx.fill();
  if (season === 'Winter') {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.arc(TREE.x, TREE.y - 30, 26, Math.PI, 0); ctx.fill();
  }
  ctx.restore();
}

function drawPlayer(ctx, world) {
  const p = world.player;
  const bob = p.walking ? Math.sin(world.time * 14) * 2 : Math.sin(world.time * 2) * 0.8;
  ctx.save();
  ctx.translate(p.x, p.y + bob * 0.3);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ellipse(ctx, 0, 12, 16, 6); ctx.fill();
  // Body: blue overalls.
  ctx.fillStyle = '#4a7ec2';
  rr(ctx, -10, -12, 20, 20, 6); ctx.fill();
  // Head.
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath(); ctx.arc(0, -20, 10, 0, Math.PI * 2); ctx.fill();
  // Straw hat.
  ctx.fillStyle = '#e8c85a';
  ellipse(ctx, 0, -24, 16, 5); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -26, 8, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#c94f42';
  ctx.fillRect(-8, -28, 16, 3);
  // Watering can when watering.
  if (p.watering) {
    ctx.save();
    ctx.translate(14 * p.facing, -6);
    ctx.rotate(p.facing * -0.5);
    ctx.fillStyle = '#7a8a99';
    rr(ctx, -4, -6, 16, 12, 3); ctx.fill();
    ctx.strokeStyle = '#5a6a79'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(12, -2); ctx.lineTo(24, 6); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawWeather(ctx, world) {
  for (const p of world.weather) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    if (p.kind === 'snow') {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath(); ctx.arc(0, 0, p.size, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'mote') {
      ctx.fillStyle = 'rgba(255,248,192,0.8)';
      ctx.beginPath(); ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = 0.85;
      ctx.beginPath(); ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  for (const b of world.butterflies) {
    const flap = Math.sin(b.t * 18) * 0.7;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.fillStyle = b.color;
    ctx.beginPath(); ctx.ellipse(-4, 0, 5, 3 + flap * 2, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(4, 0, 5, 3 + flap * 2, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  for (const f of world.fireflies) {
    ctx.save();
    ctx.globalAlpha = 0.25 + 0.55 * f.glow;
    ctx.fillStyle = '#ffe98a';
    ctx.beginPath(); ctx.arc(f.x, f.y, 3, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.12 + 0.2 * f.glow;
    ctx.beginPath(); ctx.arc(f.x, f.y, 8, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(20,40,20,0.55)';
  rr(ctx, x, y, w, h, 12);
  ctx.fill();
}

function drawCalendar(ctx, world) {
  const season = seasonOf(world);
  panel(ctx, 8, 8, 492, 96);
  const bw = 112;
  for (let s = 0; s < 4; s++) {
    const x = 16 + s * 122;
    const cur = SEASON_NAMES[s] === season;
    ctx.fillStyle = cur ? '#ffd94d' : 'rgba(255,255,255,0.16)';
    rr(ctx, x, 16, bw, 46, 8); ctx.fill();
    ctx.fillStyle = cur ? '#4a3510' : '#e8f7d8';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(SEASON_NAMES[s], x + bw / 2, 36);
    for (let d = 0; d < 3; d++) {
      const dayNum = s * 3 + d + 1;
      const dx = x + 26 + d * 30;
      ctx.fillStyle = dayNum < world.day ? '#8fe08a' : dayNum === world.day ? '#ff5a4a' : 'rgba(255,255,255,0.45)';
      ctx.beginPath(); ctx.arc(dx, 50, 6, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Day ${world.day} of 12  ·  ${season}`, 16, 86);
  if (world.hint) {
    ctx.fillStyle = 'rgba(20,40,20,0.55)';
    const tw = ctx.measureText(world.hint).width;
    rr(ctx, 8, 112, tw + 28, 26, 8); ctx.fill();
    ctx.fillStyle = '#ffe98a';
    ctx.font = '14px sans-serif';
    ctx.fillText(world.hint, 20, 130);
  }
}
const SEASON_NAMES = ['Spring', 'Summer', 'Autumn', 'Winter'];

function drawCoinsPanel(ctx, world) {
  panel(ctx, 948, 8, 324, 96);
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(976, 34, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b8860b';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('¢', 976, 39);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${world.coins} coins`, 998, 42);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '13px sans-serif';
  ctx.fillText(`goal ${GOAL_COINS} by Winter's end`, 998, 62);
  // Water bar (the can).
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, 998, 74, 200, 12, 6); ctx.fill();
  ctx.fillStyle = '#5fb8e0';
  rr(ctx, 998, 74, 200 * (world.can / 100), 12, 6); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '13px sans-serif';
  ctx.fillText('water', 1206, 85);
  // Flying coins on a sale.
  for (const c of world.coinsFlying) {
    const t = c.t / c.dur;
    const x = c.x + (976 - c.x) * t;
    const y = c.y + (34 - c.y) * t - Math.sin(t * Math.PI) * 60;
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#b8860b';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('¢', x, y + 3.5);
  }
}

function drawSeedPanel(ctx, world) {
  panel(ctx, 8, 668, 492, 92);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SEEDS  (1-4 pick · F plant)', 20, 690);
  for (let k = 0; k < 4; k++) {
    const key = CROP_ORDER[k];
    const def = CROPS[key];
    const x = 18 + k * 120;
    const sel = world.selectedSeed === key;
    ctx.fillStyle = sel ? '#ffd94d' : 'rgba(255,255,255,0.16)';
    rr(ctx, x, 698, 110, 56, 10); ctx.fill();
    ctx.fillStyle = def.seedColor;
    ctx.beginPath(); ctx.arc(x + 18, 716, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = sel ? '#4a3510' : '#ffffff';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(`${k + 1} ${def.name}`, x + 32, 720);
    ctx.fillStyle = sel ? '#6a4a10' : 'rgba(255,255,255,0.8)';
    ctx.font = '12px sans-serif';
    ctx.fillText(`×${world.seeds[key]} · ${def.seedCost}¢ · sells ${def.sell}¢`, x + 12, 742);
  }
}

function drawHarvestPanel(ctx, world) {
  panel(ctx, 900, 668, 372, 92);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('HARVEST  (S sell at the stall)', 916, 690);
  ctx.fillStyle = '#ffe98a';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`worth ${pouchWorth(world)}¢`, 1256, 690);
  ctx.textAlign = 'left';
  for (let k = 0; k < 4; k++) {
    const key = CROP_ORDER[k];
    const def = CROPS[key];
    const x = 916 + k * 88;
    ctx.fillStyle = def.seedColor;
    ctx.beginPath(); ctx.arc(x + 10, 716, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(`×${world.pouch[key]}`, x + 26, 721);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = '12px sans-serif';
    ctx.fillText(def.name, x + 4, 744);
  }
}

function drawHintBar(ctx, world) {
  const msg = 'E (hold) — water a bed  ·  F — plant the picked seed  ·  Space — shoo aphids, clear weeds  ·  B — buy seeds  ·  S — sell harvest';
  ctx.fillStyle = 'rgba(20,40,20,0.55)';
  const tw = ctx.measureText(msg).width;
  rr(ctx, (W - tw) / 2 - 16, 762, tw + 32, 26, 10); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(msg, W / 2, 780);
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(20,40,20,0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe98a';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('Bloomhollow', W / 2, 210);
  ctx.fillStyle = '#ffffff';
  ctx.font = '26px sans-serif';
  ctx.fillText('A gardening game — tend 12 beds through a 12-day year', W / 2, 258);
  ctx.font = 'bold 22px sans-serif';
  ctx.fillStyle = '#ffd94d';
  ctx.fillText(`Earn ${GOAL_COINS} coins by the end of Winter to fund the harvest festival`, W / 2, 306);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = '18px sans-serif';
  const lines = [
    'W A S D — walk      1-4 — pick a seed      F — plant / harvest',
    'Hold E — water      Space — shoo aphids, clear weeds',
    'B — buy seeds at the stall      S — sell the harvest',
    'P — pause      M — mute      R — restart',
  ];
  lines.forEach((l, i) => ctx.fillText(l, W / 2, 360 + i * 30));
  const pulse = 0.65 + 0.35 * Math.sin(world.time * 3.2);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffe98a';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('Click or press ENTER to start', W / 2, 530);
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = '15px sans-serif';
  ctx.fillText('Spring carrots, summer tomatoes, autumn pumpkins, winter lettuce —', W / 2, 580);
  ctx.fillText('each crop grows fastest in its own season. Keep the beds watered!', W / 2, 602);
}

function drawSummary(ctx, world) {
  const s = world.summary;
  if (!s) return;
  // The tally counts up over the first second of the summary.
  const tally = Math.min(1, Math.max(0, (world.time - (world.summaryAt || 0)) / 0.9));
  ctx.fillStyle = 'rgba(20,40,20,0.6)';
  ctx.fillRect(0, 0, W, H);
  const bw = 520, bh = 300;
  const x = (W - bw) / 2, y = (H - bh) / 2;
  ctx.fillStyle = '#fff6e0';
  rr(ctx, x, y, bw, bh, 16); ctx.fill();
  ctx.strokeStyle = '#c9a24e'; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#4a3510';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`Dawn of Day ${s.day + 1}`, W / 2, y + 52);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#5a4a2a';
  ctx.fillText(`Day ${s.day} is done — dawn of day ${s.day + 1}`, W / 2, y + 88);
  ctx.textAlign = 'left';
  ctx.font = '19px sans-serif';
  const rows = [
    [`Coins earned`, `+${Math.round(s.coinsEarned * tally)}¢`],
    [`Crops grown`, `${Math.round(s.cropsGrown * tally)}`],
    [`Beds withered`, `${Math.round(s.withered * tally)}`],
  ];
  if (s.bonus > 0) rows.push([`Season-turn bonus`, `+${Math.round(s.bonus * tally)}¢`]);
  rows.forEach(([label, val], i) => {
    ctx.fillStyle = '#5a4a2a';
    ctx.fillText(label, x + 60, y + 130 + i * 34);
    ctx.fillStyle = '#b8860b';
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText(val, x + bw - 130, y + 130 + i * 34);
    ctx.font = '19px sans-serif';
  });
  ctx.textAlign = 'center';
  const pulse = 0.65 + 0.35 * Math.sin(world.time * 3.2);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#4a7ec2';
  ctx.font = 'bold 19px sans-serif';
  ctx.fillText('Press ENTER or click to start the new day', W / 2, y + bh - 28);
  ctx.globalAlpha = 1;
}

function drawPaused(ctx, world) {
  ctx.fillStyle = 'rgba(20,40,20,0.6)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText('Paused', W / 2, H / 2 - 10);
  ctx.font = '19px sans-serif';
  ctx.fillText('P to resume · R to restart', W / 2, H / 2 + 30);
}

function drawEnd(ctx, world, won) {
  ctx.fillStyle = won ? 'rgba(30,60,20,0.78)' : 'rgba(50,30,20,0.78)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#ffe98a' : '#ffb347';
  ctx.font = 'bold 52px sans-serif';
  ctx.fillText(won ? 'The festival is funded!' : 'The festival falls short…', W / 2, 300);
  ctx.fillStyle = '#ffffff';
  ctx.font = '24px sans-serif';
  ctx.fillText(
    won
      ? `You earned ${world.coins} coins — Bloomhollow celebrates all Winter long.`
      : `You earned ${world.coins} of ${GOAL_COINS} coins. The garden will try again next year.`,
    W / 2, 352,
  );
  const pulse = 0.65 + 0.35 * Math.sin(world.time * 3.2);
  ctx.globalAlpha = pulse;
  ctx.font = 'bold 21px sans-serif';
  ctx.fillStyle = '#ffe98a';
  ctx.fillText('Press R or ENTER to play again', W / 2, 420);
  ctx.globalAlpha = 1;
}

export function render(ctx, world, nearest) {
  const season = seasonOf(world);
  const pal = palette(season);
  // Lawn: checkerboard grass.
  const tile = 80;
  for (let ty = 0; ty < H / tile; ty++) {
    for (let tx = 0; tx < W / tile; tx++) {
      ctx.fillStyle = (tx + ty) % 2 === 0 ? pal.grassA : pal.grassB;
      ctx.fillRect(tx * tile, ty * tile, tile, tile);
    }
  }
  // Soft daylight wash.
  ctx.fillStyle = pal.light;
  ctx.fillRect(0, 0, W, H);
  // Summer sun, clear of the coins panel.
  if (season === 'Summer') {
    ctx.fillStyle = 'rgba(255,240,150,0.9)';
    ctx.beginPath(); ctx.arc(880, 60, 26, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,240,150,0.7)';
    ctx.lineWidth = 3;
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + world.time * 0.05;
      ctx.beginPath();
      ctx.moveTo(880 + Math.cos(a) * 34, 60 + Math.sin(a) * 34);
      ctx.lineTo(880 + Math.cos(a) * 46, 60 + Math.sin(a) * 46);
      ctx.stroke();
    }
  }
  drawTree(ctx, world, season);
  drawPond(ctx, world);
  drawStall(ctx, world);
  for (let i = 0; i < world.beds.length; i++) drawBed(ctx, world, i, nearest);
  // Particles under the player.
  for (const pt of world.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  drawPlayer(ctx, world);
  drawWeather(ctx, world);
  // Title pill.
  ctx.fillStyle = 'rgba(20,40,20,0.55)';
  const title = 'Bloomhollow — a gardening game';
  ctx.font = 'bold 15px sans-serif';
  const tw = ctx.measureText(title).width;
  rr(ctx, (W - tw) / 2 - 14, 8, tw + 28, 30, 10); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(title, W / 2, 28);
  drawCalendar(ctx, world);
  drawCoinsPanel(ctx, world);
  drawSeedPanel(ctx, world);
  drawHarvestPanel(ctx, world);
  if (world.state === 'play' || world.state === 'paused') drawHintBar(ctx, world);
  if (world.state === 'title') drawTitle(ctx, world);
  if (world.state === 'summary') drawSummary(ctx, world);
  if (world.state === 'paused') drawPaused(ctx, world);
  if (world.state === 'won') drawEnd(ctx, world, true);
  if (world.state === 'lost') drawEnd(ctx, world, false);
}
