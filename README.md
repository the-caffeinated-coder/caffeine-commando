# Caffeine Commando

A sleek 3D arena shooter for phones and browsers. You're a coffee-fuelled commando clearing bugs out of a data centre on the night shift.

**Status: M1 · look test.** One arena, two enemies (Glitch and Web Crawler), the Bean Rifle, touch and keyboard/mouse controls. Waves, Caffeine Rush, more enemies, the boss and the Android app come in later milestones.

## Play it locally

The game is plain HTML and JavaScript modules in `web/`, with no build step. Modules need to be served over HTTP:

```bash
cd web && python3 -m http.server 8000
# open http://localhost:8000
```

## Controls

| | Touch (landscape) | Keyboard and mouse |
|---|---|---|
| Move | Left thumb (floating stick) | W A S D |
| Aim | Right thumb drag | Mouse (click to lock) |
| Fire | Automatic when a bug is in your sights; tap to fire | Click or Space |
| Other | Buttons: quality, sound, pause | P pause · G quality · M sound · T auto-fire |

Quality has three levels: LOW (no bloom), MED (the phone default) and HIGH (bloom plus anti-aliasing). The readout at the bottom of the screen shows frames per second and draw calls.

## How it's built

- [three.js](https://threejs.org) r187, vendored unmodified in `web/vendor/three/` (MIT). It's the only library.
- Every model, texture and sound is generated in code: no image, model or audio files.
- Static scenery is merged per material, and every enemy leg is drawn through instanced meshes, so a full arena stays around 100–120 draw calls.
- `tests/m1.py` drives the game in headless Chrome through the `#debug` hook and saves screenshots. It needs Python Playwright: `python3 tests/m1.py out/`.

## Licences

- Code: MIT, © 2026 Charles Kase (see `LICENSE`).
- three.js: MIT (`web/vendor/three/LICENSE`).
- Chakra Petch font: SIL Open Font License 1.1 (`web/fonts/OFL.txt`).
