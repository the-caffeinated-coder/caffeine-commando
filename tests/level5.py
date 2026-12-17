#!/usr/bin/env python3
"""Level 5 (Cold Storage) checks: the ride down, the slaughterhouse run, the arena and the Code Breaker, the ending,
and the two end screens. Serves web/ locally, plays the level in headless Chrome (software WebGL), fast-forwards game
time through the #debug hook and saves screenshots.
usage: level5.py [outdir] [chrome-path]"""
import sys, os, threading, functools, http.server, socketserver, math
from playwright.sync_api import sync_playwright

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'web')
out = sys.argv[1] if len(sys.argv) > 1 else 'level5-out'; os.makedirs(out, exist_ok=True)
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
    js(page, 'c.hold(true)'); js(page, 'c.startLevel(4, a[0], a[1])', [diff, kit]); page.wait_for_timeout(100)
def snap(page, name):                         # game time is held, so step a frame to move the camera, then let it draw
    js(page, 'c.sim(0.02)'); page.wait_for_timeout(150); page.screenshot(path=f'{out}/{name}.png')
def ride(page): js(page, 'c.sim(7.8)')          # the ride down: 5 floors of 1.5 s
def door(page, kind): return js(page, f"Math.max(...c.level.doors.filter(d => d.type === '{kind}').map(d => d.rise))")
def clear(page): js(page, 'c.enemies.list.forEach(e => { if (e.type !== "boss") { e.alive = false; e.state = "dead"; e.down = false; } })')
def msgs(page): return page.inner_text('#h-msgs').replace('\n', ' | ')
def boss(page, expr): return js(page, '(b => ' + expr + ')(c.enemies.boss)')
def bossAt(page, x, z, state='chase', yaw=0.0):   # put the boss somewhere, awake, in a given state, facing yaw (0 = +z, south)
    js(page, f"(b => {{ b.x = {x}; b.z = {z}; b.y = c.level.groundAt({x}, {z}, 0.8, 9); b.vx = b.vz = 0; b.awake = true; b.state = '{state}'; b.st = 0; b.yaw = {yaw}; b.atkCd = 0; b.throwCd = 99; b.slamCd = 99; }})(c.enemies.boss)")
NORTH, WEST, EAST, SOUTH = 0, math.pi / 2, -math.pi / 2, math.pi

# Walk the grid the way the player can (0.45 m steps up, any drop, 1.7 m headroom), with the given door types open.
REACH = """(open) => { const c = window.__cc, L = c.level;
  const saved = L.doors.map(d => d.rise);
  L.doors.forEach(d => { d.rise = open.includes(d.type) ? d.h : 0; });
  const W = L.W, seen = new Uint8Array(W * L.H), s = L.at(L.start.x, L.start.z), q = [s]; seen[s.z * W + s.x] = 1;
  const ok = (a, b) => b.k !== 0 && b.floor - a.floor <= 0.45 && L.ceilOf(b) - Math.max(a.floor, b.floor) >= 1.7;
  const push = b => { if (!seen[b.z * W + b.x]) { seen[b.z * W + b.x] = 1; q.push(b); } };
  while (q.length) { const a = q.pop(); for (const [dx, dz] of [[1,0],[-1,0],[0,1],[0,-1]]) { const b = L.cell(a.x + dx, a.z + dz); if (ok(a, b)) push(b); } }
  L.doors.forEach((d, i) => { d.rise = saved[i]; });
  const at = (x, z) => !!seen[Math.floor(z) * W + Math.floor(x)];
  const exit = L.cells.filter(c => c.zone && c.zone.exit);
  return { exit: exit.some(e => seen[e.z * W + e.x]), bay: at(21.5, 52.5),
    // an item on a table is taken from the floor beside it (within reach, less than 1 m up)
    items: L.items.filter(i => !'kji'.includes(i.k) && !at(i.x, i.z) && ![[1,0],[-1,0],[0,1],[0,-1]].some(([dx, dz]) => { const n = L.at(i.x + dx * 0.9, i.z + dz * 0.9); return seen[n.z * W + n.x] && L.at(i.x, i.z).floor - n.floor < 1.0; })).map(i => i.k + '@' + i.x + ',' + i.z),
    spawns: L.def.things.filter(t => 'gGqwWXoOQcCKV'.includes(t[0]) && !at(t[1], t[2])).map(t => t[0] + '@' + t[1] + ',' + t[2]),
    secrets: L.cells.filter(c => c.secretArea && !seen[c.z * W + c.x]).length,
    red: L.items.filter(i => i.k === 'r').every(i => at(i.x, i.z)), arena: at(21.5, 15.5), chute: at(21.5, 27.5) };
}"""

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=chrome, args=ARGS)
    page = b.new_page(viewport={'width': 1280, 'height': 720}); errs = watch(page)
    page.goto(URL); page.wait_for_function('() => window.__cc', timeout=90000); page.wait_for_timeout(1200)
    start(page, 0); d0 = js(page, 'c.enemies.total'); start(page, 2); d2 = js(page, 'c.enemies.total'); start(page, 1); d1 = js(page, 'c.enemies.total')
    check('bug counts with the boss: Decaf 15, Regular 21, Espresso 29', (d0, d1, d2) == (15, 21, 29), f'{d0} / {d1} / {d2}')
    check('level 5 is Cold Storage, with one Code Breaker and no Memory Leaks', js(page, 'c.level.def.name') == 'COLD STORAGE' and js(page, "c.enemies.list.filter(e => e.type === 'boss').length") == 1
          and js(page, "c.enemies.list.filter(e => e.type === 'leak').length") == 0)
    check('the GORE setting is gone', not js(page, "Object.keys(c.tex).some(k => k.endsWith('Gore'))") and js(page, 'c.gore') is None and js(page, 'c.setGore') is None)
    # the ride down: the gate is shut, it gets darker a floor at a time, then the gate opens and the level names itself
    js(page, 'c.freeze(true)')
    snap(page, '01-lift')
    dims = []
    for i in range(5): js(page, 'c.sim(1.5)'); dims.append(round(js(page, 'c.level.dim'), 2))
    hold(page, 'KeyW', 0.1)
    check('the ride down gets darker a floor at a time', dims[0] > dims[1] > dims[2] > dims[3], dims)
    js(page, 'c.sim(0.6)')
    check('the gate opens at the bottom, the lights settle and the level names itself', js(page, 'c.descent') is None and door(page, 'X') > 1.0 and abs(js(page, 'c.level.dim') - 1) < 1e-6 and 'COLD STORAGE' in msgs(page),
          (door(page, 'X'), msgs(page)[:60]))
    start(page, 1); js(page, 'c.freeze(true)'); hold(page, 'KeyW', 1.5)
    check('no way out of the lift while it rides down', js(page, 'c.player.z') > 56.9 and door(page, 'X') == 0, f"z {js(page, 'c.player.z'):.2f}")
    ride(page); snap(page, '02-bay')
    # key logic: what the player can reach with which doors open (the gate G starts open)
    locked = page.evaluate(REACH, ['D', 'S', 'A', 'a', 'X', 'G'])
    check('without the red badge: the badge is reachable; the chute, the arena and the exit are not', locked['red'] and not locked['chute'] and not locked['arena'] and not locked['exit'], locked)
    full = page.evaluate(REACH, ['D', 'S', 'A', 'a', 'X', 'G', 'R', 'b'])
    check('with every door open: the arena and the exit lift are reachable', full['arena'] and full['exit'])
    check('every pickup is reachable', not full['items'], full['items'][:6])
    check('every bug, and the boss, is reachable', not full['spawns'], full['spawns'][:6])
    check('both secret areas are reachable', full['secrets'] == 0 and js(page, 'c.level.secretAreas.length') == 2, f"{js(page, 'c.level.secretAreas.length')} areas")
    # the receiving bay: the French Press
    js(page, 'c.tp(17.6, 49.3, a)', WEST); hold(page, 'KeyW', 0.3); js(page, 'c.sim(0.3)')
    check('the French Press is in the receiving bay', js(page, 'c.player.owned.press'))
    # the kill floor: the gutter is a step down and harmless; The Grinder on its table springs FRESH MEAT
    js(page, 'c.player.hp = 100'); js(page, 'c.tp(21.5, 39.7, a)', NORTH); hold(page, 'KeyW', 0.18); js(page, 'c.sim(1.2)')
    check('the gutter is 0.25 m down and does no harm', abs(js(page, 'c.player.y') + 0.25) < 0.02 and js(page, 'c.player.hp') == 100, f"y {js(page, 'c.player.y'):.2f}")
    js(page, 'c.tp(10.0, 43.2, a)', SOUTH); hold(page, 'KeyW', 0.3); js(page, 'c.sim(0.8)'); page.wait_for_timeout(500)
    check('The Grinder is on the steel table', js(page, 'c.player.owned.grinder') and js(page, 'c.player.weapon') == 'grinder')
    check('taking it opens the west closets', door(page, 'A') > 1.0 and 'FRESH MEAT!' in msgs(page), door(page, 'A'))
    js(page, 'c.tp(21.5, 46.0, a)', NORTH); js(page, 'c.player.pitch = 0.04'); snap(page, '03-kill-floor')
    # the cold room: Dark Roast; the red badge springs COLD START (a Race Condition pair)
    js(page, 'c.tp(42.6, 45.0, a)', WEST); hold(page, 'KeyW', 0.3); js(page, 'c.sim(0.3)')
    check('Dark Roast is in the cold room', js(page, 'c.player.owned.roast') and js(page, 'c.player.ammo.pods') >= 6)
    js(page, 'c.tp(52.6, 35.4, a)', NORTH); hold(page, 'KeyW', 0.3); js(page, 'c.sim(0.8)'); page.wait_for_timeout(500)
    check('the red badge is at the far end of the cold room', js(page, "c.player.badges.has('red')"))
    check('taking it opens the north closets on a Race Condition', door(page, 'a') > 1.5 and 'COLD START!' in msgs(page) and js(page, "c.enemies.list.filter(e => e.type === 'race' && e.z < 32).length") == 2, door(page, 'a'))
    js(page, 'c.tp(41.2, 44.8, -2.4)'); js(page, 'c.player.pitch = 0.02'); snap(page, '04-cold-room')
    # the red door, the chute down
    js(page, 'c.player.badges.clear()'); js(page, 'c.tp(21.5, 32.0, a)', NORTH); js(page, 'c.sim(3)'); hold(page, 'KeyW', 0.8)
    check('the red door is locked without the badge', js(page, 'c.player.z') > 30.9 and 'RED ACCESS BADGE REQUIRED' in msgs(page))
    js(page, "c.player.badges.add('red')"); hold(page, 'KeyW', 1.3)
    y1 = js(page, 'c.player.y'); js(page, 'c.tp(21.5, 25.5, a)', NORTH); js(page, 'c.sim(0.1)')
    check('with the badge it opens on the chute, and the stairs go down to the arena floor', js(page, 'c.player.z') < 29 and y1 < -0.3 and abs(js(page, 'c.player.y') + 1.4) < 0.02 and not js(page, 'c.level.arenaOn'),
          f"y {y1:.2f} then {js(page, 'c.player.y'):.2f}, z {js(page, 'c.player.z'):.1f}")
    js(page, 'c.tp(21.5, 25.4, a)', NORTH); js(page, 'c.player.pitch = 0.08'); snap(page, '05-gate')
    # asleep on his dais: seeing him, or shooting him, from outside doesn't wake him
    hp0 = boss(page, 'b.hp'); js(page, 'c.freeze(false)'); js(page, 'c.sim(1.0)')
    js(page, "c.enemies.damage(c.enemies.boss, 50, { x: 0, y: 0, z: -1 })"); js(page, 'c.sim(0.5)')
    check('asleep on his dais he ignores you, and shrugs off a hit', boss(page, 'b.state') == 'dormant' and boss(page, 'b.hp') == hp0 and not boss(page, 'b.awake'))
    # into the arena: the gate drops behind you and he wakes
    clear(page); js(page, 'c.freeze(true)'); hold(page, 'KeyW', 0.7); js(page, 'c.sim(1.4)')
    check('stepping into the arena drops the gate behind you', js(page, 'c.level.arenaOn') and door(page, 'G') == 0 and 'THE CODE BREAKER' in msgs(page), door(page, 'G'))
    check('and wakes the Code Breaker, with his health bar up', boss(page, 'b.awake') and boss(page, 'b.state') in ('roar', 'chase') and page.is_visible('#h-boss'))
    snap(page, '06-arena')
    # his cleaver: a clear wind-up, then it hurts up close and only up close
    js(page, 'c.player.hp = 100'); js(page, 'c.tp(21.5, 16.0, a)', NORTH); bossAt(page, 21.5, 14.0)
    js(page, 'c.freeze(false)'); js(page, 'c.sim(0.1)')
    st = boss(page, 'b.state'); js(page, 'c.sim(0.55)'); hp_mid = js(page, 'c.player.hp'); page.wait_for_timeout(150); page.screenshot(path=f'{out}/07-windup.png'); js(page, 'c.sim(0.5)')
    check('up close he winds up, then the cleaver hits for 24 on Regular', st == 'windup' and hp_mid == 100 and js(page, 'c.player.hp') == 76, (st, hp_mid, js(page, 'c.player.hp')))
    js(page, 'c.player.hp = 100'); bossAt(page, 21.5, 14.0); js(page, 'c.sim(0.15)'); js(page, 'c.tp(21.5, 18.5, a)', NORTH); js(page, 'c.sim(1.0)')
    check('backing off out of reach during the wind-up dodges it', js(page, 'c.player.hp') == 100, js(page, 'c.player.hp'))
    # his hook: thrown at where you are, so it hits if you stand still and misses if you step aside
    js(page, 'c.player.hp = 100'); js(page, 'c.tp(21.5, 21.0, a)', NORTH); bossAt(page, 21.5, 9.0); js(page, '(c.enemies.boss.throwCd = 0, c.enemies.boss.atkCd = 99)')
    js(page, 'c.sim(0.7)'); thrown = js(page, "c.enemies.bolts.filter(q => q.on && q.kind === 'hook').length"); js(page, 'c.sim(1.4)')
    check('at range he throws a hook: 12 on Regular if you stand still', thrown == 1 and js(page, 'c.player.hp') == 88, (thrown, js(page, 'c.player.hp')))
    js(page, 'c.player.hp = 100'); bossAt(page, 21.5, 9.0); js(page, '(c.enemies.boss.throwCd = 0, c.enemies.boss.atkCd = 99)'); js(page, 'c.sim(0.65)')
    page.wait_for_timeout(150); page.screenshot(path=f'{out}/08-hook.png'); hold(page, 'KeyD', 0.5); js(page, 'c.sim(1.2)')
    check('stepping aside dodges the hook', js(page, 'c.player.hp') == 100, js(page, 'c.player.hp'))
    # no slam until he's angry; at half health he roars, gets faster and slams the floor
    js(page, 'c.player.hp = 100'); js(page, 'c.tp(21.5, 17.5, a)', NORTH); bossAt(page, 21.5, 13.0); js(page, '(c.enemies.boss.atkCd = 99, c.enemies.boss.slamCd = 0)'); js(page, 'c.sim(1.0)')
    check('no floor slam while he is calm', boss(page, 'b.state') not in ('slamWind', 'slam') and js(page, 'c.player.hp') == 100, boss(page, 'b.state'))
    sp0 = boss(page, 'b.T.speed'); js(page, 'c.enemies.boss.hp = c.enemies.boss.maxHp * 0.49'); bossAt(page, 21.5, 13.0); js(page, 'c.enemies.boss.atkCd = 99'); js(page, 'c.sim(0.05)')
    check('at half health he gets angry: a roar and "NOW HE\'S MAD."', boss(page, 'b.rage') and boss(page, 'b.state') == 'roar' and "NOW HE'S MAD." in msgs(page), (boss(page, 'b.rage'), boss(page, 'b.state')))
    js(page, 'c.sim(1.4)'); js(page, 'c.player.hp = 100'); js(page, 'c.tp(21.5, 22.0, a)', NORTH); bossAt(page, 21.5, 12.0); js(page, '(c.enemies.boss.rage = true, c.enemies.boss.atkCd = 99, c.enemies.boss.throwCd = 99)')
    z0 = boss(page, 'b.z'); js(page, 'c.sim(1.0)'); z1 = boss(page, 'b.z')
    check('angry, he moves faster (about 1.45x)', z1 - z0 > 1.45 * 0.8, f'{z1 - z0:.2f} m in 1 s (calm speed {sp0:.2f} m/s)')
    js(page, 'c.player.hp = 100'); js(page, 'c.tp(21.5, 17.0, a)', NORTH); bossAt(page, 21.5, 13.0); js(page, '(c.enemies.boss.rage = true, c.enemies.boss.atkCd = 99, c.enemies.boss.slamCd = 0)')
    js(page, 'c.sim(0.1)'); st = boss(page, 'b.state'); js(page, 'c.sim(0.7)'); page.wait_for_timeout(150); page.screenshot(path=f'{out}/09-slam-windup.png'); js(page, 'c.sim(0.25)')
    near = 100 - js(page, 'c.player.hp')
    check('angry and near, he slams the floor: the shockwave hurts (more when closer)', st == 'slamWind' and 12 < near <= 26, (st, near))
    page.wait_for_timeout(150); page.screenshot(path=f'{out}/10-slam.png')
    js(page, 'c.player.hp = 100'); bossAt(page, 21.5, 13.0); js(page, '(c.enemies.boss.rage = true, c.enemies.boss.atkCd = 99, c.enemies.boss.slamCd = 0, c.enemies.boss.state = "slamWind", c.enemies.boss.st = 0.3)')
    js(page, 'c.tp(21.5, 20.5, a)', NORTH); js(page, 'c.sim(0.6)')
    check('beyond 6.5 m the slam does nothing', js(page, 'c.player.hp') == 100, js(page, 'c.player.hp'))
    # Dark Roast hurts him; he goes down: the picture collapses, he topples and falls apart, the lights come up, then the end text
    hp1 = boss(page, 'b.hp'); js(page, 'c.roast.burst(new c.player.gfx.camera.position.constructor(c.enemies.boss.x, c.enemies.boss.y + 1.8, c.enemies.boss.z), c.enemies.boss, { x: 0, y: 0, z: -1 })')
    check('a pod bursting on him takes about 30', 25 <= hp1 - boss(page, 'b.hp') <= 30.5, hp1 - boss(page, 'b.hp'))
    k0 = js(page, 'c.enemies.kills'); js(page, 'c.tp(21.5, 21.0, a)', NORTH); js(page, 'c.player.pitch = 0.12')
    js(page, "c.enemies.damage(c.enemies.boss, 99999, { x: 0, y: 0, z: -1 })"); js(page, 'c.sim(0.6)'); page.wait_for_timeout(150); page.screenshot(path=f'{out}/11-down.png')
    f1 = boss(page, 'b.m.visible'); js(page, 'c.sim(2.0)')
    check('he drops: down for a moment, then gone (no corpse), and he counts as a kill', not boss(page, 'b.alive') and f1 and not boss(page, 'b.m.visible') and js(page, 'c.enemies.kills') == k0 + 1 and not page.is_visible('#h-boss'))
    js(page, 'c.player.hp = 100'); js(page, 'c.sim(1.0)'); js(page, 'c.enemies.onHurt(50, c.enemies.boss)'); page.wait_for_timeout(100)
    check('the lights come up; the lift behind the dais stays shut; nothing can hurt you now', js(page, 'c.level.dim') > 3 and door(page, 'b') == 0 and js(page, 'c.player.hp') == 100 and js(page, 'c.state') == 'play',
          (round(js(page, 'c.level.dim'), 2), door(page, 'b'), js(page, 'c.player.hp')))
    js(page, 'c.tp(21.5, 12.0, a)', NORTH); js(page, 'c.player.pitch = 0.05'); snap(page, '12-lights-up')
    js(page, 'c.sim(0.8)'); page.wait_for_timeout(150); page.screenshot(path=f'{out}/13-fade.png')
    check('the picture fades to black, the HUD gone', 0.2 < js(page, 'c.fade') < 1 and not page.is_visible('#hud'), js(page, 'c.fade'))
    js(page, 'c.sim(1.0)'); page.wait_for_timeout(250)
    part = page.inner_text('#endtext'); btn = page.is_visible('#ov button')
    check('about five seconds after he goes down, the white text starts by itself: no score screen, no lift', js(page, 'c.state') == 'end' and part.startswith('Fo') and len(part) < 200 and not btn, (js(page, 'c.state'), part[:40], btn))
    check('the time and the finish are saved', js(page, "+localStorage.getItem('cc.best.e1m5.1')") > 0 and js(page, "localStorage.getItem('cc.done.1')") == '1')
    check('the corner buttons are out of the way of the end text', not page.is_visible('#btns'))
    page.click('#endtext'); page.wait_for_timeout(100); white = page.inner_text('#endtext')
    check('a tap shows all of it, then CONTINUE', white.startswith('Four floors of bugs. One floor') and 'You beat them all with kitchen appliances.' in white and white.rstrip().endswith('Nobody is in the car park. The sun has not moved.')
          and 'day shift' not in white and 'HR' not in white and page.is_visible('text=CONTINUE'), white[-60:])
    page.screenshot(path=f'{out}/14-white.png')
    def red():                                    # the red screen: black, the text, a pause, the last line, then nothing
        page.wait_for_timeout(500); r0 = page.inner_text('#endtext').strip(); page.wait_for_timeout(1000); page.click('#endtext'); page.wait_for_timeout(300); r1 = page.inner_text('#endtext').strip()
        page.click('#endtext'); page.wait_for_timeout(2600); page.click('#endtext'); page.wait_for_timeout(100); return r0, r1, page.inner_text('#endtext').strip()
    page.click('text=CONTINUE'); r0, r1, r2 = red()
    check('then the red screen: black at first, then the text', r0 == '' and r1.startswith('You wait for the day shift. Nobody comes.') and r1.endswith('You are trapped. There is no way out.'), (r0, r1[-40:]))
    check('after a pause, the last line', r2.startswith(r1) and r2.endswith('a single cracked monitor lights up. Then comes the sound of an engine, winding up.'), r2[-60:])
    check('it is red, and nothing comes after it: no button', js(page, "getComputedStyle(document.getElementById('endtext')).color") == js(page, "(() => { const d = document.createElement('i'); d.style.color = 'var(--red)'; document.body.append(d); const v = getComputedStyle(d).color; d.remove(); return v; })()") and page.locator('#ov button').count() == 0)
    page.screenshot(path=f'{out}/15-red.png')
    page.wait_for_timeout(1100); check('it stays there', js(page, 'c.state') == 'end')
    page.mouse.click(60, 60); page.wait_for_timeout(400)
    check('a tap anywhere goes back to the title', js(page, 'c.state') == 'title' and 'NEW GAME' in page.inner_text('#ov') and page.is_visible('#btns'))
    js(page, 'c.endText(0)'); page.wait_for_timeout(200); page.click('#endtext'); page.wait_for_timeout(100)
    check('Decaf has the same white text', page.inner_text('#endtext') == white)
    js(page, 'c.endText(2)'); page.wait_for_timeout(200); page.keyboard.press('Enter'); page.wait_for_timeout(100); esp = page.inner_text('#endtext')
    check('Espresso has its own white text (and Enter works like a tap)', 'You took it espresso' in esp and esp.rstrip().endswith('The sun has not moved.') and 'HR' not in esp and 'changelog' not in esp and page.is_visible('text=CONTINUE'), esp[:50])
    page.screenshot(path=f'{out}/15b-white-espresso.png')
    page.wait_for_timeout(300); page.keyboard.press('Enter'); check('and the same red screen', red()[2] == r2)
    page.wait_for_timeout(1100); page.keyboard.press('Enter'); page.wait_for_timeout(400); check('Enter leaves it too', js(page, 'c.state') == 'title')

    start(page, 1); js(page, 'c.freeze(true)'); ride(page); js(page, 'c.tp(21.5, 46.0, a)', NORTH); js(page, 'c.player.pitch = 0.04')
    page.keyboard.press('KeyP'); page.wait_for_timeout(150)
    check('the pause menu is RESUME, RESTART LEVEL, QUIT TO TITLE', page.locator('#ov button').all_inner_texts() == ['RESUME', 'RESTART LEVEL', 'QUIT TO TITLE'], page.locator('#ov button').all_inner_texts())
    page.click('text=RESUME'); snap(page, '16-kill-floor')
    # draw calls: the kill floor (every hook in view) and the arena fight
    clear(page); js(page, 'c.tp(21.5, 46.4, a)', NORTH); js(page, 'c.player.pitch = 0'); js(page, 'c.sim(0.05)'); page.wait_for_timeout(400)
    info = js(page, 'c.info()'); check('draw calls stay low on the kill floor', info['calls'] < 110, info)
    js(page, 'c.tp(21.5, 22.5, a)', NORTH); bossAt(page, 21.5, 12.0); js(page, 'c.sim(0.05)'); page.wait_for_timeout(400)
    info = js(page, 'c.info()'); check('draw calls stay low in the arena fight', info['calls'] < 80, info)
    # Level 4 -> Level 5 carries your kit; a restart in Level 5 has a quick ride down and puts back what you brought
    js(page, 'c.startLevel(3, 1)'); js(page, 'c.hold(false)'); js(page, 'c.freeze(true)'); js(page, "c.player.giveWeapon('roast')"); js(page, 'c.player.ammo.pods = 17'); js(page, 'c.player.hp = 64')
    js(page, 'c.tp(31.5, 6.4, a)', NORTH); hold(page, 'KeyW', 1.2); page.wait_for_timeout(2200)
    page.click('text=CONTINUE'); page.wait_for_timeout(300)
    check('Level 4 continues into Level 5 with your kit', js(page, 'c.level.def.id') == 'e1m5' and js(page, 'c.player.owned.roast') and js(page, 'c.player.ammo.pods') == 17 and js(page, 'c.player.hp') == 64,
          (js(page, 'c.level.def.id'), js(page, 'c.player.ammo.pods'), js(page, 'c.player.hp')))
    js(page, 'c.player.ammo.pods = 2'); js(page, 'c.player.hp = 9'); page.keyboard.press('KeyP'); page.wait_for_timeout(150)
    page.click('text=RESTART LEVEL'); page.wait_for_timeout(200); js(page, 'c.sim(2.7)')
    check('restart: a quick ride down (2.5 s), and what you brought in', js(page, 'c.descent') is None and js(page, 'c.player.ammo.pods') == 17 and js(page, 'c.player.hp') == 64)
    page.keyboard.press('KeyP'); page.wait_for_timeout(100); page.click('text=QUIT TO TITLE'); page.wait_for_timeout(200)
    page.click('text=LEVEL SELECT'); page.wait_for_timeout(150); page.click('text=REGULAR'); page.wait_for_timeout(200)
    ov = page.inner_text('#ov')
    check('the level select offers Level 5', 'LEVEL SELECT' in ov and 'COLD STORAGE' in ov, ov.replace('\n', ' | ')[-90:])
    page.click('text=COLD STORAGE'); page.wait_for_timeout(300)
    check('picking it starts Level 5 with the Single Shot', js(page, 'c.level.def.id') == 'e1m5' and js(page, 'c.state') == 'play' and not js(page, 'c.player.owned.press'))
    check('desktop console clean', not errs, errs[:4])
    page.close()

    # tablet, landscape, touch: Doom-style aim lines him up, and auto-fire with The Grinder wears him down
    ctx = b.new_context(viewport={'width': 1024, 'height': 600}, device_scale_factor=2, is_mobile=True, has_touch=True)
    page = ctx.new_page(); errs = watch(page)
    page.goto(URL)
    page.wait_for_function('() => window.__cc', timeout=90000); page.wait_for_timeout(1200)
    page.tap('text=LEVEL SELECT'); page.wait_for_timeout(150); page.tap('text=REGULAR'); page.wait_for_timeout(200)
    page.tap('text=COLD STORAGE'); page.wait_for_timeout(300)
    check('tablet: level select into Level 5', js(page, 'c.level.def.id') == 'e1m5' and js(page, 'c.state') == 'play')
    js(page, 'c.hold(true)'); js(page, 'c.freeze(true)'); ride(page); clear(page); js(page, 'c.player.hp = 9999'); js(page, "c.player.giveWeapon('grinder')"); js(page, 'c.player.ammo.grounds = 200')
    js(page, 'c.tp(23.0, 20.0, a)', NORTH); bossAt(page, 21.5, 11.0); js(page, 'c.sim(0.1)')
    check('touch: Doom-style aim finds him when you face his way', js(page, 'c.player.target && c.player.target.type') == 'boss')
    page.tap('#b-auto'); page.wait_for_timeout(100); js(page, 'c.freeze(false)')
    hp0 = boss(page, 'b.hp'); js(page, 'c.sim(4.0)')
    check('touch: auto-fire with The Grinder wears him down', hp0 - boss(page, 'b.hp') > 40, hp0 - boss(page, 'b.hp'))
    js(page, 'c.freeze(true)'); snap(page, '17-tablet-fight')
    check('tablet console clean', not errs, errs[:4])
    b.close()
srv.shutdown()
print('\nRESULT', 'OK' if not fails else 'FAILED: ' + ', '.join(fails))
sys.exit(1 if fails else 0)
