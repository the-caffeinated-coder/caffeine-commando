#!/usr/bin/env python3
"""Level 3 (Cooling Plant) checks. Serves web/ locally, plays the level in headless Chrome
(software WebGL), fast-forwards game time through the #debug hook and saves screenshots.
usage: level3.py [outdir] [chrome-path]"""
import sys, os, threading, functools, http.server, socketserver, math
from playwright.sync_api import sync_playwright

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'web')
out = sys.argv[1] if len(sys.argv) > 1 else 'level3-out'; os.makedirs(out, exist_ok=True)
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
    js(page, 'c.startLevel(2, a[0], a[1])', [diff, kit]); page.wait_for_timeout(100)
def door(page, kind): return js(page, f"Math.max(...c.level.doors.filter(d => d.type === '{kind}').map(d => d.rise))")
def clear(page): js(page, 'c.enemies.list.forEach(e => { e.alive = false; e.state = "dead"; })')
def leak(page, x, z, k=0, awake=False):     # a test Memory Leak, as window.__lk
    js(page, f"(() => {{ const e = c.enemies.spawn('leak', {x}, {z}, 0); c.enemies._grow(e, {k}); e.awake = {str(awake).lower()}; if (e.awake) e.state = 'chase'; c.enemies.total++; window.__lk = e; }})()")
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
    items: L.items.filter(i => !at(i.x, i.z) && !'Mmd'.includes(i.k)).map(i => i.k + '@' + i.x + ',' + i.z),
    spawns: L.def.things.filter(t => 'gGqwWXoOQlLJ'.includes(t[0]) && !at(t[1], t[2])).map(t => t[0] + '@' + t[1] + ',' + t[2]),
    secrets: L.cells.filter(c => c.secretArea && !seen[c.z * W + c.x]).length,
    control: at(41.5, 25.5), badge: L.items.filter(i => i.k === 'y').every(i => at(i.x, i.z)) };
}"""

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=chrome, args=ARGS)
    page = b.new_page(viewport={'width': 1280, 'height': 720}); errs = watch(page)
    page.goto(URL); page.wait_for_function('() => window.__cc', timeout=90000); page.wait_for_timeout(1200)
    start(page, 0); d0 = js(page, 'c.enemies.total'); start(page, 2); d2 = js(page, 'c.enemies.total'); start(page, 1); d1 = js(page, 'c.enemies.total')
    check('bug counts: Decaf 26, Regular 35, Espresso 50 (Memory Leaks taken out 12-12)', (d0, d1, d2) == (26, 35, 50), f'{d0} / {d1} / {d2}')
    check('level 3 is the Cooling Plant', js(page, 'c.level.def.name') == 'COOLING PLANT')
    check('no Memory Leaks placed', js(page, "c.enemies.list.filter(e => e.type === 'leak').length") == 0)
    page.screenshot(path=f'{out}/01-arrival.png')
    # key logic: what the player can reach with which doors open
    locked = page.evaluate(REACH, ['D', 'S', 'A', 'a'])
    check('without the yellow badge the exit and the control room are out of reach', not locked['exit'] and not locked['control'])
    check('the yellow badge is reachable without it', locked['badge'])
    full = page.evaluate(REACH, ['D', 'Y', 'S', 'A', 'a'])
    check('with every door open: the exit is reachable', full['exit'])
    check('every pickup is reachable', not full['items'], full['items'][:6])
    check('every bug is reachable', not full['spawns'], full['spawns'][:6])
    check('all three secret areas are reachable', full['secrets'] == 0 and js(page, 'c.level.secretAreas.length') == 3, f"{js(page, 'c.level.secretAreas.length')} areas")
    js(page, 'c.freeze(true)')
    # lift -> locker room; the hall's stairs up to the catwalk, and onto a chiller
    hold(page, 'KeyW', 1.4)
    check('the lift door opens into the locker room', js(page, 'c.player.z') < 48.5, f"z {js(page, 'c.player.z'):.1f}")
    js(page, 'c.tp(48.9, 46.0, a)', NORTH); hold(page, 'KeyW', 1.8)
    check('the steel stairs climb to the 2.8 m catwalk', abs(js(page, 'c.player.y') - 2.8) < 0.02, f"y {js(page, 'c.player.y'):.2f} z {js(page, 'c.player.z'):.1f}")
    js(page, 'c.tp(29.5, 31.8, a)', SOUTH); hold(page, 'KeyW', 0.5)
    check('from the catwalk you can step onto a chiller (2.6 m)', abs(js(page, 'c.player.y') - 2.6) < 0.02 and js(page, 'c.player.z') > 33.0, f"y {js(page, 'c.player.y'):.2f} z {js(page, 'c.player.z'):.1f}")
    js(page, 'c.tp(34.5, 32.0, a)', SOUTH); js(page, 'c.player.pitch = -0.35'); page.wait_for_timeout(300)
    page.screenshot(path=f'{out}/02-catwalk.png')
    js(page, 'c.tp(34.5, 31.7, a)', SOUTH); hold(page, 'KeyW', 0.4); js(page, 'c.sim(0.8)')
    check('you can drop off the catwalk to the floor', js(page, 'c.player.y') < 0.05, f"y {js(page, 'c.player.y'):.2f}")
    # the stairwell from water treatment ends in a 0.7 m drop onto the catwalk: one way
    js(page, 'c.tp(31.5, 27.0, a)', SOUTH); hold(page, 'KeyW', 0.75); js(page, 'c.sim(0.6)')
    check('the stairwell drops you onto the catwalk', abs(js(page, 'c.player.y') - 2.8) < 0.02 and js(page, 'c.player.z') > 30.6, f"y {js(page, 'c.player.y'):.2f} z {js(page, 'c.player.z'):.1f}")
    hold(page, 'KeyW', 0.1); js(page, 'c.tp(31.5, 31.8, a)', NORTH); hold(page, 'KeyW', 1.0)
    check('and there is no climbing back up', js(page, 'c.player.z') > 30.6 and abs(js(page, 'c.player.y') - 2.8) < 0.02, f"z {js(page, 'c.player.z'):.2f}")
    # the control room's windows: you can see in, not walk in
    check('the control room windows can be seen through', js(page, 'c.level.sight(41.5, 4.4, 31.6, 41.5, 3.8, 26.0)'))
    js(page, 'c.tp(41.5, 31.8, a)', NORTH); hold(page, 'KeyW', 0.8)
    check('but not walked through', js(page, 'c.player.z') > 30.6, f"z {js(page, 'c.player.z'):.2f}")
    # hot coolant: it hurts, with a warning
    js(page, 'c.player.hp = 100'); js(page, 'c.tp(12.0, 43.6, a)', NORTH); hold(page, 'KeyW', 0.25); js(page, 'c.sim(1.4)')
    msgs = page.inner_text('#h-msgs')
    check('the coolant channel is 0.3 m down', abs(js(page, 'c.player.y') + 0.3) < 0.02, f"y {js(page, 'c.player.y'):.2f}")
    check('standing in hot coolant hurts, about 8 a second on Regular', 8 <= 100 - js(page, 'c.player.hp') <= 16 and 'HOT COOLANT!' in msgs, (js(page, 'c.player.hp'), msgs.replace('\n', ' | ')[:60]))
    page.screenshot(path=f'{out}/03-coolant.png')
    js(page, 'c.player.hp = 100'); js(page, 'c.tp(14.5, 43.6, a)', NORTH); hold(page, 'KeyW', 1.0)
    check('the grated bridge crosses it safely', js(page, 'c.player.hp') == 100 and js(page, 'c.player.z') < 38.9, (js(page, 'c.player.hp'), round(js(page, 'c.player.z'), 2)))
    # The Grinder: on its plinth in the coolant, springs the pump-room closets
    js(page, 'c.tp(7.0, 43.5, a)', NORTH); hold(page, 'KeyW', 0.45); js(page, 'c.sim(0.8)')
    check('The Grinder is on a plinth you can wade to', js(page, 'c.player.owned.grinder') and js(page, 'c.player.weapon') == 'grinder')
    check('taking it opens the pump-room closets', door(page, 'A') > 1.0, door(page, 'A'))
    page.screenshot(path=f'{out}/04-grinder.png')
    # yellow door: locked, then the badge (and its ambush), then open
    js(page, 'c.tp(45.5, 31.9, a)', NORTH); hold(page, 'KeyW', 0.8)
    msgs = page.inner_text('#h-msgs')
    check('the yellow door is locked without the badge', js(page, 'c.player.z') > 30.6 and 'YELLOW ACCESS BADGE REQUIRED' in msgs, msgs.replace('\n', ' | ')[:80])
    js(page, 'c.tp(44.0, 6.5, a)', NORTH); hold(page, 'KeyW', 0.4); js(page, 'c.sim(0.8)')
    check('yellow badge picked up', js(page, "c.player.badges.has('yellow')"))
    check('taking it opens the treatment closets', door(page, 'a') > 1.5, door(page, 'a'))
    page.screenshot(path=f'{out}/05-coolant-leak.png')
    js(page, 'c.tp(45.5, 31.9, a)', NORTH); hold(page, 'KeyW', 1.4)
    check('the yellow door opens with the badge', js(page, 'c.player.z') < 29.4, f"z {js(page, 'c.player.z'):.2f}")
    # secrets: two cracked walls and the slot behind the west tower
    js(page, 'c.tp(57.5, 40.6, a)', NORTH); hold(page, 'KeyW', 1.8)
    s1 = js(page, 'c.level.secretsFound')
    js(page, 'c.tp(23.5, 31.6, a)', NORTH); hold(page, 'KeyW', 1.8)
    s2 = js(page, 'c.level.secretsFound')
    js(page, 'c.tp(3.5, 9.6, a)', NORTH); hold(page, 'KeyW', 1.1); js(page, 'c.tp(c.player.x, c.player.z, a)', WEST); hold(page, 'KeyW', 0.5)
    s3 = js(page, 'c.level.secretsFound')
    check('the cracked walls and the tower slot are the three secrets', (s1, s2, s3) == (1, 2, 3), (s1, s2, s3))
    page.screenshot(path=f'{out}/06-tower-slot.png')

    # the Memory Leak
    start(page, 1); clear(page); js(page, 'c.freeze(true)'); js(page, 'c.player.hp = 100')
    js(page, 'c.tp(35.0, 49.0, a)', NORTH); js(page, 'c.player.pitch = -0.1')
    for x, k in ((31.5, 0), (35.0, 0.5), (38.5, 1)): leak(page, x, 45.0, k)
    page.wait_for_timeout(400); page.screenshot(path=f'{out}/07-leak-sizes.png')
    clear(page)
    leak(page, 35.0, 38.5, 0, True); js(page, 'window.__lk.spitCd = 99')
    h0, s0 = js(page, 'window.__lk.hp'), js(page, 'window.__lk.m.scale.x')
    js(page, 'c.tp(35.0, 49.0, a)', NORTH); js(page, 'c.freeze(false)'); js(page, 'c.player.hp = 9999')
    js(page, 'c.sim(10.5)'); js(page, 'window.__lk.spitCd = 99')
    k1, h1, s1 = js(page, 'window.__lk.k'), js(page, 'window.__lk.hp'), js(page, 'window.__lk.m.scale.x')
    check('a new Memory Leak has 8 HP', h0 == 8, h0)
    check('awake, it grows: bigger and tougher after 10 s', 0.2 < k1 < 0.3 and h1 > 14 and s1 > s0 + 0.15, (round(k1, 3), round(h1, 1), round(s0, 2), round(s1, 2)))
    js(page, 'window.__lk.hp = 3'); js(page, 'c.sim(4.0)')
    check('growing heals it', js(page, 'window.__lk.hp') > 5, js(page, 'window.__lk.hp'))
    check('it reaches you and engulfs you', js(page, 'c.player.hp') < 9999 and js(page, "c.enemies.list.filter(e => e.type === 'leak' && e.alive).length") == 1, js(page, 'c.player.hp'))
    # its lobbed glob
    clear(page); js(page, 'c.player.hp = 100'); js(page, 'c.tp(35.0, 47.0, a)', NORTH)
    leak(page, 35.0, 38.0, 0.5, True); js(page, 'window.__lk.spitCd = 0'); js(page, 'window.__lk.atkCd = 99')
    seen_spit = False
    for i in range(24):
        js(page, 'c.sim(0.05)')
        if js(page, 'window.__lk.state') == 'spit' and not seen_spit: seen_spit = True; js(page, 'c.sim(0.4)'); page.wait_for_timeout(120); page.screenshot(path=f'{out}/08-leak-glob.png')
    js(page, 'c.sim(1.2)')
    check('it lobs a glob at you from range', seen_spit and js(page, "c.enemies.bolts.some(b => b.kind === 'glob')"))
    check('the glob hurts', js(page, 'c.player.hp') < 100, js(page, 'c.player.hp'))
    # killing a full-grown one with The Grinder
    clear(page); js(page, 'c.freeze(true)'); js(page, "c.player.giveWeapon('grinder')"); js(page, 'c.player.ammo.grounds = 200'); js(page, 'c.sim(0.5)')
    js(page, 'c.tp(35.0, 46.0, a)', NORTH); leak(page, 35.0, 40.5, 1, True)
    js(page, 'c.player.pitch = Math.atan2(window.__lk.T.hitY - 1.6, 5.5)')
    check('a full-grown leak has 40 HP', js(page, 'window.__lk.hp') == 40)
    k0 = js(page, 'c.enemies.kills'); hold(page, 'Space', 3.0)
    check('The Grinder brings a full-grown leak down in three seconds', js(page, 'c.enemies.kills') == k0 + 1)
    js(page, 'c.sim(0.6)'); page.screenshot(path=f'{out}/09-leak-dead.png')
    # load: the hall and the yard
    start(page, 1); js(page, 'c.tp(46.0, 48.0, 0.75)'); js(page, 'c.player.pitch = 0.0')
    js(page, 'c.enemies.list.forEach(e => { if (e.x > 21 && e.z > 30) { e.awake = true; if (e.type !== "popup") e.state = "chase"; } })'); js(page, 'c.sim(0.8)'); page.wait_for_timeout(1500)
    info = js(page, 'c.info()')
    check('draw calls stay low in the chiller hall', info['calls'] < 130, info)
    page.screenshot(path=f'{out}/10-hall-fight.png')
    js(page, 'c.freeze(true)'); js(page, 'c.player.hp = 100'); js(page, 'c.tp(26.5, 25.0, 0.55)'); js(page, 'c.player.pitch = 0.08'); page.wait_for_timeout(1200)
    info = js(page, 'c.info()')
    check('draw calls stay low in the yard', info['calls'] < 130, info)
    page.screenshot(path=f'{out}/11-yard.png')
    # control room and exit
    js(page, 'c.tp(38.0, 25.0, -2.3)'); page.wait_for_timeout(300); page.screenshot(path=f'{out}/12-control.png')
    js(page, 'c.tp(56.5, 6.4, a)', NORTH); hold(page, 'KeyW', 1.2); page.wait_for_timeout(2200)
    check('the exit lift ends the level with a score screen', js(page, 'c.state') == 'tally' and 'COOLING PLANT' in page.inner_text('#ov'))
    page.screenshot(path=f'{out}/13-tally.png')
    page.click('text=CONTINUE'); page.wait_for_timeout(300)
    check('continue goes on to Level 4, the Network Core', js(page, 'c.state') == 'play' and js(page, 'c.level.def.id') == 'e1m4')
    # Level 2 -> Level 3 carries health, weapons and ammo; a restart goes back to them
    js(page, 'c.startLevel(1, 1)'); js(page, 'c.freeze(true)'); js(page, "c.player.giveWeapon('grinder')"); js(page, 'c.player.ammo.grounds = 77'); js(page, 'c.player.hp = 58')
    js(page, 'c.tp(5.4, 6.5, a)', WEST); hold(page, 'KeyW', 1.2); page.wait_for_timeout(2200)
    page.click('text=CONTINUE'); page.wait_for_timeout(300)
    check('Level 2 continues into Level 3 with your kit', js(page, 'c.level.def.id') == 'e1m3' and js(page, 'c.player.owned.grinder') and js(page, 'c.player.ammo.grounds') == 77 and js(page, 'c.player.hp') == 58,
          (js(page, 'c.level.def.id'), js(page, 'c.player.ammo.grounds'), js(page, 'c.player.hp')))
    js(page, 'c.player.ammo.grounds = 2'); js(page, 'c.player.hp = 9'); page.keyboard.press('KeyP'); page.wait_for_timeout(150)
    page.click('text=RESTART LEVEL'); page.wait_for_timeout(200)
    check('restart puts back what you brought in', js(page, 'c.player.ammo.grounds') == 77 and js(page, 'c.player.hp') == 58)
    # floor select once Level 3 has been reached
    page.keyboard.press('KeyP'); page.wait_for_timeout(100); page.click('text=QUIT TO TITLE'); page.wait_for_timeout(200)
    page.click('text=NEW GAME'); page.wait_for_timeout(150); page.click('text=REGULAR'); page.wait_for_timeout(200)
    ov = page.inner_text('#ov')
    check('after reaching it, the floor list offers Level 3', 'WHICH FLOOR?' in ov and 'COOLING PLANT' in ov, ov.replace('\n', ' | ')[:120])
    page.screenshot(path=f'{out}/14-floors.png')
    page.click('text=COOLING PLANT'); page.wait_for_timeout(300)
    check('picking it starts Level 3 with the Single Shot', js(page, 'c.level.def.id') == 'e1m3' and js(page, 'c.state') == 'play' and not js(page, 'c.player.owned.press'))
    check('desktop console clean', not errs, errs[:4])
    page.close()

    # tablet / phone, landscape, touch
    ctx = b.new_context(viewport={'width': 1024, 'height': 600}, device_scale_factor=2, is_mobile=True, has_touch=True)
    page = ctx.new_page(); errs = watch(page)
    page.goto(URL); page.evaluate("localStorage.setItem('cc.reached', '2')"); page.reload()
    page.wait_for_function('() => window.__cc', timeout=90000); page.wait_for_timeout(1200)
    page.tap('text=NEW GAME'); page.wait_for_timeout(150); page.tap('text=REGULAR'); page.wait_for_timeout(200)
    page.screenshot(path=f'{out}/15-tablet-floors.png')
    page.tap('text=COOLING PLANT'); page.wait_for_timeout(300)
    check('tablet: floor list into Level 3', js(page, 'c.level.def.id') == 'e1m3' and js(page, 'c.state') == 'play')
    check('touch: auto-fire off by default', js(page, 'c.player.autoFire') is False)
    page.tap('#b-auto'); page.wait_for_timeout(100)
    check('touch: AUTO turns auto-fire on', js(page, 'c.player.autoFire') is True)
    clear(page); js(page, 'c.freeze(false)'); js(page, 'c.player.hp = 100')
    js(page, 'c.tp(35.0, 48.0, a)', NORTH); js(page, 'c.player.pitch = 0.0')
    leak(page, 35.0, 42.0, 0.2, True); js(page, 'window.__lk.spitCd = 99')
    js(page, 'c.sim(4.0)')
    check('tablet: auto-fire takes out a Memory Leak', not js(page, 'window.__lk.alive'), (js(page, 'window.__lk.hp'), js(page, 'window.__lk.state')))
    js(page, 'c.tp(12.0, 47.0, 0.3)'); js(page, 'c.freeze(true)'); page.wait_for_timeout(1200)
    page.screenshot(path=f'{out}/16-tablet-pumps.png')
    check('tablet console clean', not errs, errs[:4])
    b.close()
srv.shutdown()
print('\nRESULT', 'OK' if not fails else 'FAILED: ' + ', '.join(fails))
sys.exit(1 if fails else 0)
