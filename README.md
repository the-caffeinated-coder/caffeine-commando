# Caffeine Commando

A retro first-person shooter for phones and browsers: real 3D levels with pixel textures and flat sprite enemies, in the spirit of the 90s classics. You're a coffee-fuelled commando clearing bugs out of a data centre on the night shift.

**Status: Episode 1, all five levels (Loading Dock, Server Hall, Cooling Plant, Network Core, Cold Storage) playable,** ending with a boss fight. The ending is a first pass and will be refined.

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
| Fire | Hold the FIRE button; drag it to turn while firing. Aiming is Doom-style: you only turn, and shots find the height of the bug lined up with your crosshair | Click or Space |
| Weapons | Tap the ammo panel | 1, 2, 3, 4, Q or mouse wheel |
| Other | Buttons: pixel size, sound, AUTO (auto-fire, off by default), pause | P pause · G pixel size · M sound · T auto-fire |

Doors open as you walk up to them. Coloured doors need the matching access badge. Some walls look a little different: push them. Glowing green coolant hurts to stand in, and so does a live firewall. Glowing router pads send you somewhere else.

## Level 1: Loading Dock

19 bugs on Regular (12 on Decaf, 22 on Espresso), a red access badge, the French Press, one ambush, one secret, and the exit lift. The score screen shows kills, secrets and time against par (3:00).

## Level 2: Server Hall

A raised-floor server hall with rows of racks, a UPS room, a tape library, and the network operations centre. 33 bugs on Regular (21 on Decaf, 45 on Espresso), including the new **Pop-up**: an error dialog that hides under a floor hatch, rises, flashes its title bar red and fires a bolt you can sidestep. It can only be hit while it's up. The level also brings **The Grinder** (slot 3, about ten rounds a second, runs on grounds), a blue access badge, two ambushes, two secrets and a 4:00 par.

Health, weapons and ammo carry over from level to level; restarting a level puts back what you brought into it. Once you've reached a later level, the menu offers it as a starting point (with the Single Shot).

## Level 3: Cooling Plant

A chiller hall 7 m tall with steel stairs up to a catwalk (you can walk the chiller tops), a pump room with a channel of hot coolant that hurts to stand in, a yard of cooling towers under the night sky, water treatment, and a control room with windows over the hall. 35 bugs on Regular (26 on Decaf, 50 on Espresso); the Memory Leaks that were here were taken out on 12-12. The level also has a yellow access badge, a one-way drop back into the hall, two ambushes, three secrets and a 5:00 par.

## Level 4: Network Core

A star network: the core atrium, a 9 m hall around a glowing column of fibre, is the hub, with a wing off each side. West is a patch room and a cable vault behind a **firewall** that goes live and rests in turns; east, behind the blue door, is a switch hall and an ops room; north, behind the red door, the uplink hall and the exit. **Router pads** send you across the map (one is a shortcut back to the atrium, one is secret). 45 bugs on Regular (30 on Decaf, 65 on Espresso), including the new **Race Condition**: a pair of hovering stopwatch twins, cyan and amber, joined by a flickering tether. They circle you together and take turns firing packets. Kill one and it drops, blinking red: kill its twin before the window runs out (4 / 3 / 2.2 s on Decaf / Regular / Espresso) or the first one reboots at full health. The level also brings **Dark Roast** (slot 4): it launches a scalding coffee pod that bursts on whatever it hits and scalds every bug near the blast (never you), so one well-placed pod can take out both twins. Pods come in threes and in sleeves of ten. Blue and red badges, three ambushes, three secrets and a 5:30 par.

## How it's built

- [three.js](https://threejs.org) r187, vendored unmodified in `web/vendor/three/` (MIT). The only library.
- **Levels** are text grids (`web/js/levels/`), one character per metre: walls, floor zones with their own floor and ceiling heights, doors, plus lists of things and lights. `web/js/level.js` turns them into geometry with baked per-vertex light, and handles collision, ray casts, doors, triggers and pathfinding. `tools/level1_map.py` to `tools/level4_map.py` lay out the grids. Zones can also hurt (hot coolant), cycle on and off (the firewall), glow, scroll (flowing liquids), open onto the sky, or send you somewhere else (router pads).
- **Sprites** are photographed at startup from 3D models built in code (`web/js/models.js`): eight angles per frame, shrunk, snapped to one fixed palette and outlined (`web/js/sprites.js`). Weapons get first-person frames the same way.
- **Textures** are painted in code at 64×64 with the same palette (`web/js/textures.js`). No image, model or audio files anywhere.
- **Rendering** happens at a low internal resolution (240, 320 or 480 lines) with an ordered-dither colour pass, scaled up with hard pixel edges. Light fittings and the Pop-ups' floor hatches are merged into a few meshes, and sprites in other rooms are skipped, so a busy room is about 60–100 draw calls.
- **Dark Roast's pods** (`web/js/roast.js`) are the only projectile the player fires: they fly straight, and the blast checks line of sight to each bug in reach.
- `tests/level1.py` (36 checks), `tests/level2.py` (40), `tests/level3.py` (47) and `tests/level4.py` (55) play the levels in headless Chrome through the `#debug` hook and save screenshots. Levels 2 to 4 include a reachability walk of the grid (through router pads too): every pickup, bug and secret can be reached, and the exit can't be without the level's badges. They need Python Playwright: `python3 tests/level4.py out/`.

## Licences

- Code: MIT, © 2026 Charles Kase (see `LICENSE`).
- three.js: MIT (`web/vendor/three/LICENSE`).
- Press Start 2P font: SIL Open Font License 1.1 (`web/fonts/OFL-PressStart2P.txt`).

## Level 5: Cold Storage

The boss level. The lift ride down gets darker floor by floor, then a short run through a slaughterhouse: server racks hanging on meat hooks, a red gutter across the kill floor, a cold room, and one red badge door. 20 bugs on Regular (14 on Decaf, 28 on Espresso), The Grinder and Dark Roast to pick up again if you start here, two ambushes, two secrets and a 4:00 par.

Then the stairs go down into the arena and the gate drops behind you. **The Code Breaker** is a very tall butcher with a cracked CRT for a head, one red eye on the screen and a cleaver for a hand. He's slow and tough: up close he winds up and swings the cleaver, at range he throws a hook you can sidestep, and at half health he gets angry, moves faster and slams the floor with a shockwave. No helpers: just you and him. When he's down the lights come up and the lift takes you up to the sunrise.

**Gore** is off by default; with it off the red on the floor is coolant and the hooks hold gutted servers. Turn it on from the pause menu for blood and carcasses.
