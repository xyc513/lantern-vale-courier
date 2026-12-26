// HUD: title ribbon, quest card, minimap with route and landmark pins, score,
// controls hint, toast banners and the festival settlement panel.

import { WORLD, LANDMARKS, PLAZA, NODES, EDGES, riverCenterX } from './world.js';
import { roundRect, drawLantern } from './render.js';

export function drawHud(ctx, view, state, t) {
  drawTitle(ctx, view, state);
  drawQuestCard(ctx, view, state, t);
  drawMinimap(ctx, view, state, t);
  drawControls(ctx, view, state);
  if (state.nearLandmark && !state.finished) drawPrompt(ctx, view, state.nearLandmark, t);
  if (state.toast && t < state.toast.until) drawToast(ctx, view, state.toast.text, t);
  if (state.finished) drawSettlement(ctx, view, state, t);
  else if (!state.started) drawStartCard(ctx, view, t);
}

function panel(ctx, x, y, w, h, fill = 'rgba(38,28,58,0.86)') {
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,206,140,0.65)'; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 16); ctx.stroke();
}

function drawTitle(ctx, view, state) {
  const w = 392;
  panel(ctx, 18, 16, w, 74);
  drawLantern(ctx, 52, 54, 1.35, true, state.t, 0);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ffe9c4';
  ctx.font = '700 27px Georgia, serif';
  ctx.fillText('Lantern Vale Courier', 82, 50);
  ctx.font = 'italic 16px Georgia, serif';
  ctx.fillStyle = '#f4c99a';
  ctx.fillText('Light the valley before the winter festival', 82, 74);
}

function drawQuestCard(ctx, view, state, t) {
  const x = 18, y = 104, w = 392, h = 192;
  panel(ctx, x, y, w, h);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd98a';
  ctx.font = '700 16px Georgia, serif';
  ctx.fillText('✦ FESTIVAL DELIVERIES', x + 18, y + 30);
  ctx.fillStyle = '#fff3da';
  ctx.font = '700 24px Georgia, serif';
  const target = state.target;
  ctx.fillText(state.finished ? 'Every lantern is lit!' : `Deliver to ${target.name}`, x + 18, y + 62);
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = '#e8d5b8';
  const dist = state.finished ? 0 : Math.round(Math.hypot(target.x - state.player.x, target.y - state.player.y) / 10);
  ctx.fillText(state.finished ? 'The whole vale glows tonight.' : `Follow the golden route · ${dist} m · ${state.driving ? 'driving the cart' : 'on foot'}`, x + 18, y + 88);
  // Five lantern pips, one per landmark.
  LANDMARKS.forEach((lm, i) => {
    const px = x + 44 + i * 66, py = y + 118;
    drawLantern(ctx, px, py, 1.0, state.lit.has(lm.id), t, i * 1.2);
    ctx.font = '700 13px Georgia, serif';
    ctx.fillStyle = state.lit.has(lm.id) ? '#ffd98a' : '#b8a888';
    ctx.textAlign = 'center';
    ctx.fillText(lm.name.split(' ')[0], px, py + 26);
    ctx.textAlign = 'left';
  });
  ctx.font = '700 19px Georgia, serif';
  ctx.fillStyle = '#cfe8ff';
  ctx.textAlign = 'right';
  ctx.fillText(`✦ ${state.stars} star-dust`, x + w - 18, y + 30);
  ctx.fillStyle = '#ffe9c4';
  ctx.fillText(`${state.lit.size}/5 lit`, x + w - 18, y + 62);
  ctx.textAlign = 'left';
  // Nightfall bar: dusk deepens, the time bonus melts, play goes on.
  ctx.font = '700 13px Georgia, serif';
  ctx.fillStyle = '#f4c99a';
  ctx.fillText(state.finished ? 'festival night' : 'nightfall', x + 18, y + 176);
  const barX = x + 118, barW = w - 136;
  ctx.fillStyle = 'rgba(20,16,40,0.85)';
  roundRect(ctx, barX, y + 164, barW, 14, 7); ctx.fill();
  const grad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
  grad.addColorStop(0, '#ffb37a'); grad.addColorStop(0.6, '#c45a7a'); grad.addColorStop(1, '#3a3a7a');
  ctx.fillStyle = grad;
  if (state.dusk > 0.02) { roundRect(ctx, barX, y + 164, barW * Math.min(1, state.dusk), 14, 7); ctx.fill(); }
  ctx.strokeStyle = 'rgba(255,220,170,0.6)'; ctx.lineWidth = 1.5;
  roundRect(ctx, barX, y + 164, barW, 14, 7); ctx.stroke();
}

export function minimapRect(view) {
  const w = 318, h = 212;
  return { x: view.w - w - 18, y: 16, w, h };
}

function drawMinimap(ctx, view, state, t) {
  const m = minimapRect(view);
  panel(ctx, m.x - 8, m.y - 8, m.w + 16, m.h + 44);
  const sx = m.w / WORLD.w, sy = m.h / WORLD.h;
  const px = (x) => m.x + x * sx, py = (y) => m.y + y * sy;
  // Vale wash, snowy north, river and lake.
  ctx.fillStyle = 'rgba(74,66,96,0.95)';
  roundRect(ctx, m.x, m.y, m.w, m.h, 10); ctx.fill();
  ctx.save();
  roundRect(ctx, m.x, m.y, m.w, m.h, 10); ctx.clip();
  ctx.fillStyle = 'rgba(240,232,238,0.5)';
  ctx.beginPath(); ctx.ellipse(px(1200), py(0), 200, 34, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(120,180,230,0.95)'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let y = 0; y <= 1340; y += 60) {
    const X = px(riverCenterX(y)), Y = py(y);
    if (y === 0) ctx.moveTo(X, Y); else ctx.lineTo(X, Y);
  }
  ctx.stroke();
  ctx.fillStyle = 'rgba(120,180,230,0.95)';
  ctx.beginPath(); ctx.ellipse(px(2050), py(1400), 430 * sx, 300 * sy, 0, 0, 6.29); ctx.fill();
  // Roads.
  ctx.strokeStyle = 'rgba(232,196,150,0.85)'; ctx.lineWidth = 3;
  for (const [a, b] of EDGES) {
    ctx.beginPath();
    ctx.moveTo(px(NODES[a][0]), py(NODES[a][1]));
    ctx.lineTo(px(NODES[b][0]), py(NODES[b][1]));
    ctx.stroke();
  }
  // Plaza and houses as warm dots.
  ctx.fillStyle = 'rgba(255,214,150,0.9)';
  ctx.beginPath(); ctx.arc(px(PLAZA.x), py(PLAZA.y), 7, 0, 6.29); ctx.fill();
  for (const h of state.vale.houses) ctx.fillRect(px(h.x) - 2, py(h.y) - 2, 4, 4);
  // The golden route.
  if (state.route && !state.finished) {
    ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 3.4;
    ctx.setLineDash([5, 5]); ctx.lineDashOffset = -t * 22;
    ctx.beginPath();
    state.route.forEach(([x, y], i) => i ? ctx.lineTo(px(x), py(y)) : ctx.moveTo(px(x), py(y)));
    ctx.stroke(); ctx.setLineDash([]);
  }
  // Landmark pins.
  for (const lm of LANDMARKS) {
    const lit = state.lit.has(lm.id);
    const isTarget = !state.finished && state.target.id === lm.id;
    if (isTarget) {
      ctx.strokeStyle = `rgba(255,214,106,${0.65 + 0.35 * Math.sin(t * 5)})`;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(px(lm.x), py(lm.y), 13 + Math.sin(t * 5) * 2, 0, 6.29); ctx.stroke();
    }
    ctx.fillStyle = lit ? '#ffca6a' : '#8d84a8';
    ctx.beginPath(); ctx.arc(px(lm.x), py(lm.y), 7, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#fff3da'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff3da';
    ctx.font = '700 12px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(lit ? '★' : '!', px(lm.x), py(lm.y) + 4);
  }
  // Courier and cart.
  ctx.fillStyle = '#ff8a6a';
  ctx.beginPath(); ctx.arc(px(state.cart.x), py(state.cart.y), 5, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#c4503e'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(px(state.player.x), py(state.player.y), 6.5, 0, 6.29); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#ffe9c4';
  ctx.font = '700 16px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('LANTERN VALE MAP', m.x + 2, m.y + m.h + 28);
  ctx.font = 'italic 14px Georgia, serif'; ctx.fillStyle = '#e8d5b8';
  ctx.textAlign = 'right';
  ctx.fillText(state.finished ? 'festival night' : `dusk ${Math.round(state.dusk * 100)}%`, m.x + m.w, m.y + m.h + 28);
  ctx.textAlign = 'left';
}

function drawControls(ctx, view, state) {
  const text = state.driving
    ? 'W A S D drive · E light / hop off · Shift hurry · M sound'
    : 'W A S D walk · E light / ride cart · Shift hurry · M sound';
  ctx.font = '600 16px Georgia, serif';
  const w = ctx.measureText(text).width + 36;
  panel(ctx, view.w / 2 - w / 2, view.h - 52, w, 38, 'rgba(38,28,58,0.78)');
  ctx.fillStyle = '#f4e2c4'; ctx.textAlign = 'center';
  ctx.fillText(text, view.w / 2, view.h - 28);
  ctx.textAlign = 'left';
}

function drawPrompt(ctx, view, lm, t) {
  const text = `Press E to light the ${lm.name} ★`;
  ctx.font = '700 24px Georgia, serif';
  const w = ctx.measureText(text).width + 52;
  const y = view.h - 118;
  panel(ctx, view.w / 2 - w / 2, y, w, 52, `rgba(122,62,28,${0.9 + 0.08 * Math.sin(t * 5)})`);
  ctx.fillStyle = '#fff3da'; ctx.textAlign = 'center';
  ctx.fillText(text, view.w / 2, y + 35);
  ctx.textAlign = 'left';
}

function drawToast(ctx, view, text, t) {
  ctx.font = '700 26px Georgia, serif';
  const w = ctx.measureText(text).width + 56;
  const y = view.h - 196;
  panel(ctx, view.w / 2 - w / 2, y, w, 56, 'rgba(122,62,28,0.94)');
  ctx.fillStyle = '#fff3da'; ctx.textAlign = 'center';
  ctx.fillText(text, view.w / 2, y + 37);
  ctx.textAlign = 'left';
  void t;
}

function drawStartCard(ctx, view, t) {
  const w = 640, h = 210, x = view.w / 2 - w / 2, y = view.h - h - 86;
  panel(ctx, x, y, w, h, 'rgba(38,28,58,0.9)');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9c4';
  ctx.font = '700 30px Georgia, serif';
  ctx.fillText('Five lanterns. One valley. Dusk is falling.', view.w / 2, y + 52);
  ctx.font = '19px Georgia, serif';
  ctx.fillStyle = '#e8d5b8';
  ctx.fillText('Walk the lanes or drive your three-wheeled cart over the bridge,', view.w / 2, y + 90);
  ctx.fillText('through the pine woods and up the shrine steps. Light the Clock Tower,', view.w / 2, y + 118);
  ctx.fillText('Windmill, Dock, Shrine and Old Station to begin the festival.', view.w / 2, y + 146);
  ctx.font = '700 21px Georgia, serif';
  ctx.fillStyle = `rgba(255,214,106,${0.72 + 0.28 * Math.sin(t * 4)})`;
  ctx.fillText('Press any key or click to set off →', view.w / 2, y + 186);
  ctx.textAlign = 'left';
}

function drawSettlement(ctx, view, state, t) {
  const w = 520, h = 320, x = 28, y = view.h - h - 66;
  panel(ctx, x, y, w, h, 'rgba(34,26,64,0.84)');
  drawLantern(ctx, x + 56, y + 62, 1.5, true, t, 0);
  drawLantern(ctx, x + w - 56, y + 62, 1.5, true, t, 2.2);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a';
  ctx.font = '700 20px Georgia, serif';
  ctx.fillText('✦ THE WINTER LANTERN FESTIVAL ✦', x + w / 2, y + 48);
  ctx.fillStyle = '#fff3da';
  ctx.font = '700 38px Georgia, serif';
  ctx.fillText('The whole valley is lit!', x + w / 2, y + 96);
  ctx.font = '20px Georgia, serif';
  ctx.fillStyle = '#e8d5b8';
  const mins = Math.floor(state.elapsed / 60), secs = Math.floor(state.elapsed % 60);
  ctx.fillText(`Clock Tower ★ Windmill ★ Dock ★ Shrine ★ Old Station`, x + w / 2, y + 136);
  ctx.font = '700 30px Georgia, serif'; ctx.fillStyle = '#ffd98a';
  ctx.fillText(`Score ${state.score}`, x + w / 2, y + 180);
  ctx.font = '20px Georgia, serif'; ctx.fillStyle = '#e8d5b8';
  ctx.fillText(`Time ${mins}:${String(secs).padStart(2, '0')}   ·   Star-dust ${state.stars}   ·   5/5 lit`, x + w / 2, y + 214);
  ctx.font = 'italic 19px Georgia, serif';
  ctx.fillText('Villagers, one cat and two deer approve of your route.', x + w / 2, y + 248);
  ctx.font = '700 21px Georgia, serif';
  ctx.fillStyle = `rgba(255,214,106,${0.72 + 0.28 * Math.sin(t * 4)})`;
  ctx.fillText('Press R to deliver the lanterns again', x + w / 2, y + 290);
  ctx.textAlign = 'left';
}
