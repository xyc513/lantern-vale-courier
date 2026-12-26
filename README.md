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

| Highlight | What you get |
|---|---|
| Open world | A whole dusk valley to roam: plaza, river bridge, lake dock, pine woods, shrine steps, old station |
| Two ways to travel | Walk the lanes or drive the lantern-loaded three-wheeled cart; roads are fast, shortcuts are yours |
| A living clock | Dusk deepens with every landmark lit, from golden hour to festival night |
| Systems that talk | Golden route + minimap pins, quest card, star-dust pickups, villagers, a following cat, shy deer |
| Zero assets | Procedural canvas art and synthesised WebAudio; no libraries, no network requests |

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

Or open `game/index.html` directly in a desktop browser.

| Input | Action |
|---|---|
| WASD / arrow keys | Walk, or drive the cart |
| E | Hop on / off the cart |
| Shift | Hurry |
| M | Sound on / off |
| R | Play again after the festival |
| Click a minimap pin | Aim the golden route at that landmark |

## Screenshots

1. `screenshots/1-panorama.jpg` — the whole vale at dusk: courier and lantern cart,
   golden road route to the Lakeside Dock light pillar, blue walking shortcut,
   minimap and quest card. *Systems: open world, route-finding, HUD.*
2. `screenshots/2-drive.jpg` — driving the cart across the river bridge, cargo of
   glowing lanterns, dotted route running ahead to the dock. *Systems: vehicle,
   road graph, destination marker.*
3. `screenshots/3-lighting.jpg` — the Clock Tower flares alight (3/5), villagers
   gather with lanterns, festival chains overhead, dusk a shade deeper.
   *Systems: delivery loop, lighting flare, NPC crowd, day-night progression.*
4. `screenshots/4-festival.jpg` — festival night: all five landmarks lit, fireworks
   over the snow, settlement panel with score and star-dust. *Systems: win state,
   scoring, celebration effects.*

## How it's built

Single static site, procedural canvas art, synthesised WebAudio, zero assets:

| Module | Responsibility | Key entry |
|---|---|---|
| `game/src/world.js` | Vale layout, road graph, Dijkstra route | `roadRoute` |
| `game/src/render.js` | Dusk/night rendering, landmarks, people, cart, snow, fireworks | `drawLandmark` |
| `game/src/hud.js` | Quest card, minimap, nightfall bar, settlement panel | `drawMinimap` |
| `game/src/audio.js` | Synthesised wind chimes, cart engine, bells, fanfare | `bellLantern` |
| `game/src/main.js` | State machine: on foot ⇄ driving, deliveries, festival | `update` |

Hand-in check (writes `out/dossier.json` like the grader):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=afdm73e8&utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
