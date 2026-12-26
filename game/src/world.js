// Lantern Vale: the valley itself — landmarks, road graph, river, houses, forest.
// Everything is placed by hand or by a seeded scatter, so every run is the same vale.

export const WORLD = { w: 2400, h: 1600 };

export const LANDMARKS = [
  { id: 'clocktower', name: 'Clock Tower', x: 770, y: 690, hue: '#ffd98a' },
  { id: 'windmill', name: 'Windmill Hill', x: 330, y: 430, hue: '#ffb37a' },
  { id: 'dock', name: 'Lakeside Dock', x: 1840, y: 1210, hue: '#9ad6ff' },
  { id: 'shrine', name: 'Mountain Shrine', x: 2060, y: 320, hue: '#ff9ab0' },
  { id: 'station', name: 'Old Station', x: 610, y: 1340, hue: '#b8ffb0' },
];

export const PLAZA = { x: 700, y: 880, r: 150 };

// Road graph nodes: plaza hub, bridges, crossroads, and one node at each landmark.
export const NODES = {
  plaza: [700, 880], northGate: [720, 620], westFork: [480, 640], millFoot: [380, 520],
  southRoad: [660, 1120], stationYard: [610, 1280], eastRoad: [1080, 880],
  bridgeWest: [1420, 850], bridgeEast: [1620, 850], lakeRoad: [1760, 1030],
  shrineRoad: [1840, 560], shrineSteps: [1980, 400], dockEnd: [1840, 1160],
  clockFoot: [770, 760], millTop: [330, 470], shrineTop: [2060, 360], stationTop: [610, 1340],
};

export const EDGES = [
  ['plaza', 'northGate'], ['northGate', 'clockFoot'], ['plaza', 'westFork'],
  ['westFork', 'millFoot'], ['millFoot', 'millTop'], ['plaza', 'southRoad'],
  ['southRoad', 'stationYard'], ['stationYard', 'stationTop'], ['plaza', 'eastRoad'],
  ['eastRoad', 'bridgeWest'], ['bridgeWest', 'bridgeEast'], ['bridgeEast', 'lakeRoad'],
  ['lakeRoad', 'dockEnd'], ['bridgeEast', 'shrineRoad'], ['shrineRoad', 'shrineSteps'],
  ['shrineSteps', 'shrineTop'], ['westFork', 'northGate'], ['eastRoad', 'southRoad'],
];

export const LANDMARK_NODE = {
  clocktower: 'clockFoot', windmill: 'millTop', dock: 'dockEnd',
  shrine: 'shrineTop', station: 'stationTop',
};

// The river runs north to south and widens into the lake in the south-east.
export function riverCenterX(y) {
  return 1520 + Math.sin(y / 260) * 70 + Math.sin(y / 97) * 22;
}
export function inRiver(x, y) {
  if (y > 1180) { // the lake
    const dx = (x - 2050) / 430, dy = (y - 1400) / 300;
    if (dx * dx + dy * dy < 1) return true;
  }
  return Math.abs(x - riverCenterX(y)) < 62 && y < 1330;
}
export function onBridge(x, y) {
  return x > 1390 && x < 1660 && Math.abs(y - 850) < 46;
}

// Seeded scatter so the vale is identical on every load (and in every screenshot).
export function seededRandom(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function nearRoad(x, y, pad) {
  for (const [a, b] of EDGES) {
    const [ax, ay] = NODES[a], [bx, by] = NODES[b];
    const dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    if (Math.hypot(x - (ax + dx * t), y - (ay + dy * t)) < pad) return true;
  }
  return false;
}

export function buildVale(seed = 7) {
  const rnd = seededRandom(seed);
  const houses = [];
  // Town rows around the plaza and along the south road.
  const townSpots = [
    [520, 760], [560, 990], [850, 800], [880, 980], [640, 700], [900, 700],
    [470, 880], [980, 900], [760, 1060], [540, 1140], [820, 1180], [1020, 760],
    [1150, 960], [430, 1080], [1240, 800], [380, 760], [1080, 1060], [700, 560],
    // Denser lanes: a second row behind the plaza, cottages along the east road
    // toward the bridge, and a hamlet above the lake road.
    [930, 840], [580, 1020], [1180, 800], [1310, 950],
    [1120, 1020], [960, 1080], [480, 980], [720, 1200], [1900, 950],
    [1880, 820], [540, 580], [1040, 640], [350, 640],
  ];
  const roofs = ['#b5524a', '#8a5a8e', '#4a6b8a', '#c47a3a', '#6b8a5a', '#a04a6b'];
  for (const [x, y] of townSpots) {
    houses.push({ x, y, w: 74 + rnd() * 30, h: 58 + rnd() * 22, roof: roofs[(rnd() * roofs.length) | 0], lit: rnd() });
  }
  // A few farmsteads out in the vale.
  for (const [x, y] of [[300, 900], [1250, 480], [1750, 700], [950, 1330], [220, 1250]]) {
    houses.push({ x, y, w: 84, h: 64, roof: roofs[(rnd() * roofs.length) | 0], lit: rnd() });
  }

  const trees = [];
  for (let i = 0; i < 900 && trees.length < 340; i++) {
    const x = 60 + rnd() * (WORLD.w - 120), y = 120 + rnd() * (WORLD.h - 200);
    if (inRiver(x, y) || onBridge(x, y) || nearRoad(x, y, 58)) continue;
    if (Math.hypot(x - PLAZA.x, y - PLAZA.y) < 210) continue;
    if (houses.some(h => Math.abs(h.x - x) < 80 && Math.abs(h.y - y) < 70)) continue;
    if (LANDMARKS.some(l => Math.hypot(l.x - x, l.y - y) < 130)) continue;
    const forest = x > 1650 || y < 420 || x < 260;
    if (!forest && rnd() < 0.72) continue; // woods thicken toward the edges
    trees.push({ x, y, s: 0.75 + rnd() * 0.8, pine: rnd() < 0.62, tone: rnd() });
  }
  trees.sort((a, b) => a.y - b.y);

  const stars = []; // star-dust sparkles to gather on the way
  for (let i = 0; i < 46; i++) {
    const [a, b] = EDGES[(rnd() * EDGES.length) | 0];
    const t = rnd();
    const x = NODES[a][0] + (NODES[b][0] - NODES[a][0]) * t + (rnd() - 0.5) * 130;
    const y = NODES[a][1] + (NODES[b][1] - NODES[a][1]) * t + (rnd() - 0.5) * 130;
    if (!inRiver(x, y)) stars.push({ x, y, taken: false, phase: rnd() * 6.28 });
  }

  const lamps = []; // street lanterns along the roads, lit as dusk deepens
  for (const [a, b] of EDGES) {
    const [ax, ay] = NODES[a], [bx, by] = NODES[b];
    const len = Math.hypot(bx - ax, by - ay);
    for (let d = 90; d < len; d += 180) {
      const t = d / len;
      lamps.push({ x: ax + (bx - ax) * t + 26, y: ay + (by - ay) * t - 20, phase: rnd() * 6.28 });
    }
  }
  return { houses, trees, stars, lamps };
}

// Shortest road route (Dijkstra over the little graph) for the dashed guide line.
export function roadRoute(fromX, fromY, landmarkId) {
  const goal = LANDMARK_NODE[landmarkId];
  const names = Object.keys(NODES);
  const dist = {}, prev = {};
  for (const n of names) dist[n] = Infinity;
  // Start from whichever node the courier is closest to, priced by the walk to it.
  let start = names[0];
  for (const n of names) {
    const d = Math.hypot(NODES[n][0] - fromX, NODES[n][1] - fromY);
    if (d < dist[n]) { dist[n] = d; }
    if (d < Math.hypot(NODES[start][0] - fromX, NODES[start][1] - fromY)) start = n;
  }
  const done = new Set();
  while (done.size < names.length) {
    let u = null, best = Infinity;
    for (const n of names) if (!done.has(n) && dist[n] < best) { best = dist[n]; u = n; }
    if (u === null) break;
    done.add(u);
    if (u === goal) break;
    for (const [a, b] of EDGES) {
      const v = a === u ? b : b === u ? a : null;
      if (!v || done.has(v)) continue;
      const w = Math.hypot(NODES[a][0] - NODES[b][0], NODES[a][1] - NODES[b][1]);
      if (dist[u] + w < dist[v]) { dist[v] = dist[u] + w; prev[v] = u; }
    }
  }
  const path = [];
  let cur = goal;
  while (cur) { path.unshift(NODES[cur]); cur = prev[cur]; }
  const lm = LANDMARKS.find(l => l.id === landmarkId);
  return [[fromX, fromY], ...path, [lm.x, lm.y]];
}
