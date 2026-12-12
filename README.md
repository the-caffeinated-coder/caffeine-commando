# Caffeine Commando

A retro first-person shooter for phones and browsers: real 3D levels with pixel textures and flat sprite enemies, in the spirit of the 90s classics. You're a coffee-fuelled commando clearing bugs out of a data centre on the night shift.

**Status: Episode 1, Levels 1 and 2 (Loading Dock, Server Hall) playable.** Five levels are planned; levels 3–5 and the boss come next.

**Play it in your browser:** https://the-caffeinated-coder.github.io/caffeine-commando/ (the landing page in `site/`, with the game from `web/` under `/play/`, published by `.github/workflows/pages.yml`).

## Play it locally

Plain HTML and JavaScript modules in `web/`, no build step. Modules need to be served over HTTP:

```bash
tools/play.sh          # serves web/ on port 8000, opens the browser, logs each request
```

Or by hand: `cd web && python3 -m http.server 8000`, then open `http://localhost:8000`.

Needs WebGL 2. LibreWolf and hardened Firefox switch it off: set `webgl.disabled` to `false` in `about:config`.

## Controls

| | Touch (landscape) | Keyboard and mouse |
|---|---|---|
| Move | Left thumb (floating stick) | W A S D |
| Aim | Right thumb drag | Mouse (click to lock) |
| Fire | Automatic when a bug is in your sights (aim up/down is automatic) | Click or Space |
| Weapons | Tap the ammo panel | 1, 2, 3, Q or mouse wheel |
| Other | Buttons: pixel size, sound, pause | P pause · G pixel size · M sound · T auto-fire |

Doors open as you walk up to them. Coloured doors need the matching access badge. Some walls look a little different: push them.

## Level 1: Loading Dock

23 bugs on Regular (15 on Decaf, 27 on Espresso), a red access badge, the French Press, one ambush, one secret, and the exit lift. The score screen shows kills, secrets and time against par (3:00).

## Level 2: Server Hall

A raised-floor server hall with rows of racks, a UPS room, a tape library, and the network operations centre. 40 bugs on Regular (26 on Decaf, 55 on Espresso), including the new **Pop-up**: an error dialog that hides under a floor hatch, rises, flashes its title bar red and fires a bolt you can sidestep. It can only be hit while it's up. The level also brings **The Grinder** (slot 3, about ten rounds a second, runs on grounds), a blue access badge, two ambushes, two secrets and a 4:00 par.

Health, weapons and ammo carry over from Level 1; restarting a level puts back what you brought into it. Once you've reached Level 2, the menu offers it as a starting point (with the Single Shot).

## How it's built

- [three.js](https://threejs.org) r187, vendored unmodified in `web/vendor/three/` (MIT). The only library.
- **Levels** are text grids (`web/js/levels/`), one character per metre: walls, floor zones with their own floor and ceiling heights, doors, plus lists of things and lights. `web/js/level.js` turns them into geometry with baked per-vertex light, and handles collision, ray casts, doors, triggers and pathfinding. `tools/level1_map.py` and `tools/level2_map.py` lay out the grids.
- **Sprites** are photographed at startup from 3D models built in code (`web/js/models.js`): eight angles per frame, shrunk, snapped to one fixed palette and outlined (`web/js/sprites.js`). Weapons get first-person frames the same way.
- **Textures** are painted in code at 64×64 with the same palette (`web/js/textures.js`). No image, model or audio files anywhere.
- **Rendering** happens at a low internal resolution (240, 320 or 480 lines) with an ordered-dither colour pass, scaled up with hard pixel edges. Light fittings and the Pop-ups' floor hatches are merged into a few meshes, and sprites in other rooms are skipped, so a busy room is about 60–100 draw calls.
- `tests/level1.py` (36 checks) and `tests/level2.py` (40 checks) play the levels in headless Chrome through the `#debug` hook and save screenshots. Level 2's checks include a reachability walk of the grid: every pickup, bug and secret can be reached, and the exit can't be without the blue badge. They need Python Playwright: `python3 tests/level2.py out/`.

## Licences

- Code: MIT, © 2026 Charles Kase (see `LICENSE`).
- three.js: MIT (`web/vendor/three/LICENSE`).
- Press Start 2P font: SIL Open Font License 1.1 (`web/fonts/OFL-PressStart2P.txt`).
