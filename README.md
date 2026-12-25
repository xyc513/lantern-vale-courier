# lantern-vale-courier

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/xyc513/lantern-vale-courier/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/xyc513/lantern-vale-courier/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

**Lantern Vale Courier** — an open-world dusk delivery game. You are the courier of a
snowy valley town on the eve of the winter lantern festival. Walk the lanes or drive
your three-wheeled cart (loaded with glowing lanterns) across the river bridge, through
pine woods and up the shrine steps, and light all five landmarks — Clock Tower,
Windmill Hill, Lakeside Dock, Mountain Shrine and the Old Station — before night
falls. Dusk deepens with every lantern lit; gather star-dust on the way, follow the
golden route and the minimap, and when the last landmark flares the whole valley
celebrates with fireworks.

- Free-roam valley: town plaza, river and bridge, lake, forest, mountain shrine
- Walk or drive (E to hop on/off the cart); roads are fastest, shortcuts are yours
- Minimap with route, landmark pins and dusk meter; quest card with lantern pips
- Villagers with lanterns, a cat who follows you, shy deer in the woods
- Procedural canvas art (snow peaks, glowing windows, lantern halos, falling snow)
  and synthesised WebAudio sound (wind chimes, cart engine, festival bells)
- No external assets, no network requests, no libraries

## Run it

```sh
node serve.ts
# then open http://localhost:8080 in desktop Chrome
```

Or open `game/index.html` directly in a desktop browser. Controls: WASD / arrow keys
to walk or drive, E to ride or hop off the cart, Shift to hurry, M for sound, R to
play again after the festival. Click a landmark pin on the minimap to aim the route.

## Screenshots

1. `screenshots/1-panorama.jpg` — dusk over the vale: courier, lantern cart, golden
   road route, blue walking shortcut, minimap and quest card (open world + HUD).
2. `screenshots/2-drive.jpg` — driving the cart toward the bridge, cargo of lanterns,
   destination light pillar ahead (vehicle + route system).
3. `screenshots/3-lighting.jpg` — the Clock Tower flares alight, villagers gather,
   progress 3/5 (delivery loop + dusk deepening).
4. `screenshots/4-festival.jpg` — festival night: every landmark lit, fireworks,
   settlement panel (win state + score).

## How it's built

Single static site, procedural canvas art, synthesised WebAudio, zero assets:

- `game/src/world.js` — vale layout, road graph, Dijkstra route (`roadRoute`)
- `game/src/render.js` — dusk/night rendering, landmarks, people, cart, snow (`drawLandmark`)
- `game/src/hud.js` — quest card, minimap, nightfall bar, settlement (`drawMinimap`)
- `game/src/audio.js` — wind chimes, engine, bells, fanfare (`bellLantern`)
- `game/src/main.js` — state machine: on foot ⇄ driving, deliveries, festival (`update`)

Hand-in check (writes `out/dossier.json` like the grader):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=afdm73e8&utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
