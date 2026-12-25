// Drawing Lantern Vale: dusk gradient, snow peaks, river and lake, roads, glowing
// windows, the five landmarks, villagers, a cat, deer, lantern glow and falling snow.
// All procedural canvas work — no images, no fonts, no network.

import { WORLD, LANDMARKS, PLAZA, NODES, EDGES, riverCenterX } from './world.js';

function mix(a, b, t) { return a + (b - a) * t; }
function rgba(r, g, b, a) { return `rgba(${r | 0},${g | 0},${b | 0},${a})`; }

// dusk 0 = amber evening, 1 = festival night. Colours slide between the two.
export function skyColors(dusk) {
  return {
    ground: rgba(mix(84, 34, dusk), mix(96, 48, dusk), mix(66, 72, dusk), 1),
    meadow: rgba(mix(110, 46, dusk), mix(126, 68, dusk), mix(72, 86, dusk), 1),
    road: rgba(mix(196, 108, dusk), mix(158, 92, dusk), mix(116, 96, dusk), 1),
    water: rgba(mix(86, 30, dusk), mix(120, 58, dusk), mix(168, 118, dusk), 1),
  };
}

export function drawBackdrop(ctx, cam, view, dusk, t) {
  const g = ctx.createLinearGradient(0, 0, 0, view.h);
  g.addColorStop(0, rgba(mix(64, 16, dusk), mix(44, 20, dusk), mix(96, 54, dusk), 1));
  g.addColorStop(0.45, rgba(mix(214, 44, dusk), mix(116, 44, dusk), mix(96, 92, dusk), 1));
  g.addColorStop(1, rgba(mix(250, 84, dusk), mix(164, 70, dusk), mix(96, 110, dusk), 1));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, view.w, view.h);
  // Low sun, sinking as the lanterns take over.
  const sunX = view.w * 0.78 - cam.x * 0.02, sunY = view.h * mix(0.34, 0.62, dusk);
  const sg = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 190);
  sg.addColorStop(0, rgba(255, 226, 160, mix(0.95, 0.25, dusk)));
  sg.addColorStop(1, 'rgba(255,180,90,0)');
  ctx.fillStyle = sg;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = rgba(255, 240, 200, mix(1, 0.35, dusk));
  ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, 6.29); ctx.fill();
  // Stars come out with the dark.
  if (dusk > 0.25) {
    ctx.fillStyle = rgba(255, 246, 220, (dusk - 0.25) * 1.1);
    for (let i = 0; i < 90; i++) {
      const x = ((i * 173.3) % view.w), y = ((i * 97.7) % (view.h * 0.55));
      const tw = 0.5 + 0.5 * Math.sin(t * 2 + i * 1.7);
      ctx.globalAlpha = 0.35 + 0.65 * tw;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  drawPeaks(ctx, cam, view, dusk, 0.16, 150, 0.55);
  drawPeaks(ctx, cam, view, dusk, 0.34, 205, 0.8);
}

function drawPeaks(ctx, cam, view, dusk, parallax, base, alpha) {
  const off = -cam.x * parallax;
  ctx.beginPath();
  ctx.moveTo(-60, base + 130);
  const peaks = [[0, 40], [180, -70], [330, 10], [520, -110], [700, -20], [880, -90], [1060, 0], [1240, -120], [1420, -30], [1600, -80], [1800, 20]];
  for (const [px, py] of peaks) ctx.lineTo(px + (off % 1800), base + py);
  ctx.lineTo(view.w + 80, base + 140);
  ctx.closePath();
  ctx.fillStyle = rgba(mix(92, 30, dusk), mix(74, 36, dusk), mix(118, 72, dusk), alpha);
  ctx.fill();
  // Snow caps.
  ctx.fillStyle = rgba(255, 244, 232, alpha * mix(0.95, 0.55, dusk));
  for (const [px, py] of peaks) {
    if (py > -40) continue;
    const x = px + (off % 1800), y = base + py;
    ctx.beginPath();
    ctx.moveTo(x - 34, y + 34); ctx.lineTo(x, y); ctx.lineTo(x + 34, y + 34);
    ctx.lineTo(x + 12, y + 26); ctx.lineTo(x, y + 38); ctx.lineTo(x - 14, y + 24);
    ctx.closePath(); ctx.fill();
  }
}

export function drawGround(ctx, vale, dusk, t) {
  const c = skyColors(dusk);
  ctx.fillStyle = c.ground;
  ctx.fillRect(-80, -80, WORLD.w + 160, WORLD.h + 160);
  // Meadow patches and the snowy north shoulder.
  ctx.fillStyle = c.meadow;
  for (const [x, y, rx, ry] of [[500, 500, 620, 330], [1150, 1150, 560, 320], [1950, 620, 520, 360], [350, 1250, 480, 300], [1100, 350, 520, 260]]) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0.2, 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = rgba(246, 238, 240, mix(0.5, 0.34, dusk));
  ctx.beginPath(); ctx.ellipse(1200, 40, 1500, 240, 0, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.ellipse(2260, 700, 320, 800, 0, 0, 6.29); ctx.fill();
  // Plaza stones.
  ctx.fillStyle = rgba(mix(214, 120, dusk), mix(178, 104, dusk), mix(140, 108, dusk), 1);
  ctx.beginPath(); ctx.arc(PLAZA.x, PLAZA.y, PLAZA.r, 0, 6.29); ctx.fill();
  ctx.strokeStyle = rgba(120, 84, 60, 0.5); ctx.lineWidth = 3;
  for (const r of [52, 96, 138]) { ctx.beginPath(); ctx.arc(PLAZA.x, PLAZA.y, r, 0, 6.29); ctx.stroke(); }
  drawMountainRidge(ctx, dusk);
  drawRiver(ctx, c, dusk, t);
  drawRoads(ctx, c);
}

function drawMountainRidge(ctx, dusk) {
  // Snow-capped peaks guarding the north of the vale, behind the shrine road.
  const peaks = [[-80, 300], [140, 120], [360, 240], [580, 70], [820, 210], [1050, 90],
    [1290, 230], [1500, 60], [1740, 200], [1960, 80], [2190, 220], [2420, 110], [2560, 300]];
  ctx.beginPath();
  ctx.moveTo(-120, 330);
  for (const [x, y] of peaks) ctx.lineTo(x, y);
  ctx.lineTo(2560, 340);
  ctx.closePath();
  ctx.fillStyle = rgba(mix(104, 38, dusk), mix(84, 42, dusk), mix(132, 84, dusk), 1);
  ctx.fill();
  ctx.fillStyle = rgba(255, 246, 238, mix(0.96, 0.62, dusk));
  for (const [x, y] of peaks) {
    if (y > 160) continue;
    ctx.beginPath();
    ctx.moveTo(x - 52, y + 54); ctx.lineTo(x, y); ctx.lineTo(x + 52, y + 54);
    ctx.lineTo(x + 18, y + 42); ctx.lineTo(x, y + 60); ctx.lineTo(x - 20, y + 40);
    ctx.closePath(); ctx.fill();
  }
  // Warm sunset rim on the ridge at dusk.
  ctx.strokeStyle = rgba(255, 170, 100, mix(0.55, 0.12, dusk));
  ctx.lineWidth = 4; ctx.lineJoin = 'round';
  ctx.beginPath();
  peaks.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.stroke();
}

function drawRiver(ctx, c, dusk, t) {
  ctx.fillStyle = c.water;
  ctx.beginPath();
  for (let y = -60; y <= 1340; y += 40) {
    const x = riverCenterX(y) - 62;
    if (y === -60) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  for (let y = 1340; y >= -60; y -= 40) ctx.lineTo(riverCenterX(y) + 62, y);
  ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.ellipse(2050, 1400, 430, 300, 0, 0, 6.29); ctx.fill();
  // Sunset glitter on the water.
  ctx.strokeStyle = rgba(255, 205, 140, mix(0.55, 0.2, dusk));
  ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const y = 60 + i * 52, x = riverCenterX(y) + Math.sin(i * 2.3 + t * 0.7) * 34;
    ctx.beginPath(); ctx.moveTo(x - 16, y); ctx.lineTo(x + 16, y); ctx.stroke();
  }
  for (let i = 0; i < 14; i++) {
    const x = 1780 + (i * 67) % 520, y = 1260 + (i * 43) % 240;
    ctx.beginPath(); ctx.moveTo(x - 14, y); ctx.lineTo(x + 14, y); ctx.stroke();
  }
  // The bridge.
  ctx.fillStyle = rgba(mix(150, 84, dusk), mix(104, 66, dusk), mix(72, 62, dusk), 1);
  ctx.fillRect(1390, 806, 270, 88);
  ctx.strokeStyle = 'rgba(70,44,30,0.65)'; ctx.lineWidth = 3;
  for (let x = 1402; x < 1660; x += 26) { ctx.beginPath(); ctx.moveTo(x, 806); ctx.lineTo(x, 894); ctx.stroke(); }
  ctx.fillStyle = 'rgba(90,58,38,1)';
  ctx.fillRect(1390, 800, 270, 9); ctx.fillRect(1390, 891, 270, 9);
}

function drawRoads(ctx, c) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [w, style] of [[52, 'rgba(96,70,50,0.55)'], [42, c.road]]) {
    ctx.strokeStyle = style; ctx.lineWidth = w;
    for (const [a, b] of EDGES) {
      ctx.beginPath();
      ctx.moveTo(NODES[a][0], NODES[a][1]);
      ctx.lineTo(NODES[b][0], NODES[b][1]);
      ctx.stroke();
    }
  }
  // Wheel ruts down the middle of each road.
  ctx.strokeStyle = 'rgba(120,88,58,0.5)'; ctx.lineWidth = 3; ctx.setLineDash([16, 22]);
  for (const [a, b] of EDGES) {
    ctx.beginPath(); ctx.moveTo(NODES[a][0], NODES[a][1]); ctx.lineTo(NODES[b][0], NODES[b][1]); ctx.stroke();
  }
  ctx.setLineDash([]);
}

export function glow(ctx, x, y, r, color, alpha) {
  // Additive ('lighter') halos: warm light accumulates over the cold dusk.
  const g = ctx.createRadialGradient(x, y, 2, x, y, r);
  g.addColorStop(0, color.replace('A', String(alpha)));
  g.addColorStop(1, color.replace('A', '0'));
  ctx.fillStyle = g;
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.globalCompositeOperation = 'source-over';
}

export function drawLantern(ctx, x, y, s, lit, t, phase = 0) {
  if (lit) glow(ctx, x, y, 58 * s, 'rgba(255,190,90,A)', 0.5 + 0.1 * Math.sin(t * 5 + phase));
  ctx.strokeStyle = 'rgba(60,36,26,0.9)'; ctx.lineWidth = 2 * s;
  ctx.beginPath(); ctx.moveTo(x, y - 16 * s); ctx.lineTo(x, y - 9 * s); ctx.stroke();
  ctx.fillStyle = lit ? '#ffca6a' : '#8a7a72';
  ctx.beginPath(); ctx.ellipse(x, y, 9 * s, 11 * s, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(146,84,40,0.8)'; ctx.lineWidth = 1.4 * s;
  for (const k of [-0.55, 0, 0.55]) {
    ctx.beginPath(); ctx.ellipse(x, y, Math.abs(9 * k) * s + 0.1, 11 * s, 0, 0, 6.29); ctx.stroke();
  }
  ctx.fillStyle = '#7a3b2e';
  ctx.fillRect(x - 6 * s, y - 13 * s, 12 * s, 4 * s);
  ctx.fillRect(x - 6 * s, y + 9 * s, 12 * s, 4 * s);
}

export function drawHouse(ctx, h, dusk, t) {
  const x = h.x - h.w / 2, y = h.y - h.h / 2;
  ctx.fillStyle = 'rgba(40,24,40,0.28)';
  ctx.beginPath(); ctx.ellipse(h.x + 8, h.y + h.h / 2 + 8, h.w * 0.58, 13, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = rgba(mix(238, 128, dusk), mix(214, 108, dusk), mix(188, 122, dusk), 1);
  ctx.fillRect(x, y + 14, h.w, h.h - 14);
  // Roof with a dusting of snow.
  ctx.fillStyle = h.roof;
  ctx.beginPath();
  ctx.moveTo(x - 9, y + 18); ctx.lineTo(h.x, y - 22); ctx.lineTo(x + h.w + 9, y + 18);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,246,238,0.85)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 4, y + 14); ctx.lineTo(h.x, y - 20); ctx.lineTo(x + h.w + 4, y + 14); ctx.stroke();
  // Chimney smoke.
  ctx.fillStyle = 'rgba(120,96,90,1)';
  ctx.fillRect(h.x + h.w * 0.22, y - 26, 12, 22);
  ctx.fillStyle = 'rgba(255,250,246,0.4)';
  for (let i = 0; i < 3; i++) {
    const p = (t * 0.24 + h.lit + i / 3) % 1;
    ctx.beginPath();
    ctx.arc(h.x + h.w * 0.22 + 6 + p * 22, y - 30 - p * 44, 5 + p * 9, 0, 6.29);
    ctx.fill();
  }
  // Windows warm up as dusk falls.
  const warm = 0.25 + dusk * 0.75;
  for (const [wx, wy] of [[x + 12, y + 30], [x + h.w - 26, y + 30]]) {
    if (dusk > 0.15) glow(ctx, wx + 7, wy + 8, 30, 'rgba(255,196,96,A)', 0.4 * warm);
    ctx.fillStyle = rgba(255, mix(214, 188, dusk), 110, warm);
    ctx.fillRect(wx, wy, 14, 17);
    ctx.strokeStyle = 'rgba(90,58,40,0.9)'; ctx.lineWidth = 2;
    ctx.strokeRect(wx, wy, 14, 17);
    ctx.beginPath(); ctx.moveTo(wx + 7, wy); ctx.lineTo(wx + 7, wy + 17); ctx.stroke();
  }
  ctx.fillStyle = '#6b4232';
  ctx.fillRect(h.x - 9, y + h.h - 30, 18, 30);
}

export function drawTree(ctx, tr, dusk) {
  const s = tr.s;
  ctx.fillStyle = 'rgba(36,26,44,0.3)';
  ctx.beginPath(); ctx.ellipse(tr.x + 5, tr.y + 4, 20 * s, 7 * s, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#5a4030';
  ctx.fillRect(tr.x - 3 * s, tr.y - 14 * s, 6 * s, 16 * s);
  if (tr.pine) {
    const greens = [[46, 92, 66], [36, 78, 62], [58, 104, 70]];
    const [r, g, b] = greens[(tr.tone * 3) | 0];
    for (let i = 0; i < 3; i++) {
      const w = (34 - i * 8) * s, yy = tr.y - (16 + i * 20) * s;
      ctx.fillStyle = rgba(mix(r, r * 0.45, dusk), mix(g, g * 0.5, dusk), mix(b, b * 0.9, dusk), 1);
      ctx.beginPath();
      ctx.moveTo(tr.x - w, yy); ctx.lineTo(tr.x, yy - 34 * s); ctx.lineTo(tr.x + w, yy);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,248,242,0.8)';
    ctx.beginPath(); ctx.arc(tr.x, tr.y - 86 * s, 6 * s, 0, 6.29); ctx.fill();
  } else {
    const cols = [[196, 110, 62], [214, 140, 66], [172, 84, 74]];
    const [r, g, b] = cols[(tr.tone * 3) | 0];
    ctx.fillStyle = rgba(mix(r, r * 0.5, dusk), mix(g, g * 0.52, dusk), mix(b, b * 0.85, dusk), 1);
    for (const [ox, oy, rr] of [[0, -44, 27], [-20, -30, 19], [20, -30, 19]]) {
      ctx.beginPath(); ctx.arc(tr.x + ox * s, tr.y + oy * s, rr * s, 0, 6.29); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,248,242,0.55)';
    ctx.beginPath(); ctx.arc(tr.x - 6 * s, tr.y - 62 * s, 13 * s, 0, 6.29); ctx.fill();
  }
}

export function drawLandmark(ctx, lm, lit, dusk, t) {
  const { x, y } = lm;
  if (lit) glow(ctx, x, y - 40, 210, 'rgba(255,186,92,A)', 0.42 + 0.06 * Math.sin(t * 3));
  else glow(ctx, x, y - 40, 150, 'rgba(110,130,190,A)', 0.16); // unlit = cold blue-grey
  ctx.fillStyle = 'rgba(40,24,40,0.3)';
  ctx.beginPath(); ctx.ellipse(x + 10, y + 46, 86, 16, 0, 0, 6.29); ctx.fill();
  if (lm.id === 'clocktower') drawClockTower(ctx, x, y, lit, dusk, t);
  else if (lm.id === 'windmill') drawWindmill(ctx, x, y, lit, dusk, t);
  else if (lm.id === 'dock') drawDock(ctx, x, y, lit, dusk, t);
  else if (lm.id === 'shrine') drawShrine(ctx, x, y, lit, dusk, t);
  else drawStation(ctx, x, y, lit, dusk, t);
  // A ring of festival lanterns on poles around every landmark.
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.283 + 0.4;
    const lx = x + Math.cos(a) * 92, ly = y + 34 + Math.sin(a) * 30;
    ctx.strokeStyle = '#4a3226'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx, ly - 46); ctx.stroke();
    drawLantern(ctx, lx, ly - 56, 1.05, lit, t, i * 1.3);
  }
  // Name banner so every screenshot reads at a glance.
  ctx.font = '700 21px Georgia, serif';
  const label = (lit ? '★ ' : '') + lm.name;
  const w = ctx.measureText(label).width + 26;
  ctx.fillStyle = lit ? 'rgba(122,62,28,0.92)' : 'rgba(44,34,64,0.88)';
  roundRect(ctx, x - w / 2, y - 196, w, 34, 17); ctx.fill();
  ctx.strokeStyle = lit ? '#ffca6a' : 'rgba(255,220,170,0.55)'; ctx.lineWidth = 2;
  roundRect(ctx, x - w / 2, y - 196, w, 34, 17); ctx.stroke();
  ctx.fillStyle = '#fff3da'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x, y - 178);
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawClockTower(ctx, x, y, lit, dusk, t) {
  ctx.fillStyle = rgba(mix(232, 120, dusk), mix(204, 102, dusk), mix(176, 118, dusk), 1);
  ctx.fillRect(x - 34, y - 118, 68, 164);
  ctx.fillStyle = '#8a4a52';
  ctx.beginPath(); ctx.moveTo(x - 46, y - 112); ctx.lineTo(x, y - 168); ctx.lineTo(x + 46, y - 112); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,246,238,0.9)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x - 40, y - 114); ctx.lineTo(x, y - 164); ctx.lineTo(x + 40, y - 114); ctx.stroke();
  // Clock face, hands near festival o'clock.
  if (lit) glow(ctx, x, y - 78, 74, 'rgba(255,214,130,A)', 0.65);
  ctx.fillStyle = lit ? '#ffe9b8' : '#e8ddc8';
  ctx.beginPath(); ctx.arc(x, y - 78, 27, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#6b4232'; ctx.lineWidth = 4; ctx.stroke();
  ctx.strokeStyle = '#4a3226'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y - 78); ctx.lineTo(x + 4, y - 96); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y - 78); ctx.lineTo(x + 17, y - 70); ctx.stroke();
  ctx.fillStyle = '#6b4232'; ctx.fillRect(x - 12, y + 8, 24, 38);
  drawLantern(ctx, x, y - 150, 1.5, lit, t);
}

function drawWindmill(ctx, x, y, lit, dusk, t) {
  ctx.fillStyle = rgba(mix(226, 116, dusk), mix(196, 100, dusk), mix(168, 114, dusk), 1);
  ctx.beginPath();
  ctx.moveTo(x - 44, y + 46); ctx.lineTo(x - 26, y - 92); ctx.lineTo(x + 26, y - 92); ctx.lineTo(x + 44, y + 46);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7a5a3a';
  ctx.beginPath(); ctx.moveTo(x - 34, y - 88); ctx.lineTo(x, y - 128); ctx.lineTo(x + 34, y - 88); ctx.closePath(); ctx.fill();
  // Turning sails with lantern tips.
  const a0 = t * 0.35;
  ctx.strokeStyle = '#f2e4c8'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const a = a0 + i * Math.PI / 2;
    const ex = x + Math.cos(a) * 86, ey = y - 104 + Math.sin(a) * 86;
    ctx.beginPath(); ctx.moveTo(x, y - 104); ctx.lineTo(ex, ey); ctx.stroke();
    drawLantern(ctx, ex, ey, 0.95, lit, t, i * 1.6);
  }
  ctx.fillStyle = '#6b4232'; ctx.beginPath(); ctx.arc(x, y - 104, 10, 0, 6.29); ctx.fill();
  ctx.fillStyle = lit ? '#ffd98a' : '#cbb894';
  ctx.fillRect(x - 11, y - 34, 22, 26);
  ctx.fillStyle = '#6b4232'; ctx.fillRect(x - 12, y + 12, 24, 34);
}

function drawDock(ctx, x, y, lit, dusk, t) {
  // Jetty planks reaching into the lake, a little boat, posts with lanterns.
  ctx.fillStyle = '#8a6242';
  ctx.fillRect(x - 26, y - 30, 190, 34);
  ctx.strokeStyle = 'rgba(70,44,30,0.7)'; ctx.lineWidth = 3;
  for (let px = x - 14; px < x + 160; px += 24) { ctx.beginPath(); ctx.moveTo(px, y - 30); ctx.lineTo(px, y + 4); ctx.stroke(); }
  for (const px of [x - 10, x + 70, x + 150]) {
    ctx.fillStyle = '#5a4030'; ctx.fillRect(px, y - 78, 7, 52);
    drawLantern(ctx, px + 3, y - 90, 1.15, lit, t, px);
  }
  // Boat bobbing beside the jetty.
  const bob = Math.sin(t * 1.6) * 4;
  ctx.fillStyle = '#a04a3e';
  ctx.beginPath();
  ctx.moveTo(x + 44, y + 34 + bob); ctx.lineTo(x + 150, y + 34 + bob);
  ctx.lineTo(x + 128, y + 62 + bob); ctx.lineTo(x + 64, y + 62 + bob);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2e4c8'; ctx.fillRect(x + 88, y - 26 + bob, 6, 60);
  ctx.beginPath();
  ctx.moveTo(x + 94, y - 24 + bob); ctx.lineTo(x + 94, y + 26 + bob); ctx.lineTo(x + 132, y + 26 + bob);
  ctx.closePath(); ctx.fillStyle = 'rgba(250,240,220,0.92)'; ctx.fill();
  drawLantern(ctx, x + 58, y + 16 + bob, 1.0, lit, t, 2);
  // Boathouse.
  ctx.fillStyle = rgba(mix(214, 110, dusk), mix(182, 96, dusk), mix(150, 108, dusk), 1);
  ctx.fillRect(x - 116, y - 66, 92, 78);
  ctx.fillStyle = '#4a6b8a';
  ctx.beginPath(); ctx.moveTo(x - 126, y - 62); ctx.lineTo(x - 70, y - 104); ctx.lineTo(x - 14, y - 62); ctx.closePath(); ctx.fill();
  ctx.fillStyle = lit ? '#ffd98a' : '#cbb894'; ctx.fillRect(x - 88, y - 40, 34, 40);
}

function drawShrine(ctx, x, y, lit, dusk, t) {
  // Stone steps up the snowy shoulder.
  ctx.fillStyle = 'rgba(210,200,205,0.9)';
  for (let i = 0; i < 4; i++) ctx.fillRect(x - 58 + i * 8, y + 34 - i * 12, 116 - i * 16, 12);
  // Vermilion gate.
  ctx.fillStyle = '#b53a34';
  ctx.fillRect(x - 62, y - 96, 13, 128); ctx.fillRect(x + 49, y - 96, 13, 128);
  ctx.fillRect(x - 82, y - 116, 164, 15); ctx.fillRect(x - 66, y - 82, 132, 11);
  ctx.fillStyle = 'rgba(255,248,242,0.9)';
  ctx.fillRect(x - 82, y - 120, 164, 6);
  drawLantern(ctx, x - 56, y - 62, 1.25, lit, t, 0);
  drawLantern(ctx, x + 56, y - 62, 1.25, lit, t, 2.1);
  drawLantern(ctx, x, y - 92, 1.45, lit, t, 4.2);
  // Little shrine house behind the gate.
  ctx.fillStyle = rgba(mix(238, 128, dusk), mix(214, 108, dusk), mix(188, 122, dusk), 1);
  ctx.fillRect(x - 40, y - 44, 80, 62);
  ctx.fillStyle = '#5a4a6b';
  ctx.beginPath(); ctx.moveTo(x - 52, y - 40); ctx.lineTo(x, y - 76); ctx.lineTo(x + 52, y - 40); ctx.closePath(); ctx.fill();
  ctx.fillStyle = lit ? '#ffe2a0' : '#cbb894'; ctx.fillRect(x - 14, y - 26, 28, 44);
}

function drawStation(ctx, x, y, lit, dusk, t) {
  // Platform, rails and a sleepy little train.
  ctx.fillStyle = 'rgba(90,80,92,0.95)'; ctx.fillRect(x - 190, y + 30, 400, 16);
  ctx.strokeStyle = '#c8ccd4'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x - 210, y + 58); ctx.lineTo(x + 230, y + 58); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 210, y + 74); ctx.lineTo(x + 230, y + 74); ctx.stroke();
  ctx.strokeStyle = '#5a4636'; ctx.lineWidth = 5;
  for (let px = x - 200; px < x + 225; px += 34) { ctx.beginPath(); ctx.moveTo(px, y + 52); ctx.lineTo(px, y + 80); ctx.stroke(); }
  ctx.fillStyle = '#3e5a6b'; roundRect(ctx, x - 150, y - 26, 190, 62, 12); ctx.fill();
  ctx.fillStyle = '#2e4454'; roundRect(ctx, x + 48, y - 18, 120, 54, 10); ctx.fill();
  ctx.fillStyle = lit ? '#ffe2a0' : '#b8c4cc';
  for (let i = 0; i < 5; i++) ctx.fillRect(x - 132 + i * 36, y - 12, 24, 24);
  for (let i = 0; i < 3; i++) ctx.fillRect(x + 66 + i * 34, y - 6, 22, 22);
  ctx.fillStyle = '#22262e';
  for (const wx of [x - 116, x - 44, x + 28, x + 84, x + 140]) { ctx.beginPath(); ctx.arc(wx, y + 42, 13, 0, 6.29); ctx.fill(); }
  drawLantern(ctx, x - 162, y - 2, 1.3, lit, t, 1);
  // Station house with a sign.
  ctx.fillStyle = rgba(mix(232, 120, dusk), mix(204, 102, dusk), mix(176, 118, dusk), 1);
  ctx.fillRect(x - 70, y - 118, 150, 84);
  ctx.fillStyle = '#6b4a5e';
  ctx.beginPath(); ctx.moveTo(x - 84, y - 112); ctx.lineTo(x + 5, y - 152); ctx.lineTo(x + 94, y - 112); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff3da'; ctx.font = '700 19px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('LANTERN VALE', x + 5, y - 84);
  ctx.fillStyle = lit ? '#ffd98a' : '#cbb894';
  ctx.fillRect(x - 48, y - 68, 30, 34); ctx.fillRect(x + 28, y - 68, 30, 34);
}

export function drawPerson(ctx, p, t, opts = {}) {
  const bob = p.moving ? Math.abs(Math.sin(t * 9 + (p.phase || 0))) * 3 : Math.sin(t * 2 + (p.phase || 0)) * 0.8;
  ctx.fillStyle = 'rgba(36,24,40,0.32)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 16, 15, 5, 0, 0, 6.29); ctx.fill();
  // Coat, scarf, head, bobble hat.
  ctx.fillStyle = p.coat;
  roundRect(ctx, p.x - 11, p.y - 16 - bob, 22, 30, 9); ctx.fill();
  ctx.fillStyle = p.scarf;
  ctx.fillRect(p.x - 11, p.y - 20 - bob, 22, 7);
  const sway = p.moving ? Math.sin(t * 9 + (p.phase || 0)) * 4 : 0;
  ctx.fillRect(p.x + 6, p.y - 14 - bob, 6, 14 + sway * 0.4);
  ctx.fillStyle = '#f2c9a4';
  ctx.beginPath(); ctx.arc(p.x, p.y - 27 - bob, 10, 0, 6.29); ctx.fill();
  ctx.fillStyle = p.hat;
  ctx.beginPath(); ctx.arc(p.x, p.y - 31 - bob, 10.5, Math.PI, 0); ctx.fill();
  ctx.fillRect(p.x - 11, p.y - 32 - bob, 22, 5);
  ctx.fillStyle = '#fff6ea';
  ctx.beginPath(); ctx.arc(p.x, p.y - 43 - bob, 4.5, 0, 6.29); ctx.fill();
  // Boots stepping.
  ctx.fillStyle = '#4a3226';
  const step = p.moving ? Math.sin(t * 9 + (p.phase || 0)) * 6 : 0;
  ctx.fillRect(p.x - 9 + step * 0.5, p.y + 12, 8, 6);
  ctx.fillRect(p.x + 2 - step * 0.5, p.y + 12, 8, 6);
  if (opts.lantern) drawLantern(ctx, p.x + 18, p.y - 6 - bob, 1.0, true, t, p.phase || 0);
  if (opts.name) {
    ctx.font = '700 15px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(44,30,54,0.75)';
    const w = ctx.measureText(opts.name).width + 16;
    roundRect(ctx, p.x - w / 2, p.y - 72 - bob, w, 22, 11); ctx.fill();
    ctx.fillStyle = '#ffe9c4';
    ctx.fillText(opts.name, p.x, p.y - 57 - bob);
  }
}

export function drawCart(ctx, cart, t, driving) {
  const { x, y, angle } = cart;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(36,24,40,0.35)';
  ctx.beginPath(); ctx.ellipse(4, 20, 52, 13, 0, 0, 6.29); ctx.fill();
  ctx.rotate(angle);
  // Cargo bed piled with glowing lanterns.
  ctx.fillStyle = '#8a5a34'; roundRect(ctx, -46, -24, 58, 48, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(70,44,26,0.8)'; ctx.lineWidth = 3;
  for (const px of [-36, -20, -4]) { ctx.beginPath(); ctx.moveTo(px, -24); ctx.lineTo(px, 24); ctx.stroke(); }
  ctx.restore();
  drawLantern(ctx, x - 26, y - 22, 1.05, true, t, 0.5);
  drawLantern(ctx, x - 6, y - 30, 1.15, true, t, 2.4);
  drawLantern(ctx, x - 16, y - 6, 0.95, true, t, 4.1);
  ctx.save();
  ctx.translate(x, y); ctx.rotate(angle);
  // Cab, windshield, headlamp beam.
  ctx.fillStyle = '#c4503e'; roundRect(ctx, 8, -22, 44, 44, 12); ctx.fill();
  ctx.fillStyle = '#bfe0ea'; roundRect(ctx, 30, -16, 16, 32, 6); ctx.fill();
  ctx.fillStyle = '#a03c2e'; roundRect(ctx, 4, -26, 40, 10, 5); ctx.fill();
  if (driving) {
    const beam = ctx.createLinearGradient(52, 0, 190, 0);
    beam.addColorStop(0, 'rgba(255,226,150,0.5)');
    beam.addColorStop(1, 'rgba(255,226,150,0)');
    ctx.fillStyle = beam;
    ctx.beginPath(); ctx.moveTo(52, -8); ctx.lineTo(196, -44); ctx.lineTo(196, 44); ctx.lineTo(52, 8); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(52, -12, 6, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(52, 12, 6, 0, 6.29); ctx.fill();
  // Three wheels.
  ctx.fillStyle = '#26222c';
  for (const [wx, wy] of [[38, -24], [-34, -26], [-34, 26]]) {
    ctx.beginPath(); ctx.arc(wx, wy, 12, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#c8b898'; ctx.beginPath(); ctx.arc(wx, wy, 5, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#26222c';
  }
  ctx.restore();
}

export function drawCat(ctx, cat, t) {
  const bob = cat.moving ? Math.abs(Math.sin(t * 12)) * 2 : 0;
  ctx.fillStyle = 'rgba(36,24,40,0.3)';
  ctx.beginPath(); ctx.ellipse(cat.x, cat.y + 8, 14, 4, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#e8913e';
  ctx.beginPath(); ctx.ellipse(cat.x, cat.y - bob, 15, 9, 0, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(cat.x + 14 * cat.face, cat.y - 6 - bob, 8, 0, 6.29); ctx.fill();
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cat.x + 14 * cat.face + s * 5, cat.y - 12 - bob);
    ctx.lineTo(cat.x + 14 * cat.face + s * 7, cat.y - 20 - bob);
    ctx.lineTo(cat.x + 14 * cat.face + s * 1, cat.y - 13 - bob);
    ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = '#e8913e'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cat.x - 14 * cat.face, cat.y - 2 - bob);
  ctx.quadraticCurveTo(cat.x - 24 * cat.face, cat.y - 16 - bob + Math.sin(t * 3) * 3, cat.x - 20 * cat.face, cat.y - 24 - bob);
  ctx.stroke();
  ctx.fillStyle = '#fff3da';
  ctx.beginPath(); ctx.ellipse(cat.x + 4, cat.y + 3 - bob, 8, 5, 0, 0, 6.29); ctx.fill();
}

export function drawDeer(ctx, deer, t) {
  const bob = deer.moving ? Math.abs(Math.sin(t * 7 + deer.phase)) * 3 : 0;
  ctx.fillStyle = 'rgba(36,24,40,0.3)';
  ctx.beginPath(); ctx.ellipse(deer.x, deer.y + 18, 24, 6, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#7a5638'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  const step = deer.moving ? Math.sin(t * 7 + deer.phase) * 7 : 0;
  for (const [lx, ph] of [[-14, 0], [-8, 3.14], [12, 3.14], [17, 0]]) {
    ctx.beginPath();
    ctx.moveTo(deer.x + lx, deer.y + 2 - bob);
    ctx.lineTo(deer.x + lx + Math.sin(t * 7 + deer.phase + ph) * (deer.moving ? 6 : 0), deer.y + 20);
    ctx.stroke();
  }
  ctx.fillStyle = '#9a6b42';
  ctx.beginPath(); ctx.ellipse(deer.x, deer.y - 6 - bob, 26, 14, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(255,240,220,0.75)';
  for (const [sx, sy] of [[-12, -10], [2, -4], [12, -12], [-4, -14]]) {
    ctx.beginPath(); ctx.arc(deer.x + sx, deer.y + sy - bob, 3, 0, 6.29); ctx.fill();
  }
  ctx.strokeStyle = '#9a6b42'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(deer.x + 20, deer.y - 12 - bob); ctx.lineTo(deer.x + 32, deer.y - 30 - bob); ctx.stroke();
  ctx.fillStyle = '#a5764a';
  ctx.beginPath(); ctx.ellipse(deer.x + 36, deer.y - 32 - bob, 11, 7, 0.4, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#e8dcc4'; ctx.lineWidth = 3;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(deer.x + 32, deer.y - 38 - bob);
    ctx.lineTo(deer.x + 28 + s * 6, deer.y - 56 - bob);
    ctx.moveTo(deer.x + 30 + s * 3, deer.y - 48 - bob);
    ctx.lineTo(deer.x + 22 + s * 8, deer.y - 54 - bob);
    ctx.stroke();
  }
  void step;
}

export function drawRoute(ctx, route, t) {
  if (!route || route.length < 2) return;
  ctx.strokeStyle = 'rgba(255,150,60,0.32)';
  ctx.lineWidth = 13; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(route[0][0], route[0][1]);
  for (const [x, y] of route.slice(1)) ctx.lineTo(x, y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,220,130,0.98)';
  ctx.lineWidth = 6;
  ctx.setLineDash([7, 17]);
  ctx.lineDashOffset = -t * 46;
  ctx.beginPath();
  ctx.moveTo(route[0][0], route[0][1]);
  for (const [x, y] of route.slice(1)) ctx.lineTo(x, y);
  ctx.stroke();
  ctx.setLineDash([]);
  const [gx, gy] = route[route.length - 1];
  const pulse = 1 + Math.sin(t * 4) * 0.14;
  ctx.strokeStyle = 'rgba(255,190,90,0.95)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(gx, gy, 44 * pulse, 0, 6.29); ctx.stroke();
  ctx.beginPath(); ctx.arc(gx, gy, 30 * pulse, 0, 6.29); ctx.stroke();
}

export function drawStarDust(ctx, star, t) {
  const tw = 0.65 + 0.35 * Math.sin(t * 4 + star.phase);
  glow(ctx, star.x, star.y, 30, 'rgba(170,220,255,A)', 0.5 * tw);
  ctx.fillStyle = '#dff2ff';
  ctx.save();
  ctx.translate(star.x, star.y + Math.sin(t * 2.4 + star.phase) * 4);
  ctx.rotate(t * 1.4 + star.phase);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 ? 4 : 11, a = (i / 8) * 6.283;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

export function drawSnow(ctx, flakes, view, t) {
  ctx.fillStyle = 'rgba(255,250,246,0.85)';
  for (const f of flakes) {
    const x = (f.x + Math.sin(t * 0.8 + f.phase) * 26 + t * f.drift) % (view.w + 40);
    const y = (f.y + t * f.fall) % (view.h + 20);
    ctx.globalAlpha = f.alpha;
    ctx.beginPath(); ctx.arc(x - 20, y - 10, f.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawFireworks(ctx, bursts, t) {
  for (const b of bursts) {
    const age = t - b.born;
    if (age < 0 || age > 1.7) continue;
    const p = age / 1.7;
    for (let i = 0; i < 34; i++) {
      const a = (i / 34) * 6.283 + b.seed;
      const dist = p * 150 * (0.75 + ((i * 37) % 10) / 28);
      const x = b.x + Math.cos(a) * dist;
      const y = b.y + Math.sin(a) * dist + p * p * 66;
      ctx.fillStyle = b.color;
      ctx.globalAlpha = (1 - p) * 0.95;
      ctx.beginPath(); ctx.arc(x, y, 3.4 - p * 1.6, 0, 6.29); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

export { LANDMARKS };
