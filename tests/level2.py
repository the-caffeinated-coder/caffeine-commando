#!/usr/bin/env python3
"""Level 2 (Server Hall) checks. Serves web/ locally, plays the level in headless Chrome
(software WebGL), fast-forwards game time through the #debug hook and saves screenshots.
usage: level2.py [outdir] [chrome-path]"""
import sys, os, threading, functools, http.server, socketserver, math
from playwright.sync_api import sync_playwright

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'web')
out = sys.argv[1] if len(sys.argv) > 1 else 'level2-out'; os.makedirs(out, exist_ok=True)
chrome = sys.argv[2] if len(sys.argv) > 2 else '/usr/bin/google-chrome'
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=root)); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{port}/index.html#debug'
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
fails = []
def check(name, ok, info=''):
    print(('PASS ' if ok else 'FAIL ') + name + (f'  {info}' if info != '' else '')); ok or fails.append(name)
def watch(page):
    errs = []
    page.on('console', lambda m: errs.append(m.text) if m.type == 'error' or (m.type == 'warning' and 'GL Driver' not in m.text and 'GPU stall' not in m.text) else None)
    page.on('pageerror', lambda e: errs.append(str(e)))
    return errs
def js(page, expr, arg=None): return page.evaluate('(a) => { const c = window.__cc; return ' + expr + '; }', arg)
def hold(page, key, sec):
    page.keyboard.down(key); js(page, 'c.sim(a)', sec); page.keyboard.up(key)
def start(page, diff, kit=None):
    js(page, 'c.startLevel(1, a[0], a[1])', [diff, kit]); page.wait_for_timeout(100)
def door(page, kind): return js(page, f"Math.max(...c.level.doors.filter(d => d.type === '{kind}').map(d => d.rise))")
def clear(page): js(page, 'c.enemies.list.forEach(e => { e.alive = false; e.state = "dead"; })')
NORTH, WEST, EAST, SOUTH = 0, math.pi / 2, -math.pi / 2, math.pi

# Walk the grid the way the player can (0.45 m steps up, any drop, 1.7 m headroom), with the
# given door types open. Returns which cells are reachable from the start.
REACH = """(open) => { const c = window.__cc, L = c.level;
  const saved = L.doors.map(d => d.rise);
  L.doors.forEach(d => { d.rise = open.includes(d.type) ? d.h : 0; });
  const W = L.W, seen = new Uint8Array(W * L.H), s = L.at(L.start.x, L.start.z), q = [s]; seen[s.z * W + s.x] = 1;
  const ok = (a, b) => b.k !== 0 && b.floor - a.floor <= 0.45 && L.ceilOf(b) - Math.max(a.floor, b.floor) >= 1.7;
  while (q.length) { const a = q.pop(); for (const [dx, dz] of [[1,0],[-1,0],[0,1],[0,-1]]) { const b = L.cell(a.x + dx, a.z + dz); if (!seen[b.z * W + b.x] && ok(a, b)) { seen[b.z * W + b.x] = 1; q.push(b); } } }
  L.doors.forEach((d, i) => { d.rise = saved[i]; });
  const at = (x, z) => !!seen[Math.floor(z) * W + Math.floor(x)];
  const exit = L.cells.filter(c => c.zone && c.zone.exit);
  return { exit: exit.some(e => seen[e.z * W + e.x]),
    items: L.items.filter(i => !at(i.x, i.z) && i.k !== 'M').map(i => i.k + '@' + i.x + ',' + i.z),
    spawns: L.def.things.filter(t => 'gGqwWXoOQ'.includes(t[0]) && !at(t[1], t[2])).map(t => t[0] + '@' + t[1] + ',' + t[2]),
    secrets: L.cells.filter(c => c.secretArea && !seen[c.z * W + c.x]).length,
    badge: L.items.filter(i => i.k === 'u').every(i => at(i.x, i.z)) };
}"""

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=chrome, args=ARGS)
    page = b.new_page(viewport={'width': 1280, 'height': 720}); errs = watch(page)
    page.goto(URL); page.wait_for_function('() => window.__cc', timeout=90000); page.wait_for_timeout(1200)
    start(page, 0); d0 = js(page, 'c.enemies.total'); start(page, 2); d2 = js(page, 'c.enemies.total'); start(page, 1); d1 = js(page, 'c.enemies.total')
    check('bug counts: Decaf 21, Regular 33, Espresso 45 (thinned 12-12)', (d0, d1, d2) == (21, 33, 45), f'{d0} / {d1} / {d2}')
    check('level 2 is the Server Hall', js(page, 'c.level.def.name') == 'SERVER HALL')
    page.screenshot(path=f'{out}/01-arrival.png')
    # key logic: what the player can reach with which doors open
    locked = page.evaluate(REACH, ['D'])
    check('without the blue badge the exit is out of reach', not locked['exit'])
    check('the blue badge is reachable without it', locked['badge'])
    full = page.evaluate(REACH, ['D', 'U', 'S', 'A', 'a'])
    check('with every door open: the exit is reachable', full['exit'])
    check('every pickup is reachable', not full['items'], full['items'][:6])
    check('every bug is reachable', not full['spawns'], full['spawns'][:6])
    check('both secret areas are reachable', full['secrets'] == 0 and js(page, 'c.level.secretAreas.length') == 2, f"{js(page, 'c.level.secretAreas.length')} areas")
    js(page, 'c.freeze(true)')
    # lift -> lobby -> up the step onto the raised floor
    hold(page, 'KeyW', 1.4)
    check('the lift door opens into the lobby', js(page, 'c.player.z') < 42.5, f"z {js(page, 'c.player.z'):.1f}")
    js(page, 'c.tp(7.0, 38.0, a)', NORTH); hold(page, 'KeyW', 1.2)
    check('a step takes you up onto the 0.6 m raised floor', abs(js(page, 'c.player.y') - 0.6) < 0.02 and js(page, 'c.player.z') < 34.5, f"y {js(page, 'c.player.y'):.2f} z {js(page, 'c.player.z'):.1f}")
    # the secret: server boxes up onto the west rack row, then the vent alcove
    js(page, 'c.tp(5.5, 32.6, a)', NORTH); hold(page, 'KeyW', 0.65)
    check('the server boxes climb to the rack tops (2.2 m)', abs(js(page, 'c.player.y') - 2.2) < 0.02, f"y {js(page, 'c.player.y'):.2f}")
    page.screenshot(path=f'{out}/02-rack-top.png')
    js(page, 'c.tp(4.6, 28.5, a)', WEST); hold(page, 'KeyW', 0.8)
    check('the vent alcove is a secret', js(page, 'c.level.secretsFound') == 1)
    js(page, 'c.tp(10.0, 31.0, a)', NORTH); hold(page, 'KeyW', 0.8)
    check('the rack rows block you from the floor', js(page, 'c.player.z') > 28.9, f"z {js(page, 'c.player.z'):.2f}")
    # blue door: locked, then the badge (and its ambush), then open
    js(page, 'c.tp(37.3, 6.5, a)', EAST); hold(page, 'KeyW', 0.8)
    msgs = page.inner_text('#h-msgs')
    check('the blue door is locked without the badge', js(page, 'c.player.x') < 38.7 and 'BLUE ACCESS BADGE REQUIRED' in msgs, msgs.replace('\n', ' | ')[:80])
    js(page, 'c.tp(51.5, 6.0, a)', NORTH); hold(page, 'KeyW', 0.4); js(page, 'c.sim(0.8)')
    check('blue badge picked up', js(page, "c.player.badges.has('blue')"))
    check('taking it opens the tape-library closets', door(page, 'a') > 1.5, door(page, 'a'))
    page.screenshot(path=f'{out}/03-intruder-alert.png')
    js(page, 'c.tp(37.3, 6.5, a)', EAST); hold(page, 'KeyW', 1.4)
    check('the blue door opens with the badge', js(page, 'c.player.x') > 39.2, f"x {js(page, 'c.player.x'):.2f}")
    # the second secret: push the cracked corridor wall
    js(page, 'c.tp(34.5, 6.6, a)', NORTH); hold(page, 'KeyW', 1.6)
    check('the cracked corridor wall is a secret', js(page, "c.level.doors.find(d => d.type === 'S').rise") > 1.0 and js(page, 'c.level.secretsFound') == 2)
    # The Grinder: pickup, ambush, rate of fire, ammo
    g0 = js(page, 'c.player.ammo.grounds'); js(page, 'c.tp(45.5, 22.4, a)', NORTH); hold(page, 'KeyW', 0.3); js(page, 'c.sim(0.6)')
    check('The Grinder picked up and equipped with 40 grounds', js(page, 'c.player.weapon') == 'grinder' and js(page, 'c.player.ammo.grounds') == g0 + 40, (js(page, 'c.player.weapon'), g0, js(page, 'c.player.ammo.grounds')))
    check('taking it opens the UPS closets', door(page, 'A') > 1.0, door(page, 'A'))
    page.screenshot(path=f'{out}/04-grinder.png')
    clear(page)
    g0 = js(page, 'c.player.ammo.grounds'); hold(page, 'Space', 1.0)
    used = g0 - js(page, 'c.player.ammo.grounds')
    check('The Grinder fires about ten rounds a second', 9 <= used <= 11, used)
    js(page, 'c.tp(45.5, 26.0, a)', NORTH); js(page, 'c.player.pitch = Math.atan2(0.62 - 1.6, 5)')
    js(page, "(() => { const e = c.enemies.spawn('crawler', 45.5, 21.0, 0); e.awake = true; c.enemies.total++; window.__cr = e; })()")
    k0 = js(page, 'c.enemies.kills'); hold(page, 'Space', 2.0)
    check('The Grinder takes down a Web Crawler in two seconds', js(page, 'c.enemies.kills') == k0 + 1)
    js(page, 'c.player.ammo.grounds = 1'); page.keyboard.down('Space'); js(page, 'c.sim(0.8)'); page.keyboard.up('Space')
    check('out of grounds it switches to the next weapon that can fire', js(page, 'c.player.weapon') == 'single', js(page, 'c.player.weapon'))
    # the Pop-up
    clear(page); js(page, 'c.freeze(false)'); js(page, 'c.player.hp = 100'); js(page, 'c.player.ammo.grounds = 100')
    js(page, 'c.tp(8.0, 30.5, a)', EAST); js(page, 'c.player.pitch = 0')                  # the open south end of the hall
    js(page, "(() => { const e = c.enemies.spawn('popup', 16.5, 30.5, 0); c.enemies.total++; window.__pu = e; })()")
    seq, shot_aim = [], False
    for i in range(80):
        js(page, 'c.sim(0.05)'); st = js(page, 'window.__pu.state')
        if not seq or seq[-1] != st: seq.append(st)
        if st == 'aim' and not shot_aim: page.wait_for_timeout(120); page.screenshot(path=f'{out}/05-popup-aim.png'); shot_aim = True
        if st == 'fire': page.wait_for_timeout(120); page.screenshot(path=f'{out}/06-popup-fire.png')
    check('a Pop-up waits under its hatch, then rises when it sees you', seq[0] == 'down' and 'rise' in seq and js(page, 'window.__pu.awake'), seq[:3])
    check('it rises, aims, fires and sinks', seq[seq.index('rise'):seq.index('rise') + 5] == ['rise', 'aim', 'fire', 'hold', 'sink'], seq)
    check('its error bolt hurts', js(page, 'c.player.hp') < 100, js(page, 'c.player.hp'))
    js(page, 'c.sim(2.0)'); js(page, "(() => { const e = window.__pu; e.state = 'down'; e.rise = 0; e.cd = 99; e.hy = e.T.hitY - e.T.sink; })()")
    js(page, 'c.freeze(true)'); js(page, 'c.player.pitch = Math.atan2(0.6 + 1.38 - 1.85 - 2.2, 8.5)'); page.keyboard.press('Digit1'); js(page, 'c.sim(0.5)')
    hp0 = js(page, 'window.__pu.hp'); hold(page, 'Space', 1.0)
    check('it can\'t be hit while it hides', js(page, 'window.__pu.hp') == hp0)
    js(page, "(() => { const e = window.__pu; e.state = 'hold'; e.st = 99; e.rise = 1; e.hy = e.T.hitY; })()")
    js(page, 'c.player.pitch = Math.atan2(0.6 + 1.38 - 2.2, 8.5)')
    k0 = js(page, 'c.enemies.kills'); hold(page, 'Space', 1.3)
    check('three Single Shots take it down when it is up', js(page, 'c.enemies.kills') == k0 + 1)
    js(page, 'c.sim(0.5)'); page.screenshot(path=f'{out}/07-popup-dead.png')
    # load in the hall
    start(page, 1); js(page, 'c.tp(7.0, 33.0, -0.6)'); js(page, 'c.player.pitch = 0.0')
    js(page, 'c.enemies.list.forEach(e => { if (e.z > 27) { e.awake = true; if (e.type !== "popup") e.state = "chase"; } })'); js(page, 'c.sim(0.8)'); page.wait_for_timeout(1500)
    info = js(page, 'c.info()')
    check('draw calls stay low in the hall', info['calls'] < 130, info)
    page.screenshot(path=f'{out}/08-hall-fight.png')
    # NOC and exit
    js(page, 'c.freeze(true)'); js(page, 'c.player.hp = 100'); js(page, 'c.tp(28.5, 6.8, a)', WEST); page.wait_for_timeout(300)
    page.screenshot(path=f'{out}/09-noc.png')
    js(page, 'c.tp(5.4, 6.5, a)', WEST); hold(page, 'KeyW', 1.2); page.wait_for_timeout(2200)
    check('the exit lift ends the level with a score screen', js(page, 'c.state') == 'tally' and 'SERVER HALL' in page.inner_text('#ov'))
    page.screenshot(path=f'{out}/10-tally.png')
    page.click('text=CONTINUE'); page.wait_for_timeout(300)
    check('continue goes on to Level 3, the Cooling Plant', js(page, 'c.state') == 'play' and js(page, 'c.level.def.id') == 'e1m3')
    # Level 1 -> Level 2 carries health, weapons and ammo; a restart goes back to them
    js(page, 'c.startLevel(0, 1)'); js(page, 'c.freeze(true)'); js(page, "c.player.giveWeapon('press')"); js(page, 'c.player.ammo.beans = 17'); js(page, 'c.player.hp = 64')
    js(page, 'c.tp(45.5, 3.5, a)', EAST); hold(page, 'KeyW', 1.2); page.wait_for_timeout(2200)
    page.click('text=CONTINUE'); page.wait_for_timeout(300)
    check('Level 1 continues into Level 2 with your kit', js(page, 'c.level.def.id') == 'e1m2' and js(page, 'c.player.owned.press') and js(page, 'c.player.ammo.beans') == 17 and js(page, 'c.player.hp') == 64,
          (js(page, 'c.level.def.id'), js(page, 'c.player.ammo.beans'), js(page, 'c.player.hp')))
    js(page, 'c.player.ammo.beans = 2'); js(page, 'c.player.hp = 9'); page.keyboard.press('KeyP'); page.wait_for_timeout(150)
    page.click('text=RESTART LEVEL'); page.wait_for_timeout(200)
    check('restart puts back what you brought in', js(page, 'c.player.ammo.beans') == 17 and js(page, 'c.player.hp') == 64 and js(page, 'c.player.owned.press'))
    # the level select, from the main menu
    page.keyboard.press('KeyP'); page.wait_for_timeout(100); page.click('text=QUIT TO TITLE'); page.wait_for_timeout(200)
    page.click('text=LEVEL SELECT'); page.wait_for_timeout(150); page.click('text=REGULAR'); page.wait_for_timeout(200)
    ov = page.inner_text('#ov')
    check('the level select offers Level 2', 'LEVEL SELECT' in ov and 'SERVER HALL' in ov, ov.replace('\n', ' | ')[:90])
    page.screenshot(path=f'{out}/11-floors.png')
    page.click('text=SERVER HALL'); page.wait_for_timeout(300)
    check('picking it starts Level 2 with the Single Shot', js(page, 'c.level.def.id') == 'e1m2' and js(page, 'c.state') == 'play' and not js(page, 'c.player.owned.press'))
    page.keyboard.press('Digit3'); js(page, 'c.sim(0.4)')
    check('3 does nothing before you have The Grinder', js(page, 'c.player.weapon') == 'single')
    # every floor is open from the start, on any difficulty; the pick is remembered; NEW GAME goes straight to Level 1
    page.evaluate('localStorage.clear()'); page.reload(); page.wait_for_function('() => window.__cc', timeout=90000); page.wait_for_timeout(600)
    page.click('text=LEVEL SELECT'); page.wait_for_timeout(150)
    check('a fresh player gets all five floors and the three difficulties, on Regular', page.locator('#ov [data-a=level]').count() == 5 and page.inner_text('#ov .tabs').split() == ['DECAF', 'REGULAR', 'ESPRESSO']
          and page.inner_text('#ov [aria-pressed=true]') == 'REGULAR', page.inner_text('#ov').replace('\n', ' | '))
    page.click('text=ESPRESSO'); page.wait_for_timeout(150); page.click('text=SERVER HALL'); page.wait_for_timeout(300)
    check('Espresso and Server Hall: Level 2 starts on Espresso', js(page, 'c.level.def.id') == 'e1m2' and js(page, 'c.level.diff') == 2 and js(page, 'c.state') == 'play')
    page.keyboard.press('KeyP'); page.wait_for_timeout(100); page.click('text=QUIT TO TITLE'); page.wait_for_timeout(200); page.click('text=LEVEL SELECT'); page.wait_for_timeout(150)
    check('the level select remembers the difficulty, and BACK goes to the title', page.inner_text('#ov [aria-pressed=true]') == 'ESPRESSO' and (page.click('text=BACK') or True) and 'NEW GAME' in page.inner_text('#ov'))
    page.click('text=NEW GAME'); page.wait_for_timeout(150); page.click('text=DECAF'); page.wait_for_timeout(300)
    check('NEW GAME: pick a difficulty and Level 1 starts', js(page, 'c.level.def.id') == 'e1m1' and js(page, 'c.level.diff') == 0 and js(page, 'c.state') == 'play')
    check('desktop console clean', not errs, errs[:4])
    page.close()

    # phone, landscape, touch
    ctx = b.new_context(viewport={'width': 844, 'height': 390}, device_scale_factor=2, is_mobile=True, has_touch=True)
    page = ctx.new_page(); errs = watch(page)
    page.goto(URL)
    page.wait_for_function('() => window.__cc', timeout=90000); page.wait_for_timeout(1200)
    page.tap('text=LEVEL SELECT'); page.wait_for_timeout(150); page.tap('text=REGULAR'); page.wait_for_timeout(200)
    page.screenshot(path=f'{out}/12-phone-floors.png')
    page.tap('text=SERVER HALL'); page.wait_for_timeout(300)
    check('phone: level select into Level 2', js(page, 'c.level.def.id') == 'e1m2' and js(page, 'c.state') == 'play')
    check('touch: auto-fire off by default', js(page, 'c.player.autoFire') is False)
    page.tap('#b-auto'); page.wait_for_timeout(100)
    check('touch: AUTO turns auto-fire on', js(page, 'c.player.autoFire') is True)
    clear(page); js(page, 'c.freeze(false)'); js(page, 'c.player.hp = 100')
    js(page, 'c.tp(8.0, 30.5, a)', EAST); js(page, 'c.player.pitch = 0.0')
    js(page, "(() => { const e = c.enemies.spawn('popup', 16.5, 30.5, 0); c.enemies.total++; window.__pu = e; })()")
    for _ in range(4):                      # up to 6 s: a hit Pop-up sometimes flinches back under its hatch (30%)
        js(page, 'c.sim(1.5)')
        if not js(page, 'window.__pu.alive'): break
    check('phone: auto-fire takes out a Pop-up when it rises', not js(page, 'window.__pu.alive'), js(page, 'window.__pu.state'))
    js(page, 'c.tp(7.0, 33.0, -0.6)'); js(page, 'c.freeze(false)'); page.wait_for_timeout(1200)
    page.screenshot(path=f'{out}/13-phone-hall.png')
    check('phone console clean', not errs, errs[:4])
    b.close()
srv.shutdown()
print('\nRESULT', 'OK' if not fails else 'FAILED: ' + ', '.join(fails))
sys.exit(1 if fails else 0)
