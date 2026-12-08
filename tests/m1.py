#!/usr/bin/env python3
"""Caffeine Commando M1 checks. Serves web/ locally, drives the game in headless Chrome
(software WebGL), fast-forwards game time through the #debug hook, and saves screenshots.
usage: m1.py [outdir] [chrome-path]"""
import sys, os, json, threading, functools, http.server, socketserver
from playwright.sync_api import sync_playwright

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'web')
out = sys.argv[1] if len(sys.argv) > 1 else 'm1-out'; os.makedirs(out, exist_ok=True)
chrome = sys.argv[2] if len(sys.argv) > 2 else '/usr/bin/google-chrome'
Handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=root)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
Handler = functools.partial(Quiet, directory=root)
srv = socketserver.TCPServer(('127.0.0.1', 0), Handler); port = srv.server_address[1]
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
def cc(page, expr): return page.evaluate('() => { const c = window.__cc; return ' + expr + '; }')
def ahead(page, kind, dist, lateral=0):
    return page.evaluate('''([k, d, l]) => { const c = window.__cc, p = c.player, fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw);
      const e = c.spawn(k, p.x + fx * d + fz * l, p.z + fz * d - fx * l); return c.enemies.list.length; }''', [kind, dist, lateral])

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=chrome, args=ARGS)
    # ---------------- desktop
    page = b.new_page(viewport={'width': 1280, 'height': 720}); errs = watch(page)
    page.goto(URL); page.wait_for_function('() => window.__cc', timeout=30000); page.wait_for_timeout(1500)
    check('boots to title', cc(page, 'c.state') == 'title')
    page.screenshot(path=f'{out}/1-title.png')
    page.mouse.click(640, 400); page.wait_for_timeout(300)
    check('click starts', cc(page, 'c.state') == 'play')
    page.evaluate('() => { const c = window.__cc; c.setDirector(false); c.setAuto(false); c.enemies.clear(); }')
    z0 = cc(page, 'c.player.z')
    page.keyboard.down('KeyW'); cc(page, 'c.sim(0.6)'); page.keyboard.up('KeyW')
    z1 = cc(page, 'c.player.z')
    check('W moves forward (-z)', z1 < z0 - 2.5, f'{z0:.2f} -> {z1:.2f}')
    page.keyboard.down('KeyD'); cc(page, 'c.sim(0.4)'); page.keyboard.up('KeyD')
    check('D strafes right (+x)', cc(page, 'c.player.x') > 1.5, f"x={cc(page, 'c.player.x'):.2f}")
    y0 = cc(page, 'c.player.yaw')
    page.mouse.move(640, 360); page.mouse.down(); page.mouse.move(700, 360, steps=6); page.mouse.up(); cc(page, 'c.sim(0.05)')
    check('mouse drag turns right', cc(page, 'c.player.yaw') < y0 - 0.1, f"{y0:.2f} -> {cc(page, 'c.player.yaw'):.2f}")
    page.evaluate('() => { const p = window.__cc.player; p.x = -4; p.z = 12.5; p.yaw = 0; p.pitch = 0; window.__cc.enemies.clear(); window.__cc.freeze(true); }')
    ahead(page, 'glitch', 4)
    page.evaluate('() => { const p = window.__cc.player; const e = window.__cc.enemies.list[0]; p.pitch = Math.atan2(0.2 - 1.62, Math.hypot(e.x - p.x, e.z - p.z)); }')
    page.keyboard.down('Space'); cc(page, 'c.sim(0.5)'); page.keyboard.up('Space')
    check('manual fire kills a Glitch', cc(page, 'c.player.kills') == 1 and cc(page, 'c.enemies.count') == 0)
    page.evaluate('() => window.__cc.freeze(false)')
    ahead(page, 'glitch', 0.5); cc(page, 'c.sim(1.5)')
    check('Glitch bites', cc(page, 'c.player.hp') < 100, f"hp {cc(page, 'c.player.hp')}")
    page.evaluate('() => { const c = window.__cc; c.enemies.clear(); c.player.hp = 100; const p = c.player; p.x = -4; p.z = 12.5; p.yaw = 0; p.pitch = 0; }')
    ahead(page, 'crawler', 7)
    page.evaluate('() => { const e = window.__cc.enemies.list[0]; e.leapCd = 0.2; }')
    states = set()
    for i in range(40):
        cc(page, 'c.sim(0.1)'); states.add(cc(page, "c.enemies.list[0] ? c.enemies.list[0].state : 'gone'"))
        if i == 6: page.screenshot(path=f'{out}/2-crawler-aim.png')
    check('Crawler aims, leaps and lands', {'aim', 'leap', 'recover'} <= states, sorted(states))
    check('Crawler landing hurts', cc(page, 'c.player.hp') < 100, f"hp {cc(page, 'c.player.hp')}")
    page.evaluate('() => { const c = window.__cc, p = c.player, e = c.enemies.list[0]; p.hp = 100; e.leapCd = 1e9; e.atkCd = 1e9; e.state = "stalk";'
                  'p.x = -4; p.z = 12.5; e.x = p.x; e.z = p.z - 5; e.h = 0.62; e.m.body.position.set(e.x, e.h, e.z); p.yaw = 0; p.pitch = Math.atan2(0.62 - 1.62, 5); c.freeze(true); }')
    page.keyboard.down('Space'); cc(page, 'c.sim(2.2)'); page.keyboard.up('Space'); page.evaluate('() => window.__cc.freeze(false)')
    check('Crawler takes 14 hits and dies', cc(page, 'c.enemies.count') == 0, f"left {cc(page, 'c.enemies.count')} kills {cc(page, 'c.player.kills')}")
    # director + load: spawn a full house, check draw calls
    page.evaluate('() => { const c = window.__cc; c.enemies.clear(); c.player.hp = 1e9; c.player.x = -4; c.player.z = 12.5; c.player.yaw = 0.5; c.player.pitch = -0.05; c.setDirector(true); }')
    cc(page, 'c.sim(45)')
    n = cc(page, 'c.enemies.count'); crawlers = cc(page, "c.enemies.countOf('crawler')")
    check('director spawns through doors', n >= 6 and crawlers >= 1, f'{n} enemies, {crawlers} crawlers')
    page.wait_for_timeout(1500)
    info = cc(page, 'c.info()')
    check('draw calls stay low with a full house', info['calls'] < 140, info)
    page.screenshot(path=f'{out}/3-full-house.png')
    page.keyboard.press('KeyG'); page.wait_for_timeout(800)
    check('quality cycles (G)', cc(page, 'c.gfx.quality') == 'low')
    page.screenshot(path=f'{out}/4-low-quality.png')
    page.keyboard.press('KeyG'); page.keyboard.press('KeyG'); page.wait_for_timeout(500)
    page.keyboard.press('KeyP'); page.wait_for_timeout(200)
    check('P pauses', cc(page, 'c.state') == 'pause')
    page.keyboard.press('KeyP'); page.wait_for_timeout(200)
    page.evaluate('() => { const c = window.__cc; c.player.hp = 1; c.enemies.clear(); c.setDirector(false); }')
    ahead(page, 'glitch', 0.5); cc(page, 'c.sim(1.2)'); page.wait_for_timeout(1600)
    check('death shows OUT OF COFFEE', cc(page, 'c.state') == 'dead' and 'OUT OF COFFEE' in page.inner_text('#ov'))
    page.screenshot(path=f'{out}/5-dead.png')
    check('desktop console clean', not errs, errs[:4])
    page.close()

    # ---------------- phone, landscape, touch
    ctx = b.new_context(viewport={'width': 844, 'height': 390}, device_scale_factor=2, is_mobile=True, has_touch=True)
    page = ctx.new_page(); errs = watch(page)
    page.goto(URL); page.wait_for_function('() => window.__cc', timeout=30000); page.wait_for_timeout(1500)
    check('phone defaults to MED quality', cc(page, 'c.gfx.quality') == 'medium')
    page.screenshot(path=f'{out}/6-phone-title.png')
    page.touchscreen.tap(422, 300); page.wait_for_timeout(300)
    check('tap starts', cc(page, 'c.state') == 'play')
    check('auto-fire on for touch', cc(page, 'c.player.autoFire') is True)
    page.evaluate('() => { const c = window.__cc; c.setDirector(false); c.enemies.clear(); }')
    cdp = ctx.new_cdp_session(page)
    def touch(kind, pts): cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, x, y in pts]})
    z0 = cc(page, 'c.player.z')
    touch('touchStart', [(0, 140, 280)]); touch('touchMove', [(0, 140, 220)]); cc(page, 'c.sim(0.5)'); touch('touchEnd', [])
    check('left stick moves forward', cc(page, 'c.player.z') < z0 - 1.5, f"{z0:.2f} -> {cc(page, 'c.player.z'):.2f}")
    y0 = cc(page, 'c.player.yaw')
    touch('touchStart', [(1, 600, 200)])
    for i in range(1, 9): touch('touchMove', [(1, 600 + i * 10, 200)])
    touch('touchEnd', []); cc(page, 'c.sim(0.05)')
    check('right thumb turns', cc(page, 'c.player.yaw') < y0 - 0.2, f"{y0:.2f} -> {cc(page, 'c.player.yaw'):.2f}")
    page.evaluate('() => { const p = window.__cc.player; p.x = -4; p.z = 12.5; p.yaw = 0; p.pitch = 0.1; }')
    ahead(page, 'glitch', 6, 0.5)
    cc(page, 'c.sim(1.0)')
    check('auto-fire + vertical auto-aim kills a Glitch off-centre', cc(page, 'c.player.kills') == 1)
    ahead(page, 'crawler', 6); ahead(page, 'glitch', 4, 1.5); ahead(page, 'glitch', 5, -1.5); page.wait_for_timeout(1200)
    page.screenshot(path=f'{out}/7-phone-play.png')
    check('phone console clean', not errs, errs[:4])
    b.close()
srv.shutdown()
print('\nRESULT', 'OK' if not fails else 'FAILED: ' + ', '.join(fails))
sys.exit(1 if fails else 0)
