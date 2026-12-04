# NULLWAKE: The Lost Corridor

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Clergy1102/muse-best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Clergy1102/muse-best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

*Every trail leaves a world behind.*

A complete space exploration game for [make.fun's best-space-exploration-game-20261204-1200 bounty](https://make.fun/bounty/best-space-exploration-game-20261204-1200).
It runs in a desktop browser from static files, offline, with no network request.

## The game

You fly a survey skiff through the Veil Reach, a lost star system whose relay station
went silent 41 days ago. Find the Corridor Core at THE HOLLOW GATE and bring it home to
DUSK RELAY before the stellar storm arrives — 12 minutes on the mission clock.

- **Fly with inertia.** W thrusts, S brakes, A/D turn, Shift boosts. Let go and you drift:
  coasting is free, burning is not.
- **Fuel is the route.** Thrust costs 2 fuel a second, boost 5. A direct burn to the Gate
  costs far more than a slingshot around VARKHOS, whose gravity bends your wake for free.
- **Scan, then fly there.** Space fires a scan pulse that reveals hidden worlds. You still
  have to fly out and survey them with E — a scan alone earns nothing.
- **Every discovery changes the map.** THREN's monoliths reveal hidden coords, ISKARA's ice
  hides a fuel cache (+35), MYRIX's song locates the Gate, and the Gate wakes the lost
  corridor network. Surveyed sites, fuel, hull, time and the discovery log all show in the HUD.

Win by docking at DUSK RELAY with the Core. Lose by hull failure, by running out of time,
or by running dry too far from any station to drift home.

## Controls

W thrust · S brake · A/D turn · SHIFT boost · SPACE scan · E survey / dock · TAB star chart · R restart

## Run it

```
node serve.ts        # then open http://localhost:8080
```

Screenshots are staged by the game's own rules: open
`http://localhost:8080/?shot=start&seed=1`, `?shot=play&seed=1`,
`?shot=slingshot&seed=1` or `?shot=end&seed=1` — each plays a real run forward
with an autopilot and holds one frame.

## Files

- `game/index.html` — the page
- `game/src/config.js` — world constants, site catalogue, log copy
- `game/src/random.js` — seeded RNG (same seed, same Reach)
- `game/src/world.js` — physics, gravity, scanning, surveying, the log
- `game/src/render.js` — every pixel: starfield, planets, ship, HUD, minimap
- `game/src/input.js` — keyboard and mouse
- `game/src/shots.js` — screenshot staging autopilot
- `game/src/main.js` — game loop and screen flow
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `shots.json` — the four screenshot scenes

## License

MIT. Original game, art, names and code — no assets from any commercial game.
