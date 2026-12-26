// Drawing Lantern Vale: dusk gradient, snow peaks, river and lake, roads, glowing
// windows, the five landmarks, villagers, a cat, deer, lantern glow and falling snow.
// All procedural canvas work — no images, no fonts, no network.

import { WORLD, LANDMARKS, PLAZA, NODES, EDGES, riverCenterX } from './world.js';

function mix(a, b, t) { return a + (b - a) * t; }
function rgba(r, g, b, a) { return `rgba(${r | 0},${g | 0},${b | 0},${a})`; }

// dusk 0 = amber evening, 1 = festival night. Cold blue-violet ground and water
// against warm roads and lantern light: the cold/warm split carries every frame.
export function skyColors(dusk) {
  return {
    ground: rgba(mix(95, 51, dusk), mix(115, 71, dusk), mix(85, 63, dusk), 1), // #5F7355 -> #33473F
    meadow: rgba(mix(116, 62, dusk), mix(134, 86, dusk), mix(96, 76, dusk), 1),
    road: rgba(mix(216, 128, dusk), mix(170, 108, dusk), mix(118, 104, dusk), 1),
    water: rgba(mix(46, 39, dusk), mix(95, 75, dusk), mix(122, 102, dusk), 1), // river #2E5F7A -> lake #274B66
  };
}

export function drawBackdrop(ctx, cam, view, dusk, t) {
  // Layered dusk sky: deep blue -> violet -> rose -> orange -> gold at the rim.
  const g = ctx.createLinearGradient(0, 0, 0, view.h);
  const stop = (at, day, night) => g.addColorStop(at,
    rgba(mix(day[0], night[0], dusk), mix(day[1], night[1], dusk), mix(day[2], night[2], dusk), 1));
  stop(0, [27, 35, 64], [13, 17, 40]);       // #1B2340 deep indigo zenith
  stop(0.3, [59, 63, 107], [35, 41, 70]);    // #3B3F6B -> #232946
  stop(0.55, [122, 92, 158], [70, 52, 110]); // #7A5C9E dusk violet
  stop(0.78, [232, 140, 160], [140, 84, 110]);// #E88CA0 rose
  stop(1, [242, 166, 90], [168, 102, 84]);   // #F2A65A horizon
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, view.w, view.h);
  // Milky-way band once night is deep enough (festival sky).
  if (dusk > 0.55) {
    const a = (dusk - 0.55) * 1.5;
    ctx.save();
    ctx.translate(view.w * 0.62, view.h * 0.16);
    ctx.rotate(-0.42);
    const mg = ctx.createLinearGradient(0, -90, 0, 90);
    mg.addColorStop(0, 'rgba(200,214,255,0)');
    mg.addColorStop(0.5, `rgba(214,226,255,${0.34 * a})`);
    mg.addColorStop(1, 'rgba(200,214,255,0)');
    ctx.fillStyle = mg;
    ctx.fillRect(-view.w * 0.7, -90, view.w * 1.4, 180);
    ctx.fillStyle = rgba(255, 250, 235, 0.9 * a);
    for (let i = 0; i < 130; i++) {
      const x = ((i * 211.7) % (view.w * 1.2)) - view.w * 0.6;
      const y = Math.sin(i * 12.9898) * 62 + Math.cos(i * 4.7) * 18;
      ctx.globalAlpha = 0.25 + 0.75 * ((i * 37) % 10) / 10;
      ctx.fillRect(x, y, i % 9 === 0 ? 2.6 : 1.6, i % 9 === 0 ? 2.6 : 1.6);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }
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
  if (dusk > 0.2) {
    ctx.fillStyle = rgba(255, 246, 220, Math.min(1, (dusk - 0.2) * 1.3));
    for (let i = 0; i < 170; i++) {
      const x = ((i * 173.3) % view.w), y = ((i * 97.7) % (view.h * 0.62));
      const tw = 0.5 + 0.5 * Math.sin(t * 2 + i * 1.7);
      ctx.globalAlpha = 0.3 + 0.7 * tw;
      const s = i % 11 === 0 ? 3 : 2;
      ctx.fillRect(x, y, s, s);
    }
    ctx.globalAlpha = 1;
  }
  drawPeaks(ctx, cam, view, dusk, 0.12, 132, 0.42); // far ridge, misted
  drawMistBand(ctx, view, view.h * 0.3, 46, 0.16 + dusk * 0.1);
  drawPeaks(ctx, cam, view, dusk, 0.3, 196, 0.78);  // near ridge
  drawMistBand(ctx, view, view.h * 0.42, 60, 0.12 + dusk * 0.08);
}

// A soft horizontal fog layer between mountain ridges / over the vale floor.
export function drawMistBand(ctx, view, y, h, alpha) {
  const g = ctx.createLinearGradient(0, y - h, 0, y + h);
  g.addColorStop(0, 'rgba(184,199,230,0)');
  g.addColorStop(0.5, `rgba(184,199,230,${alpha})`);
  g.addColorStop(1, 'rgba(184,199,230,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, y - h, view.w, h * 2);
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
  // Warm light pool on the plaza stones; cold mist drifts over the river bend.
  glow(ctx, PLAZA.x, PLAZA.y, 240, 'rgba(255,186,96,A)', 0.16 + dusk * 0.22);
  ctx.fillStyle = `rgba(184,199,230,${0.08 + dusk * 0.1})`; // far-mountain mist
  for (const [x, y, rx, ry] of [[1520, 520, 300, 64], [1500, 1080, 340, 76], [2050, 1240, 420, 70], [420, 300, 380, 60]]) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 6.29); ctx.fill();
  }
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
  // Lantern reflections: broken warm columns shimmering down the lake and river,
  // stronger as night falls (the dock, the bridge lamps, the far shore houses).
  ctx.lineCap = 'round';
  const reflect = (x, y, len, hue, strength) => {
    for (let i = 0; i < 9; i++) {
      const yy = y + i * (len / 9) + Math.sin(t * 2.2 + i * 1.9 + x) * 3;
      const w = 26 - i * 1.8 + Math.sin(t * 3 + i * 2.6) * 6;
      ctx.strokeStyle = hue.replace('A', String(strength * (1 - i / 11)));
      ctx.lineWidth = 4.5 - i * 0.3;
      ctx.beginPath(); ctx.moveTo(x - w / 2, yy); ctx.lineTo(x + w / 2, yy); ctx.stroke();
    }
  };
  const rs = 0.25 + dusk * 0.75;
  reflect(1840, 1265, 150, 'rgba(247,185,85,A)', 0.8 * rs);  // dock lanterns
  reflect(1965, 1290, 130, 'rgba(255,170,110,A)', 0.55 * rs); // boat lantern
  reflect(1525, 905, 120, 'rgba(255,205,120,A)', 0.5 * rs);   // bridge lamps
  reflect(2210, 1330, 110, 'rgba(255,154,176,A)', 0.4 * rs);  // rose shore light
  reflect(2050, 1215, 170, 'rgba(255,226,160,A)', 0.35 * rs); // moon/sun path on lake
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
  if (lit) glow(ctx, x, y, 58 * s, 'rgba(255,178,71,A)', 0.42 + 0.08 * Math.sin(t * 5 + phase));
  ctx.strokeStyle = 'rgba(60,36,26,0.9)'; ctx.lineWidth = 2 * s;
  ctx.beginPath(); ctx.moveTo(x, y - 16 * s); ctx.lineTo(x, y - 9 * s); ctx.stroke();
  ctx.fillStyle = lit ? '#FFC24D' : '#8a7a72';
  ctx.beginPath(); ctx.ellipse(x, y, 9 * s, 11 * s, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(146,84,40,0.8)'; ctx.lineWidth = 1.4 * s;
  for (const k of [-0.55, 0, 0.55]) {
    ctx.beginPath(); ctx.ellipse(x, y, Math.abs(9 * k) * s + 0.1, 11 * s, 0, 0, 6.29); ctx.stroke();
  }
  if (lit) { ctx.fillStyle = '#FFF6C9'; ctx.beginPath(); ctx.ellipse(x, y, 3.6 * s, 5 * s, 0, 0, 6.29); ctx.fill(); }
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
  // Festival lantern string sagging across the facade + a door lantern.
  if (dusk > 0.22) {
    ctx.strokeStyle = 'rgba(70,44,40,0.75)'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x + 4, y + 20);
    ctx.quadraticCurveTo(h.x, y + 36, x + h.w - 4, y + 20);
    ctx.stroke();
    const cols = ['#ffca6a', '#ff9a7a', '#ffd98a', '#ff9ab0', '#ffca6a'];
    for (let i = 0; i < 5; i++) {
      const u = 0.12 + i * 0.19;
      const lx = x + 4 + (h.w - 8) * u;
      const ly = y + 20 + Math.sin(u * Math.PI) * 13;
      ctx.fillStyle = cols[i];
      ctx.beginPath(); ctx.ellipse(lx, ly + 5, 4.6, 5.8, 0, 0, 6.29); ctx.fill();
    }
    drawLantern(ctx, h.x + 17, y + h.h - 24, 0.72, true, t, h.lit * 6);
  }
}

export function drawTree(ctx, tr, dusk) {
  const s = tr.s;
  ctx.fillStyle = 'rgba(36,26,44,0.3)';
  ctx.beginPath(); ctx.ellipse(tr.x + 5, tr.y + 4, 20 * s, 7 * s, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#5a4030';
  ctx.fillRect(tr.x - 3 * s, tr.y - 14 * s, 6 * s, 16 * s);
  if (tr.pine) {
    const greens = [[35, 72, 63], [28, 62, 58], [44, 86, 68]]; // pine #23483F family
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
  // Lit landmarks throw a warm pillar into the sky and pool light on the ground;
  // unlit ones sit in cold blue-grey, readable as "not yet" from across the vale.
  if (lit) {
    glow(ctx, x, y - 50, 260, 'rgba(255,186,92,A)', 0.46 + 0.06 * Math.sin(t * 3));
    const beam = ctx.createLinearGradient(0, y - 430, 0, y);
    beam.addColorStop(0, 'rgba(255,214,130,0)');
    beam.addColorStop(1, `rgba(255,205,110,${0.3 + 0.07 * Math.sin(t * 2.6)})`);
    ctx.fillStyle = beam;
    ctx.globalCompositeOperation = 'lighter';
    ctx.beginPath();
    ctx.moveTo(x - 20, y + 30); ctx.lineTo(x - 52, y - 430);
    ctx.lineTo(x + 52, y - 430); ctx.lineTo(x + 20, y + 30);
    ctx.closePath(); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    glow(ctx, x, y + 44, 150, 'rgba(255,190,96,A)', 0.4);
  } else {
    glow(ctx, x, y - 40, 170, 'rgba(110,130,200,A)', 0.18);
  }
  ctx.fillStyle = 'rgba(40,24,40,0.3)';
  ctx.beginPath(); ctx.ellipse(x + 12, y + 52, 104, 18, 0, 0, 6.29); ctx.fill();
  // Iconic scale: every landmark drawn ~24% larger around its base.
  ctx.save();
  ctx.translate(x, y + 46);
  ctx.scale(1.24, 1.24);
  ctx.translate(-x, -(y + 46));
  if (lm.id === 'clocktower') drawClockTower(ctx, x, y, lit, dusk, t);
  else if (lm.id === 'windmill') drawWindmill(ctx, x, y, lit, dusk, t);
  else if (lm.id === 'dock') drawDock(ctx, x, y, lit, dusk, t);
  else if (lm.id === 'shrine') drawShrine(ctx, x, y, lit, dusk, t);
  else drawStation(ctx, x, y, lit, dusk, t);
  ctx.restore();
  // A ring of festival lanterns on poles around every landmark.
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.283 + 0.4;
    const lx = x + Math.cos(a) * 112, ly = y + 42 + Math.sin(a) * 34;
    ctx.strokeStyle = '#4a3226'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx, ly - 54); ctx.stroke();
    drawLantern(ctx, lx, ly - 66, 1.2, lit, t, i * 1.3);
  }
  // Name banner so every screenshot reads at a glance, even shrunk to a quarter.
  ctx.font = '700 24px Georgia, serif';
  const label = (lit ? '★ ' : '') + lm.name;
  const w = ctx.measureText(label).width + 30;
  ctx.fillStyle = lit ? 'rgba(138,75,31,0.94)' : 'rgba(35,41,70,0.92)'; // #8A4B1F / #232946
  roundRect(ctx, x - w / 2, y - 238, w, 40, 20); ctx.fill();
  ctx.strokeStyle = lit ? '#FFB84D' : 'rgba(184,199,230,0.65)'; ctx.lineWidth = 2.4;
  roundRect(ctx, x - w / 2, y - 238, w, 40, 20); ctx.stroke();
  ctx.fillStyle = '#fff3da'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x, y - 217);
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
  // The courier is drawn ~30% larger than villagers, with a warm ring underfoot,
  // so the protagonist stays readable when a screenshot shrinks to a quarter.
  if (opts.hero) {
    const pulse = 1 + Math.sin(t * 3.4) * 0.08;
    ctx.strokeStyle = 'rgba(255,205,110,0.9)'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 20, 30 * pulse, 11 * pulse, 0, 0, 6.29); ctx.stroke();
    glow(ctx, p.x, p.y - 14, 86, 'rgba(255,196,100,A)', 0.42);
    ctx.save();
    ctx.translate(p.x, p.y + 18);
    ctx.scale(1.3, 1.3);
    ctx.translate(-p.x, -(p.y + 18));
  }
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
  if (opts.lantern) drawLantern(ctx, p.x + 18, p.y - 6 - bob, 1.15, true, t, p.phase || 0);
  if (opts.hero) ctx.restore();
  if (opts.name) {
    ctx.font = '700 17px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(44,30,54,0.82)';
    const w = ctx.measureText(opts.name).width + 18;
    const ny = p.y - (opts.hero ? 96 : 72) - bob;
    roundRect(ctx, p.x - w / 2, ny, w, 25, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(255,205,120,0.75)'; ctx.lineWidth = 1.6;
    roundRect(ctx, p.x - w / 2, ny, w, 25, 12); ctx.stroke();
    ctx.fillStyle = '#ffe9c4';
    ctx.fillText(opts.name, p.x, ny + 17);
  }
}

export function drawCart(ctx, cart, t, driving) {
  // The three-wheeled lantern cart, drawn whole in its own rotated frame so the
  // cargo lanterns, cab and wheels always sit together at any heading.
  const { x, y, angle } = cart;
  ctx.fillStyle = 'rgba(36,24,40,0.38)';
  ctx.beginPath(); ctx.ellipse(x + 5, y + 26, 64, 15, 0, 0, 6.29); ctx.fill();
  glow(ctx, x, y - 16, 104, 'rgba(255,190,92,A)', driving ? 0.5 : 0.4);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(1.16, 1.16);
  if (driving) {
    // Warm headlamp cone spilling down the road ahead.
    const beam = ctx.createLinearGradient(58, 0, 250, 0);
    beam.addColorStop(0, 'rgba(255,228,156,0.62)');
    beam.addColorStop(1, 'rgba(255,228,156,0)');
    ctx.fillStyle = beam;
    ctx.globalCompositeOperation = 'lighter';
    ctx.beginPath();
    ctx.moveTo(58, -10); ctx.lineTo(252, -58); ctx.lineTo(252, 58); ctx.lineTo(58, 10);
    ctx.closePath(); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }
  // Cargo bed piled with glowing lanterns.
  ctx.fillStyle = '#8a5a34'; roundRect(ctx, -54, -27, 66, 54, 9); ctx.fill();
  ctx.strokeStyle = 'rgba(70,44,26,0.85)'; ctx.lineWidth = 3;
  for (const px of [-42, -24, -6]) { ctx.beginPath(); ctx.moveTo(px, -27); ctx.lineTo(px, 27); ctx.stroke(); }
  ctx.strokeStyle = '#6b4232'; ctx.lineWidth = 4;
  roundRect(ctx, -54, -27, 66, 54, 9); ctx.stroke();
  // Cab, windshield, roof.
  ctx.fillStyle = '#c4503e'; roundRect(ctx, 10, -25, 50, 50, 13); ctx.fill();
  ctx.fillStyle = '#bfe0ea'; roundRect(ctx, 36, -18, 18, 36, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,246,230,0.55)'; roundRect(ctx, 40, -15, 6, 30, 3); ctx.fill();
  ctx.fillStyle = '#a03c2e'; roundRect(ctx, 6, -29, 44, 11, 5); ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(60, -14, 6.5, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(60, 14, 6.5, 0, 6.29); ctx.fill();
  // Three wheels tucked under the body, hubs catching the lantern light.
  for (const [wx, wy] of [[42, -27], [-40, -29], [-40, 29]]) {
    ctx.fillStyle = '#26222c';
    ctx.beginPath(); ctx.arc(wx, wy, 12.5, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#e8d9b8';
    ctx.beginPath(); ctx.arc(wx, wy, 5, 0, 6.29); ctx.fill();
  }
  ctx.restore();
  // Cargo lanterns ride on top, upright whatever the heading.
  const ca = Math.cos(angle), sa = Math.sin(angle);
  const at = (lx, ly) => [x + (lx * ca - ly * sa) * 1.16, y + (lx * sa + ly * ca) * 1.16];
  let [ax, ay] = at(-36, -8); drawLantern(ctx, ax, ay - 14, 1.1, true, t, 0.5);
  [ax, ay] = at(-14, 6); drawLantern(ctx, ax, ay - 18, 1.22, true, t, 2.4);
  [ax, ay] = at(-26, 14); drawLantern(ctx, ax, ay - 8, 0.98, true, t, 4.1);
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
  ctx.strokeStyle = 'rgba(255,209,102,0.98)'; // route #FFD166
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
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const f of flakes) {
    const x = (f.x + Math.sin(t * 0.8 + f.phase) * 26 + t * f.drift) % (view.w + 40);
    const y = (f.y + t * f.fall) % (view.h + 20);
    ctx.globalAlpha = f.alpha;
    ctx.beginPath(); ctx.arc(x - 20, y - 10, f.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawFireworks(ctx, bursts, t) {
  // Festival fireworks in the four house colours: warm gold, orange, blue, violet.
  for (const b of bursts) {
    const age = t - b.born;
    if (age < 0 || age > 1.9) continue;
    const p = age / 1.9;
    glow(ctx, b.x, b.y, 130 * (0.4 + p), 'rgba(255,214,150,A)', 0.32 * (1 - p));
    for (let i = 0; i < 42; i++) {
      const a = (i / 42) * 6.283 + b.seed;
      const dist = p * 178 * (0.72 + ((i * 37) % 10) / 26);
      const x = b.x + Math.cos(a) * dist;
      const y = b.y + Math.sin(a) * dist + p * p * 78;
      // Trail streaking back toward the burst heart.
      ctx.strokeStyle = b.color;
      ctx.globalAlpha = (1 - p) * 0.55;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(x - Math.cos(a) * 17, y - Math.sin(a) * 17);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.fillStyle = b.color;
      ctx.globalAlpha = (1 - p) * 0.98;
      ctx.beginPath(); ctx.arc(x, y, 3.8 - p * 1.8, 0, 6.29); ctx.fill();
      if (i % 6 === 0) { // white-hot sparkle core
        ctx.fillStyle = '#fff8e8';
        ctx.beginPath(); ctx.arc(x, y, 1.6, 0, 6.29); ctx.fill();
      }
    }
  }
  ctx.globalAlpha = 1;
}

// The lighting peak: an expanding ring of light, a pillar flaring skyward and
// star-dust bursting outward. Static-frame readable at any age under ~1.6s.
export function drawLightBurst(ctx, fx, t) {
  const age = t - fx.born;
  if (age < 0 || age > 1.8) return;
  const p = Math.min(1, age / 1.5);
  const { x, y } = fx;
  glow(ctx, x, y - 60, 340, 'rgba(255,205,110,A)', 0.75 * (1 - p * 0.55));
  // Pillar flare.
  const beam = ctx.createLinearGradient(0, y - 520, 0, y);
  beam.addColorStop(0, 'rgba(255,226,160,0)');
  beam.addColorStop(1, `rgba(255,220,140,${0.55 * (1 - p * 0.6)})`);
  ctx.fillStyle = beam;
  ctx.globalCompositeOperation = 'lighter';
  ctx.beginPath();
  ctx.moveTo(x - 26, y + 30); ctx.lineTo(x - 66, y - 520);
  ctx.lineTo(x + 66, y - 520); ctx.lineTo(x + 26, y + 30);
  ctx.closePath(); ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  // Two expanding rings rolling across the ground.
  for (const [delay, width, alpha] of [[0, 9, 0.95], [0.28, 6, 0.7]]) {
    const rp = Math.max(0, Math.min(1, (age - delay) / 1.25));
    if (rp <= 0) continue;
    const r = 40 + rp * 330;
    ctx.strokeStyle = `rgba(255,214,130,${alpha * (1 - rp)})`;
    ctx.lineWidth = width * (1 - rp * 0.6);
    ctx.beginPath(); ctx.ellipse(x, y + 40, r, r * 0.36, 0, 0, 6.29); ctx.stroke();
  }
  // Star-dust sparks bursting outward and drifting down.
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * 6.283 + fx.seed;
    const dist = p * (150 + ((i * 53) % 10) * 17);
    const sx = x + Math.cos(a) * dist;
    const sy = y - 70 + Math.sin(a) * dist * 0.72 + p * p * 90;
    ctx.fillStyle = i % 3 ? '#ffe2a0' : '#fff8e8';
    ctx.globalAlpha = (1 - p) * 0.95;
    ctx.beginPath(); ctx.arc(sx, sy, 3.6 - p * 1.6, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// Fireflies / drifting ember motes that gather as the vale lights up.
export function drawFireflies(ctx, flies, t, dusk) {
  if (dusk < 0.3) return;
  const strength = Math.min(1, (dusk - 0.3) * 1.8);
  for (const f of flies) {
    const x = f.x + Math.sin(t * f.speed + f.phase) * 34;
    const y = f.y + Math.cos(t * f.speed * 0.8 + f.phase * 1.7) * 22;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.9 + f.phase * 3));
    glow(ctx, x, y, 17, 'rgba(255,220,140,A)', 0.55 * tw * strength);
    ctx.fillStyle = `rgba(255,240,196,${0.9 * tw * strength})`;
    ctx.beginPath(); ctx.arc(x, y, 2.1, 0, 6.29); ctx.fill();
  }
}

// A sagging chain of festival lanterns strung between two lit points.
export function drawLanternChain(ctx, ax, ay, bx, by, t, phase = 0) {
  const dist = Math.hypot(bx - ax, by - ay);
  const sag = Math.min(120, dist * 0.16);
  const cols = ['#ffca6a', '#ffb37a', '#ff9ab0', '#9ad6ff', '#c9a8ff'];
  ctx.strokeStyle = 'rgba(90,64,70,0.55)'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + sag * 2, bx, by);
  ctx.stroke();
  const n = Math.max(5, Math.floor(dist / 74));
  for (let i = 1; i < n; i++) {
    const u = i / n;
    const x = (1 - u) * (1 - u) * ax + 2 * (1 - u) * u * ((ax + bx) / 2) + u * u * bx;
    const y = (1 - u) * (1 - u) * ay + 2 * (1 - u) * u * ((ay + by) / 2 + sag * 2) + u * u * by;
    const sway = Math.sin(t * 1.6 + phase + i * 0.9) * 2.4;
    glow(ctx, x + sway, y + 9, 26, 'rgba(255,198,100,A)', 0.5);
    ctx.fillStyle = cols[i % cols.length];
    ctx.beginPath(); ctx.ellipse(x + sway, y + 9, 6.4, 8, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(122,59,46,0.9)';
    ctx.fillRect(x + sway - 4, y, 8, 3);
  }
}

