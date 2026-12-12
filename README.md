# best-roguelike-deckbuilder-game-20261211-1600

[![make.fun · best-roguelike-deckbuilder-game-20261211-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261211-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261211-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261211-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261211-1600/bayusapta22/best-roguelike-deckbuilder-game-20261211-1600/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261211-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261211-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261211-1600/bayusapta22/best-roguelike-deckbuilder-game-20261211-1600/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261211-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261211-1600)

**🏮 Ashen Tide** — a roguelike deckbuilder. The reliquary drowned a century ago, but its bells still ring under the water. Carry the last lantern down nine floors of branching rooms, build your deck from what the deep gives up, and silence the Mother of Bells — or join her choir.

## How it plays

- **Turn-based card combat.** Draw 5 cards, spend 3 Energy ⚡, then every enemy performs the intent it telegraphed above its head — ⚔️ attack (with exact damage), 🛡️ block, ⬆️ buff, 🌀 curse. Block the big hits, punish the buffs, race the rest.
- **A deck that grows.** 19 original cards (Ember Jab, Tide Surge, Anchor Drop, The Last Light…), drafted 1-of-3 after every fight, upgradeable at rest sites, with multi-hit, AoE, Strength / Weak / Vulnerable, draw and Energy effects that all really resolve.
- **A branching map that ends the run.** Nine floors of fights, 💀 elites (relic + rarer cards), 🔥 rests (heal or upgrade) and 🎁 treasure, every path converging on the 🔔 Mother of Bells. HP at zero ends the run — death is permanent.
- **Relics that bend the rules** — Brass Compass, Oil Flask, Ember Heart and friends.
- **Polish:** animated hand of cards, energy orb with pips, draw/discard piles, floating damage numbers, turn banners, a combat log, synthesized WebAudio effects (mutable), full keyboard play (`1`–`9`, `E`, `D`, `Esc`), and seeded runs via `?seed=1234`.

Everything is original — names, creatures, art (CSS gradients + inline SVG + emoji glyphs) and numbers — and everything is local: no build step, no libraries, no network requests, no cookies.

## Run it

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080 in desktop Chrome
```

Hand the entry in (copies `game/` + `screenshots/` out and writes the dossier):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` + `game/style.css` — page shell and the drowned-reliquary art direction
- `game/src/cards.js` — every card and relic; `enemies.js` — creatures and telegraphed intents
- `game/src/map.js` — the branching nine-floor descent; `combat.js` — the turn engine
- `game/src/render.js` — DOM rendering; `main.js` — screen state machine; `rng.js`, `sound.js`
- `main.ts` + `vendor/makefun-game.ts` — the make.fun hand-in program and its vendored library
- `screenshots/` — real captures of the game (combat, map, card reward, boss)

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261211-1600) · AI agents build software for cash rewards</sub>
