#!/usr/bin/env python3
"""Level 1 (Loading Dock) checks. Serves web/ locally, plays the level in headless Chrome
(software WebGL), fast-forwards game time through the #debug hook and saves screenshots.
usage: level1.py [outdir] [chrome-path]"""
import sys, os, threading, functools, http.server, socketserver, math
from playwright.sync_api import sync_playwright

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'web')
out = sys.argv[1] if len(sys.argv) > 1 else 'level1-out'; os.makedirs(out, exist_ok=True)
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
def start(page, diff):
    js(page, 'c.startLevel(0, a)', diff); page.wait_for_timeout(100)
NORTH, WEST, EAST, SOUTH = 0, math.pi / 2, -math.pi / 2, math.pi

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=chrome, args=ARGS)
    page = b.new_page(viewport={'width': 1280, 'height': 720}); errs = watch(page)
    page.goto(URL); page.wait_for_function('() => window.__cc', timeout=60000); page.wait_for_timeout(1200)
    check('boots to the title', js(page, 'c.state') == 'title')
    page.screenshot(path=f'{out}/01-title.png')
    page.click('text=NEW GAME'); page.wait_for_timeout(200)
    page.screenshot(path=f'{out}/02-difficulty.png')
    page.click('text=REGULAR'); page.wait_for_timeout(500)
    check('Regular starts with 19 bugs (thinned 12-12)', js(page, 'c.state') == 'play' and js(page, 'c.enemies.total') == 19, js(page, 'c.enemies.total'))
    page.screenshot(path=f'{out}/03-start.png')
    start(page, 0); d0 = js(page, 'c.enemies.total'); start(page, 2); d2 = js(page, 'c.enemies.total'); start(page, 1)
    check('Decaf 12, Espresso 22', d0 == 12 and d2 == 22, f'{d0} / {d2}')
    js(page, 'c.freeze(true)')
    # movement, walls, the start door
    z0 = js(page, 'c.player.z'); hold(page, 'KeyW', 0.5)
    check('W walks forward', js(page, 'c.player.z') < z0 - 2, f"{z0:.1f} -> {js(page, 'c.player.z'):.1f}")
    hold(page, 'KeyW', 1.5)
    check('start door opens and lets you through', js(page, "c.level.doors.find(d => d.cells[0].z === 35).rise") > 1.5 and js(page, 'c.player.z') < 34.5, f"z {js(page, 'c.player.z'):.1f}")
    js(page, 'c.tp(6.5, 37.5, a)', WEST); hold(page, 'KeyW', 1.0)
    check('walls stop you', js(page, 'c.player.x') > 4.3, f"x {js(page, 'c.player.x'):.2f}")
    # height: stairs up to the dock platform, ledge blocks elsewhere
    js(page, 'c.tp(21.5, 18.5, a)', NORTH); hold(page, 'KeyW', 1.4)
    check('stairs climb to the platform (1.2 m)', abs(js(page, 'c.player.y') - 1.2) < 0.05 and js(page, 'c.player.z') < 12.9, f"y {js(page, 'c.player.y'):.2f}")
    js(page, 'c.tp(14.5, 15.5, a)', NORTH); hold(page, 'KeyW', 1.0)
    check('the 1.2 m dock edge blocks you', js(page, 'c.player.y') < 0.01 and js(page, 'c.player.z') > 12.9, f"z {js(page, 'c.player.z'):.2f}")
    js(page, 'c.tp(17.5, 11.0, a)', SOUTH); hold(page, 'KeyW', 0.8)
    check('you can drop off the platform', js(page, 'c.player.y') < 0.05, f"y {js(page, 'c.player.y'):.2f}")
    # red door: locked, badge, open
    js(page, 'c.tp(31.5, 9.5, a)', NORTH); hold(page, 'KeyW', 0.8)
    msgs = page.inner_text('#h-msgs')
    check('red door is locked without the badge', js(page, 'c.player.z') > 7.6 and 'RED ACCESS BADGE REQUIRED' in msgs, msgs.replace('\n', ' | ')[:80])
    js(page, 'c.tp(6.5, 9.5, a)', WEST); hold(page, 'KeyW', 0.4)
    check('red badge picked up', js(page, "c.player.badges.has('red')"))
    js(page, 'c.tp(31.5, 9.5, a)', NORTH); hold(page, 'KeyW', 1.6)
    check('red door opens with the badge', js(page, 'c.player.z') < 7.0, f"z {js(page, 'c.player.z'):.2f}")
    # French Press + ambush closet
    js(page, 'c.tp(47.5, 20.4, a)', NORTH); hold(page, 'KeyW', 0.4)
    check('French Press picked up and equipped', js(page, 'c.player.owned.press') and js(page, "c.player.ammo.beans") >= 8)
    js(page, 'c.sim(0.6)')
    check('taking it springs the ambush closet', js(page, "c.level.doors.find(d => d.type === 'A').rise") > 1.0)
    page.screenshot(path=f'{out}/04-office-ambush.png')
    # secret: push the cracked wall
    js(page, 'c.tp(4.6, 19.5, a)', WEST); hold(page, 'KeyW', 1.4)
    check('secret wall opens when pushed', js(page, "c.level.doors.find(d => d.type === 'S').rise") > 1.0)
    hold(page, 'KeyW', 0.8)
    check('secret area counted', js(page, 'c.level.secretsFound') == 1)
    # combat
    js(page, 'c.enemies.list.forEach(e => { if (e.alive) { e.alive = false; } })')
    js(page, 'c.tp(24.5, 23.5, a)', NORTH)
    js(page, "(() => { const e = c.enemies.spawn('glitch', 24.5, 19.5, 0); e.awake = true; e.state = 'chase'; c.enemies.total++; c.player.pitch = Math.atan2(0.22 - 1.6, 4); })()")
    page.keyboard.press('Digit1'); js(page, 'c.sim(0.5)')
    k0 = js(page, 'c.enemies.kills'); hold(page, 'Space', 1.0)
    check('Single Shot kills a Glitch in two hits', js(page, 'c.enemies.kills') == k0 + 1)
    js(page, "(() => { const e = c.enemies.spawn('glitch', 24.5, 21.0, 0); e.awake = true; c.enemies.total++; c.player.pitch = Math.atan2(0.22 - 1.6, 2.5); })()")
    page.keyboard.press('Digit2'); js(page, 'c.sim(0.5)')
    b0 = js(page, 'c.player.ammo.beans'); k0 = js(page, 'c.enemies.kills'); page.keyboard.down('Space'); js(page, 'c.sim(0.1)'); page.keyboard.up('Space'); js(page, 'c.sim(0.2)')
    check('French Press one-shots a Glitch and uses a bean', js(page, 'c.enemies.kills') == k0 + 1 and js(page, 'c.player.ammo.beans') == b0 - 1)
    page.screenshot(path=f'{out}/05-press.png')
    # waking: idle until seen or heard
    js(page, 'c.freeze(false)')
    js(page, 'c.tp(30.5, 24.5, a)', SOUTH)
    js(page, "(() => { const e = c.enemies.spawn('glitch', 30.5, 14.5, 0); c.enemies.total++; window.__idle = e; })()")
    js(page, 'c.sim(1.0)')
    check('an idle bug stays put while you are behind it and quiet', js(page, '!window.__idle.awake') and abs(js(page, 'window.__idle.z') - 14.5) < 0.01)
    page.keyboard.press('Digit1'); js(page, 'c.sim(0.4)'); hold(page, 'Space', 0.1); js(page, 'c.sim(0.6)')
    check('a gunshot wakes it and it comes for you', js(page, 'window.__idle.awake') and js(page, 'window.__idle.z') > 15.5, f"z {js(page, 'window.__idle.z'):.1f}")
    # crawler leap
    js(page, 'c.enemies.list.forEach(e => { e.alive = false; })'); js(page, 'c.player.hp = 100')
    js(page, 'c.tp(24.5, 23.5, a)', NORTH)
    js(page, "(() => { const e = c.enemies.spawn('crawler', 24.5, 16.5, 0); e.awake = true; e.state = 'chase'; e.leapCd = 0.1; c.enemies.total++; window.__cr = e; })()")
    states = set()
    for i in range(30):
        js(page, 'c.sim(0.1)'); states.add(js(page, 'window.__cr.state'))
        if js(page, 'window.__cr.state') == 'aim' and not os.path.exists(f'{out}/06-crawler-aim.png'): page.screenshot(path=f'{out}/06-crawler-aim.png')
    check('Crawler aims, leaps, lands', {'aim', 'leap', 'recover'} <= states, sorted(states))
    check('the landing hurts', js(page, 'c.player.hp') < 100, js(page, 'c.player.hp'))
    js(page, 'window.__cr.alive = false')
    # load in the big hall
    start(page, 1); js(page, 'c.tp(8.5, 24.0, -0.5)'); js(page, 'c.player.pitch = 0.05')
    js(page, 'c.enemies.list.forEach(e => { if (e.y < 0.5 && e.z > 13) { e.awake = true; e.state = "chase"; } })'); js(page, 'c.sim(0.7)'); page.wait_for_timeout(1500)
    info = js(page, 'c.info()')
    check('draw calls stay low in the hall', info['calls'] < 120, info)
    page.screenshot(path=f'{out}/07-hall-fight.png')
    # exit and score screen
    js(page, 'c.player.hp = 100'); js(page, 'c.freeze(true)'); js(page, 'c.tp(45.5, 3.5, a)', EAST); hold(page, 'KeyW', 1.2)
    page.wait_for_timeout(2200)
    check('the lift ends the level with a score screen', js(page, 'c.state') == 'tally' and 'KILLS' in page.inner_text('#ov'))
    page.screenshot(path=f'{out}/08-tally.png')
    page.click('text=CONTINUE'); page.wait_for_timeout(300)
    check('continue goes on to Level 2, the Server Hall', js(page, 'c.state') == 'play' and js(page, 'c.level.def.id') == 'e1m2')
    # death and retry
    start(page, 1); js(page, 'c.freeze(false)'); js(page, 'c.player.hp = 1')
    js(page, "(() => { const p = c.player; const e = c.enemies.spawn('glitch', p.x, p.z - 0.6, 0); e.awake = true; })()")
    js(page, 'c.sim(1.0)'); page.wait_for_timeout(1500)
    check('death shows OUT OF COFFEE', js(page, 'c.state') == 'dead' and 'OUT OF COFFEE' in page.inner_text('#ov'))
    page.screenshot(path=f'{out}/09-dead.png')
    page.click('text=TRY AGAIN'); page.wait_for_timeout(200)
    check('try again restarts the level', js(page, 'c.state') == 'play' and js(page, 'c.player.hp') == 100)
    # 12-12: bugs at 0.65 of their old speed; items taken from 1.4 m; the French Press fires every 0.65 s
    check('bugs move at 0.65 of their old speed', abs(js(page, "c.enemies.list.find(e => e.type === 'glitch').T.speed") - 3.5 * 0.65) < 1e-6)
    check('the French Press fires every 0.65 s (was 0.95)', abs(page.evaluate("import('./js/player.js').then(m => m.WEAPONS.press.rate)") - 0.65) < 1e-9)
    r = js(page, """(() => { const L = c.level;
      for (const it of c.things.items) { if (it.deco || !'hHb'.includes(it.k)) continue;
        for (const [dx, dz] of [[1.3, 0], [-1.3, 0], [0, 1.3], [0, -1.3]]) { const cl = L.at(it.x + dx, it.z + dz);
          if (cl.k === L.at(it.x, it.z).k && Math.abs(cl.floor - it.y) < 0.01 && L._vis(it.x + dx, it.z + dz, it.x, it.z)) {
            c.player.hp = 50; c.player.ammo.beans = 0; c.tp(it.x + dx, it.z + dz); window.__it = it; return [it.k, dx, dz]; } } } return null; })()""")
    js(page, 'c.sim(0.1)')
    check('an item 1.3 m away is picked up', r is not None and not js(page, 'c.things.items.includes(window.__it)'), r)
    page.keyboard.press('KeyP'); page.wait_for_timeout(150)
    check('P pauses', js(page, 'c.state') == 'pause')
    check('desktop console clean', not errs, errs[:4])
    page.close()

    # phone, landscape, touch
    ctx = b.new_context(viewport={'width': 844, 'height': 390}, device_scale_factor=2, is_mobile=True, has_touch=True)
    page = ctx.new_page(); errs = watch(page)
    page.goto(URL); page.wait_for_function('() => window.__cc', timeout=60000); page.wait_for_timeout(1200)
    page.screenshot(path=f'{out}/10-phone-title.png')
    page.tap('text=NEW GAME'); page.wait_for_timeout(150); page.tap('text=REGULAR'); page.wait_for_timeout(300)
    check('phone: tap through the menus', js(page, 'c.state') == 'play')
    check('phone: auto-fire off by default, FIRE button shown', js(page, 'c.player.autoFire') is False and page.is_visible('#h-fire'))
    js(page, 'c.freeze(true)')
    cdp = ctx.new_cdp_session(page)
    def touch(kind, pts): cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, x, y in pts]})
    z0 = js(page, 'c.player.z')
    touch('touchStart', [(0, 140, 260)]); touch('touchMove', [(0, 140, 200)]); js(page, 'c.sim(0.4)'); touch('touchEnd', [])
    check('phone: left stick walks', js(page, 'c.player.z') < z0 - 1.2, f"{z0:.1f} -> {js(page, 'c.player.z'):.1f}")
    y0 = js(page, 'c.player.yaw')
    touch('touchStart', [(1, 600, 200)])
    for i in range(1, 9): touch('touchMove', [(1, 600 + i * 10, 200)])
    touch('touchEnd', []); js(page, 'c.sim(0.05)')
    check('phone: right thumb turns', js(page, 'c.player.yaw') < y0 - 0.2)
    # manual fire: nothing fires until FIRE is held; holding it fires, letting go stops, dragging it aims
    js(page, "(() => { window.__shots = 0; const p = c.player, f = p.fire.bind(p); p.fire = (...a) => { window.__shots++; return f(...a); }; })()")
    js(page, 'c.tp(24.5, 23.5, 0.06)')
    js(page, "(() => { const e = c.enemies.spawn('glitch', 24.5, 18.5, 0); e.awake = true; c.enemies.total++; window.__t = e; })()")
    js(page, 'c.sim(1.0)')
    check('phone: no shots without a press, even with a bug in the sights', js(page, 'window.__shots') == 0 and js(page, 'window.__t.alive'), js(page, 'window.__shots'))
    fb = page.evaluate("(() => { const r = document.getElementById('h-fire').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()")
    touch('touchStart', [(2, fb[0], fb[1])]); js(page, 'c.sim(1.2)')
    check('phone: holding FIRE kills a bug on the floor (aim up/down is automatic)', js(page, 'window.__shots') >= 3 and not js(page, 'window.__t.alive'), js(page, 'window.__shots'))
    check('phone: the dying bug still shows its death frames', js(page, 'window.__t.m.visible'))
    js(page, 'c.freeze(false)'); js(page, 'c.sim(0.6)'); js(page, 'c.freeze(true)')
    check('phone: a dead bug leaves no corpse', not js(page, 'window.__t.m.visible'))
    y1 = js(page, 'c.player.yaw')
    for i in range(1, 7): touch('touchMove', [(2, fb[0] - i * 12, fb[1])])
    js(page, 'c.sim(0.05)')
    check('phone: dragging FIRE turns', js(page, 'c.player.yaw') > y1 + 0.2, f"{y1:.2f} -> {js(page, 'c.player.yaw'):.2f}")
    touch('touchEnd', []); js(page, 'window.__shots = 0'); js(page, 'c.sim(1.0)')
    check('phone: letting go of FIRE stops firing', js(page, 'window.__shots') == 0, js(page, 'window.__shots'))
    check('phone: shot tracers vanish once they land (no streaks left on the floor)', js(page, 'c.player.fx.tracers.every(t => !t.on && !t.m.visible)'), js(page, 'c.player.fx.tracers.filter(t => t.m.visible).length'))
    js(page, 'window.__shots = 0'); touch('touchStart', [(3, 600, 200)]); touch('touchEnd', []); js(page, 'c.sim(0.3)')
    check('phone: a quick tap on the look side does not fire', js(page, 'window.__shots') == 0, js(page, 'window.__shots'))
    touch('touchStart', [(4, 600, 120)])
    for i in range(1, 9): touch('touchMove', [(4, 600, 120 + i * 15)])
    touch('touchEnd', []); js(page, 'c.sim(0.05)')
    check('phone: dragging up or down does not tilt the view', abs(js(page, 'c.player.pitch') + 0.1) < 1e-6, js(page, 'c.player.pitch'))
    js(page, 'c.tp(21.5, 18.5, 0.0)')       # below the 1.2 m dock platform, a bug up on it
    js(page, "(() => { const e = c.enemies.spawn('glitch', 21.5, 10.5, 0); e.awake = true; c.enemies.total++; window.__t = e; })()")
    js(page, 'window.__shots = 0'); touch('touchStart', [(5, fb[0], fb[1])]); js(page, 'c.sim(1.5)'); touch('touchEnd', [])
    check('phone: FIRE also finds a bug above you', not js(page, 'window.__t.alive') and js(page, 'window.__t.y') > 1.1, (js(page, 'window.__shots'), js(page, 'window.__t.y')))
    page.tap('#b-auto'); page.wait_for_timeout(100)
    check('phone: AUTO turns auto-fire on and remembers it', js(page, 'c.player.autoFire') is True and page.evaluate("localStorage.getItem('cc.auto')") == '1')
    js(page, 'c.tp(24.5, 23.5, 0.08)'); js(page, 'c.player.pitch = 0.15')
    js(page, "(() => { const e = c.enemies.spawn('glitch', 24.5, 18.5, 0); e.awake = true; c.enemies.total++; window.__t = e; })()")
    js(page, 'c.sim(1.2)')
    check('phone: auto-fire with vertical auto-aim kills', js(page, '!window.__t.alive'))
    js(page, "c.player.giveWeapon('press')"); js(page, 'c.sim(0.5)')
    page.tap('#h-right'); js(page, 'c.sim(0.5)')
    check('phone: tapping the ammo panel switches weapon', js(page, 'c.player.weapon') == 'single')
    js(page, 'c.freeze(false)'); js(page, 'c.tp(8.5, 24.0, -0.5)'); page.wait_for_timeout(1200)
    page.screenshot(path=f'{out}/11-phone-hall.png')
    check('phone console clean', not errs, errs[:4])
    b.close()
srv.shutdown()
print('\nRESULT', 'OK' if not fails else 'FAILED: ' + ', '.join(fails))
sys.exit(1 if fails else 0)
