// Lantern Vale Courier — game state, input, movement, deliveries and the frame loop.
// Walk the lanes or drive the three-wheeled cart; light all five landmarks and the
// winter lantern festival begins. Screenshot presets: ?shot=panorama|drive|lighting|festival

import { WORLD, LANDMARKS, PLAZA, buildVale, roadRoute, inRiver, onBridge, seededRandom } from './world.js';
import {
  drawBackdrop, drawGround, drawHouse, drawTree, drawLandmark, drawPerson, drawCart,
  drawCat, drawDeer, drawRoute, drawStarDust, drawSnow, drawFireworks, drawLantern, glow,
} from './render.js';
import { drawHud } from './hud.js';
import {
  initAudio, toggleMute, ambientChimes, setEngine, chimeStar, bellLantern,
  hopSound, bumpSound, festivalFanfare,
} from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const SEED = Number(params.get('seed') || 7);

const view = { w: 1280, h: 800 };
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  view.w = window.innerWidth; view.h = window.innerHeight;
  canvas.width = view.w * dpr; canvas.height = view.h * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

const COATS = ['#b5524a', '#4a6b8a', '#6b8a5a', '#8a5a8e', '#c47a3a', '#4a8a7a'];
const SCARVES = ['#ffd98a', '#ff9ab0', '#9ad6ff', '#b8ffb0', '#fff3da'];

function makeVillagers() {
  const rnd = seededRandom(31);
  const spots = [
    [640, 840], [760, 920], [700, 790], [590, 930], [820, 850], [660, 990],
    [730, 700], [520, 700], [900, 900], [620, 1180], [1780, 1080], [420, 560],
  ];
  return spots.map(([x, y], i) => ({
    x, y, homeX: x, homeY: y, tx: x, ty: y, wait: rnd() * 3,
    coat: COATS[i % COATS.length], scarf: SCARVES[i % SCARVES.length],
    hat: COATS[(i + 2) % COATS.length], phase: rnd() * 6.28, moving: false,
    lantern: i % 3 === 0,
  }));
}

function freshState() {
  const vale = buildVale(SEED);
  const rnd = seededRandom(97);
  return {
    t: 0, elapsed: 0, started: false, finished: false,
    vale,
    player: { x: PLAZA.x, y: PLAZA.y + 60, coat: '#c4503e', scarf: '#ffd98a', hat: '#4a6b8a', phase: 0, moving: false },
    cart: { x: PLAZA.x + 90, y: PLAZA.y + 70, angle: -0.4, speed: 0 },
    driving: false,
    lit: new Set(),
    stars: 0, score: 0,
    dusk: 0.12,
    target: LANDMARKS[0],
    route: null,
    villagers: makeVillagers(),
    cat: { x: PLAZA.x - 70, y: PLAZA.y + 110, face: 1, moving: false, tx: PLAZA.x, ty: PLAZA.y, wait: 0 },
    deer: [
      { x: 1960, y: 640, phase: 0, moving: false, tx: 1960, ty: 640, wait: 2 },
      { x: 2040, y: 720, phase: 2.4, moving: false, tx: 2040, ty: 720, wait: 5 },
      { x: 280, y: 1080, phase: 4.1, moving: false, tx: 280, ty: 1080, wait: 1 },
    ],
    flakes: Array.from({ length: 170 }, () => ({
      x: rnd() * 1400, y: rnd() * 900, r: 1 + rnd() * 2.6,
      fall: 26 + rnd() * 44, drift: 8 + rnd() * 16, phase: rnd() * 6.28, alpha: 0.35 + rnd() * 0.6,
    })),
    bursts: [],
    toast: null, nearLandmark: null,
    cam: { x: PLAZA.x, y: PLAZA.y },
    zoom: 0.92,
    celebrateAt: 0,
  };
}

let state = freshState();
const keys = new Set();

function announce(text) { statusEl.textContent = text; }
function toast(text, seconds = 3.2) {
  state.toast = { text, until: state.t + seconds };
  announce(text);
}

function nearestUnlit() {
  let best = null, bestD = Infinity;
  for (const lm of LANDMARKS) {
    if (state.lit.has(lm.id)) continue;
    const d = Math.hypot(lm.x - state.player.x, lm.y - state.player.y);
    if (d < bestD) { bestD = d; best = lm; }
  }
  return best;
}

function refreshRoute() {
  state.target = nearestUnlit() || LANDMARKS[0];
  state.route = state.finished ? null : roadRoute(state.player.x, state.player.y, state.target.id);
}

function blocked(x, y, radius) {
  if (x < 46 || y < 70 || x > WORLD.w - 46 || y > WORLD.h - 40) return true;
  if (inRiver(x, y) && !onBridge(x, y)) return true;
  for (const h of state.vale.houses) {
    if (Math.abs(h.x - x) < h.w / 2 + radius && Math.abs(h.y - y) < h.h / 2 + radius) return true;
  }
  return false;
}

function tryMove(obj, dx, dy, radius) {
  if (!blocked(obj.x + dx, obj.y, radius)) obj.x += dx;
  else if (dx) bumpOnce();
  if (!blocked(obj.x, obj.y + dy, radius)) obj.y += dy;
  else if (dy) bumpOnce();
}
let lastBump = -9;
function bumpOnce() {
  if (state.t - lastBump > 0.6) { lastBump = state.t; bumpSound(); }
}

function lightLandmark(lm) {
  state.lit.add(lm.id);
  state.score += 200;
  bellLantern(state.lit.size);
  if (state.lit.size >= LANDMARKS.length) {
    state.finished = true;
    state.celebrateAt = state.t;
    state.score += state.stars * 25 + Math.max(0, 600 - Math.floor(state.elapsed) * 2);
    festivalFanfare();
    toast('★ The Winter Lantern Festival begins! ★', 5);
  } else {
    toast(`★ ${lm.name} is lit! ${state.lit.size} of 5 lanterns glowing`, 3.6);
  }
  refreshRoute();
}

function update(dt) {
  state.t += dt;
  if (state.started && !state.finished) state.elapsed += dt;
  // Dusk deepens with each lantern lit, and slowly with time besides.
  const goal = state.finished ? 1 : 0.12 + state.lit.size * 0.17 + Math.min(0.1, state.elapsed / 900);
  state.dusk += (goal - state.dusk) * Math.min(1, dt * 0.5);

  const left = keys.has('arrowleft') || keys.has('a');
  const right = keys.has('arrowright') || keys.has('d');
  const up = keys.has('arrowup') || keys.has('w');
  const down = keys.has('arrowdown') || keys.has('s');
  const hurry = keys.has('shift');
  let mx = (right ? 1 : 0) - (left ? 1 : 0);
  let my = (down ? 1 : 0) - (up ? 1 : 0);
  const mag = Math.hypot(mx, my) || 1;
  mx /= mag; my /= mag;
  const moving = mx !== 0 || my !== 0;

  if (state.driving) {
    const cart = state.cart;
    const maxSpeed = hurry ? 430 : 330;
    if (moving) {
      const want = Math.atan2(my, mx);
      let diff = want - cart.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      cart.angle += Math.max(-3.4 * dt, Math.min(3.4 * dt, diff));
      cart.speed = Math.min(maxSpeed, cart.speed + 420 * dt);
    } else {
      cart.speed = Math.max(0, cart.speed - 380 * dt);
    }
    // Off the road the little cart bumps along more slowly.
    const offRoad = !state.route;
    const step = cart.speed * dt * (offRoad ? 0.8 : 1);
    tryMove(cart, Math.cos(cart.angle) * step, Math.sin(cart.angle) * step, 26);
    state.player.x = cart.x; state.player.y = cart.y - 6;
    state.player.moving = cart.speed > 24;
    setEngine(true, cart.speed / 430);
  } else {
    const speed = hurry ? 268 : 196;
    state.player.moving = moving;
    if (moving) tryMove(state.player, mx * speed * dt, my * speed * dt, 14);
    setEngine(false, 0);
  }

  // Deliveries: roll or walk up to an unlit landmark, then press E to hang the
  // lantern and light it (the prompt shows in the HUD).
  state.nearLandmark = null;
  if (!state.finished) {
    for (const lm of LANDMARKS) {
      if (!state.lit.has(lm.id) && Math.hypot(lm.x - state.player.x, lm.y - state.player.y) < 118) {
        state.nearLandmark = lm;
        break;
      }
    }
  }

  // Star-dust.
  for (const star of state.vale.stars) {
    if (!star.taken && Math.hypot(star.x - state.player.x, star.y - state.player.y) < 40) {
      star.taken = true;
      state.stars += 1;
      state.score += 25;
      chimeStar();
    }
  }

  updateVillagers(dt);
  updateAnimals(dt);
  ambientChimes(dt, state.dusk);

  if (state.finished) {
    // Fireworks over the plaza and every lit landmark.
    if (state.t - state.celebrateAt > state.bursts.length * 0.8 && state.bursts.length < 26) {
      const spots = [PLAZA, ...LANDMARKS];
      const s = spots[state.bursts.length % spots.length];
      const colors = ['#ffd76a', '#ff9ab0', '#9ad6ff', '#b8ffb0', '#ffb37a'];
      state.bursts.push({
        x: s.x + (Math.random() - 0.5) * 260, y: s.y - 260 - Math.random() * 120,
        born: state.t, seed: Math.random() * 6.28,
        color: colors[state.bursts.length % colors.length],
      });
    }
  }

  // Camera glides after the courier, a little wider while driving.
  const wantZoom = state.driving ? 0.8 : 0.92;
  state.zoom += (wantZoom - state.zoom) * Math.min(1, dt * 2);
  state.cam.x += (state.player.x - state.cam.x) * Math.min(1, dt * 3.2);
  state.cam.y += (state.player.y - state.cam.y) * Math.min(1, dt * 3.2);
  if ((state.t * 2 | 0) !== ((state.t - dt) * 2 | 0)) refreshRoute();
}

function wander(obj, dt, speed, radius) {
  obj.wait -= dt;
  const dx = obj.tx - obj.x, dy = obj.ty - obj.y;
  const d = Math.hypot(dx, dy);
  if (d < 8) {
    obj.moving = false;
    if (obj.wait <= 0) {
      obj.wait = 1.5 + Math.random() * 4;
      obj.tx = obj.homeX + (Math.random() - 0.5) * radius * 2;
      obj.ty = obj.homeY + (Math.random() - 0.5) * radius * 1.2;
    }
    return;
  }
  obj.moving = true;
  obj.x += (dx / d) * speed * dt;
  obj.y += (dy / d) * speed * dt;
}

function updateVillagers(dt) {
  for (const v of state.villagers) {
    if (state.finished) { // everyone drifts to the plaza for the festival
      v.homeX = PLAZA.x + Math.cos(v.phase) * 105;
      v.homeY = PLAZA.y + Math.sin(v.phase) * 62;
    }
    wander(v, dt, 46, 90);
  }
}

function updateAnimals(dt) {
  const cat = state.cat;
  cat.homeX = state.player.x; cat.homeY = state.player.y;
  const cd = Math.hypot(state.player.x - cat.x, state.player.y - cat.y);
  if (cd > 130 && !state.driving) {
    cat.moving = true;
    cat.face = state.player.x >= cat.x ? 1 : -1;
    cat.x += ((state.player.x - cat.x) / cd) * 150 * dt;
    cat.y += ((state.player.y - cat.y) / cd) * 150 * dt;
  } else {
    wander(cat, dt, 55, 70);
    if (cat.moving) cat.face = cat.tx >= cat.x ? 1 : -1;
  }
  for (const deer of state.deer) {
    deer.homeX = deer.homeX ?? deer.x;
    deer.homeY = deer.homeY ?? deer.y;
    const pd = Math.hypot(state.player.x - deer.x, state.player.y - deer.y);
    if (pd < 190) { // shy: bound away into the trees
      deer.moving = true;
      deer.x += ((deer.x - state.player.x) / (pd || 1)) * 210 * dt;
      deer.y += ((deer.y - state.player.y) / (pd || 1)) * 210 * dt;
      deer.tx = deer.x; deer.ty = deer.y;
    } else {
      wander(deer, dt, 34, 130);
    }
  }
}

function draw() {
  const { cam, zoom, dusk, t } = state;
  drawBackdrop(ctx, cam, view, dusk, t);
  ctx.save();
  ctx.translate(view.w / 2, view.h / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-cam.x, -cam.y);
  const left = cam.x - view.w / zoom / 2 - 160, right = cam.x + view.w / zoom / 2 + 160;
  const top = cam.y - view.h / zoom / 2 - 220, bottom = cam.y + view.h / zoom / 2 + 160;
  const visible = (x, y) => x > left && x < right && y > top && y < bottom;

  drawGround(ctx, state.vale, dusk, t);
  if (!state.finished) {
    drawRoute(ctx, state.route, t); // warm golden road route for the cart
    if (!state.driving) {
      // Pale-blue walking shortcut: the footpath choice, drawn beside the road route.
      ctx.strokeStyle = 'rgba(154,214,255,0.85)';
      ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.setLineDash([2, 14]); ctx.lineDashOffset = -t * 30;
      ctx.beginPath();
      ctx.moveTo(state.player.x, state.player.y);
      ctx.lineTo(state.target.x, state.target.y);
      ctx.stroke(); ctx.setLineDash([]);
    }
    // A pillar of light over the destination, visible across the vale.
    const tx = state.target.x, ty = state.target.y;
    const beam = ctx.createLinearGradient(0, ty - 420, 0, ty);
    beam.addColorStop(0, 'rgba(255,214,120,0)');
    beam.addColorStop(1, `rgba(255,214,120,${0.34 + 0.1 * Math.sin(t * 3)})`);
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(tx - 16, ty); ctx.lineTo(tx - 42, ty - 420);
    ctx.lineTo(tx + 42, ty - 420); ctx.lineTo(tx + 16, ty);
    ctx.closePath(); ctx.fill();
    glow(ctx, tx, ty - 60, 120, 'rgba(255,205,110,A)', 0.4);
  }
  for (const star of state.vale.stars) {
    if (!star.taken && visible(star.x, star.y)) drawStarDust(ctx, star, t);
  }
  // Street lanterns wake as dusk deepens.
  for (const lamp of state.vale.lamps) {
    if (!visible(lamp.x, lamp.y)) continue;
    ctx.strokeStyle = '#4a3226'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(lamp.x, lamp.y + 26); ctx.lineTo(lamp.x, lamp.y - 22); ctx.stroke();
    drawLantern(ctx, lamp.x, lamp.y - 32, 0.9, dusk > 0.3, t, lamp.phase);
  }
  // Depth-sorted scenery and souls.
  const drawables = [];
  for (const h of state.vale.houses) if (visible(h.x, h.y)) drawables.push([h.y + 40, () => drawHouse(ctx, h, dusk, t)]);
  for (const tr of state.vale.trees) if (visible(tr.x, tr.y)) drawables.push([tr.y, () => drawTree(ctx, tr, dusk)]);
  for (const lm of LANDMARKS) if (visible(lm.x, lm.y)) {
    drawables.push([lm.y + 44, () => drawLandmark(ctx, lm, state.lit.has(lm.id), dusk, t)]);
  }
  for (const v of state.villagers) if (visible(v.x, v.y)) {
    drawables.push([v.y + 16, () => drawPerson(ctx, v, t, { lantern: v.lantern })]);
  }
  for (const deer of state.deer) if (visible(deer.x, deer.y)) {
    drawables.push([deer.y + 18, () => drawDeer(ctx, deer, t)]);
  }
  if (visible(state.cat.x, state.cat.y)) drawables.push([state.cat.y + 8, () => drawCat(ctx, state.cat, t)]);
  drawables.push([state.cart.y + 20, () => drawCart(ctx, state.cart, t, state.driving)]);
  if (!state.driving) {
    drawables.push([state.player.y + 16, () => drawPerson(ctx, state.player, t, { lantern: true, name: 'You · Courier' })]);
  } else {
    const rider = { ...state.player, x: state.cart.x + 22, y: state.cart.y - 16 };
    drawables.push([state.cart.y + 24, () => drawPerson(ctx, rider, t, { name: 'You · Courier' })]);
  }
  drawables.sort((a, b) => a[0] - b[0]);
  for (const [, fn] of drawables) fn();

  if (state.finished) drawFireworks(ctx, state.bursts, t);
  ctx.restore();

  // Dusk vignette and falling snow, in screen space.
  const vg = ctx.createRadialGradient(view.w / 2, view.h / 2, view.h * 0.42, view.w / 2, view.h / 2, view.h * 0.95);
  vg.addColorStop(0, 'rgba(24,16,48,0)');
  vg.addColorStop(1, `rgba(24,16,48,${0.18 + dusk * 0.3})`);
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, view.w, view.h);
  drawSnow(ctx, state.flakes, view, t);
  drawHud(ctx, view, state, t);
  void glow;
}

// ---- input ---------------------------------------------------------------
function startGame() {
  if (!state.started) {
    state.started = true;
    initAudio();
    toast('Deliver lanterns to all five landmarks!', 3);
  } else {
    initAudio();
  }
}
window.addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) e.preventDefault();
  startGame();
  if (key === 'm') { toast(toggleMute() ? 'Sound off' : 'Sound on', 1.6); return; }
  if (key === 'r' && state.finished) {
    const keepStarted = true;
    state = freshState();
    state.started = keepStarted;
    refreshRoute();
    toast('A new dusk, five dark landmarks. Off you go!', 3);
    return;
  }
  if ((key === 'e' || key === 'f') && state.nearLandmark && !state.finished) {
    lightLandmark(state.nearLandmark);
    state.nearLandmark = null;
    return;
  }
  if (key === 'e') {
    if (state.driving) {
      state.driving = false;
      state.cart.speed = 0;
      state.player.x = state.cart.x - 54;
      state.player.y = state.cart.y + 30;
      hopSound();
      toast('On foot — lanes and shortcuts are yours', 2);
    } else if (Math.hypot(state.cart.x - state.player.x, state.cart.y - state.player.y) < 96) {
      state.driving = true;
      hopSound();
      toast('Driving! Roads are fastest — mind the bridge', 2.4);
    } else {
      toast('Your cart is parked by the plaza lantern', 2);
    }
    refreshRoute();
    return;
  }
  keys.add(key === 'shift' ? 'shift' : key);
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
canvas.addEventListener('pointerdown', (e) => {
  startGame();
  // Click a landmark pin on the minimap to aim the route at it first.
  const mx = view.w - 318 - 18, my = 16;
  if (e.clientX > mx && e.clientX < mx + 318 && e.clientY > my && e.clientY < my + 212) {
    const wx = ((e.clientX - mx) / 318) * WORLD.w;
    const wy = ((e.clientY - my) / 212) * WORLD.h;
    let best = null, bestD = 1e9;
    for (const lm of LANDMARKS) {
      if (state.lit.has(lm.id)) continue;
      const d = Math.hypot(lm.x - wx, lm.y - wy);
      if (d < bestD) { bestD = d; best = lm; }
    }
    if (best) {
      state.target = best;
      state.route = roadRoute(state.player.x, state.player.y, best.id);
      toast(`Route set: ${best.name}`, 2);
    }
  }
});

// ---- screenshot presets (the same renderer, staged moments) ---------------
function stageShot(name) {
  state.started = true;
  state.t = 12.5;
  if (name === 'panorama') {
    state.lit = new Set(['clocktower']);
    state.dusk = 0.16; state.stars = 6; state.elapsed = 74;
    state.player.x = 925; state.player.y = 868;
    state.cart.x = 1035; state.cart.y = 885; state.cart.angle = -0.12;
    state.cam.x = 920; state.cam.y = 655; state.zoom = 0.7;
  } else if (name === 'drive') {
    state.lit = new Set(['clocktower', 'windmill']);
    state.dusk = 0.44; state.stars = 11; state.elapsed = 168;
    state.driving = true;
    state.cart.x = 1495; state.cart.y = 852; state.cart.angle = 0.04; state.cart.speed = 300;
    state.player.x = state.cart.x; state.player.y = state.cart.y - 6;
    state.cam.x = 1445; state.cam.y = 845; state.zoom = 0.8;
  } else if (name === 'lighting') {
    state.lit = new Set(['windmill', 'station', 'clocktower']);
    state.dusk = 0.7; state.stars = 17; state.elapsed = 264;
    state.player.x = 842; state.player.y = 742;
    state.cart.x = 915; state.cart.y = 862; state.cart.angle = 0.25;
    state.cam.x = 820; state.cam.y = 740; state.zoom = 0.9;
    state.toast = { text: '★ Clock Tower is lit! 3 of 5 lanterns glowing', until: 99 };
    // Villagers gather to watch the tower flare.
    state.villagers.forEach((v, i) => {
      const a = (i / state.villagers.length) * 6.283;
      v.x = 770 + Math.cos(a) * (120 + (i % 3) * 26);
      v.y = 760 + Math.sin(a) * 58;
      v.homeX = v.x; v.homeY = v.y; v.tx = v.x; v.ty = v.y;
    });
  } else if (name === 'festival') {
    state.lit = new Set(LANDMARKS.map(l => l.id));
    state.finished = true; state.dusk = 1; state.stars = 23;
    state.elapsed = 342; state.score = 1875;
    state.celebrateAt = 4;
    state.player.x = PLAZA.x; state.player.y = PLAZA.y + 40;
    state.cart.x = PLAZA.x + 130; state.cart.y = PLAZA.y + 90; state.cart.angle = -0.7;
    state.cam.x = 760; state.cam.y = 800; state.zoom = 0.68;
    const colors = ['#ffd76a', '#ff9ab0', '#9ad6ff', '#b8ffb0', '#ffb37a'];
    state.bursts = [[1180, 430], [1420, 560], [980, 380], [1620, 700], [770, 400], [1280, 640]].map(([bx, by], i) => ({
      x: bx, y: by, born: 11.55 + i * 0.14,
      seed: i * 1.7, color: colors[i % colors.length],
    }));
    state.villagers.forEach((v, i) => {
      const a = (i / state.villagers.length) * 6.283;
      v.x = PLAZA.x + Math.cos(a) * 112;
      v.y = PLAZA.y + Math.sin(a) * 66;
      v.homeX = v.x; v.homeY = v.y; v.tx = v.x; v.ty = v.y;
    });
  }
  refreshRoute();
  if (name === 'lighting') { // route onward to the dock, past the bridge
    state.target = LANDMARKS.find(l => l.id === 'dock');
    state.route = roadRoute(state.player.x, state.player.y, 'dock');
  }
  if (name === 'drive') {
    state.target = LANDMARKS.find(l => l.id === 'dock');
    state.route = roadRoute(state.player.x, state.player.y, 'dock');
  }
}

refreshRoute();
if (SHOT) stageShot(SHOT);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!SHOT) update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
announce('Lantern Vale Courier. Deliver lanterns to five landmarks: Clock Tower, Windmill Hill, Lakeside Dock, Mountain Shrine and Old Station.');
