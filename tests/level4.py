#!/usr/bin/env python3
"""Level 4 (Network Core) checks. Serves web/ locally, plays the level in headless Chrome
(software WebGL), fast-forwards game time through the #debug hook and saves screenshots.
usage: level4.py [outdir] [chrome-path]"""
import sys, os, threading, functools, http.server, socketserver, math
from playwright.sync_api import sync_playwright

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'web')
out = sys.argv[1] if len(sys.argv) > 1 else 'level4-out'; os.makedirs(out, exist_ok=True)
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
    js(page, 'c.startLevel(3, a[0], a[1])', [diff, kit]); page.wait_for_timeout(100)
def door(page, kind): return js(page, f"Math.max(...c.level.doors.filter(d => d.type === '{kind}').map(d => d.rise))")
def clear(page): js(page, 'c.enemies.list.forEach(e => { e.alive = false; e.state = "dead"; e.down = false; })')
def pair(page, x, z, awake=False):          # a test Race Condition pair, as window.__pr (twins .a and .b)
    js(page, f"(() => {{ const pr = c.enemies.spawnPair({x}, {z}, 0); c.enemies.total += 2; for (const e of [pr.a, pr.b]) {{ e.awake = {str(awake).lower()}; if (e.awake) e.state = 'fly'; e.fireCd = 99; e.dashCd = 99; }} window.__pr = pr; }})()")
def msgs(page): return page.inner_text('#h-msgs').replace('\n', ' | ')
NORTH, WEST, EAST, SOUTH = 0, math.pi / 2, -math.pi / 2, math.pi

# Walk the grid the way the player can (0.45 m steps up, any drop, 1.7 m headroom), with the
# given door types open, and through router pads. Returns which cells are reachable from the start.
REACH = """(open) => { const c = window.__cc, L = c.level;
  const saved = L.doors.map(d => d.rise);
  L.doors.forEach(d => { d.rise = open.includes(d.type) ? d.h : 0; });
  const W = L.W, seen = new Uint8Array(W * L.H), s = L.at(L.start.x, L.start.z), q = [s]; seen[s.z * W + s.x] = 1;
  const ok = (a, b) => b.k !== 0 && b.floor - a.floor <= 0.45 && L.ceilOf(b) - Math.max(a.floor, b.floor) >= 1.7;
  const push = b => { if (!seen[b.z * W + b.x]) { seen[b.z * W + b.x] = 1; q.push(b); } };
  while (q.length) {
    const a = q.pop();
    if (a.zone && a.zone.tele) push(L.at(a.zone.tele[0], a.zone.tele[1]));
    for (const [dx, dz] of [[1,0],[-1,0],[0,1],[0,-1]]) { const b = L.cell(a.x + dx, a.z + dz); if (ok(a, b)) push(b); }
  }
  L.doors.forEach((d, i) => { d.rise = saved[i]; });
  const at = (x, z) => !!seen[Math.floor(z) * W + Math.floor(x)];
  const exit = L.cells.filter(c => c.zone && c.zone.exit);
  const item = k => L.items.filter(i => i.k === k).every(i => at(i.x, i.z));
  return { exit: exit.some(e => seen[e.z * W + e.x]),
    items: L.items.filter(i => !at(i.x, i.z) && i.k !== 'M').map(i => i.k + '@' + i.x + ',' + i.z),
    spawns: L.def.things.filter(t => 'gGqwWXoOQlLJcCK'.includes(t[0]) && !at(t[1], t[2])).map(t => t[0] + '@' + t[1] + ',' + t[2]),
    secrets: L.cells.filter(c => c.secretArea && !seen[c.z * W + c.x]).length,
    blue: item('u'), red: item('r'), roast: item('D'), switchHall: at(54.5, 35.5), uplink: at(31.5, 12.5) };
}"""

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=chrome, args=ARGS)
    page = b.new_page(viewport={'width': 1280, 'height': 720}); errs = watch(page)
    page.goto(URL); page.wait_for_function('() => window.__cc', timeout=90000); page.wait_for_timeout(1200)
    start(page, 0); d0 = js(page, 'c.enemies.total'); start(page, 2); d2 = js(page, 'c.enemies.total'); start(page, 1); d1 = js(page, 'c.enemies.total')
    check('bug counts: Decaf 30, Regular 45, Espresso 65 (Memory Leaks taken out 12-12)', (d0, d1, d2) == (30, 45, 65), f'{d0} / {d1} / {d2}')
    check('no Memory Leaks placed', js(page, "c.enemies.list.filter(e => e.type === 'leak').length") == 0)
    check('level 4 is the Network Core', js(page, 'c.level.def.name') == 'NETWORK CORE')
    check('Race Conditions on Regular: 6 pairs of twins', js(page, "c.enemies.list.filter(e => e.type === 'race').length") == 12 and js(page, 'c.enemies.pairs.length') == 6)
    page.screenshot(path=f'{out}/01-arrival.png')
    # key logic: what the player can reach with which doors open
    locked = page.evaluate(REACH, ['D', 'S', 'A', 'a', 'b'])
    check('without badges: the blue badge is reachable; the switch hall, red badge and exit are not',
          locked['blue'] and not locked['switchHall'] and not locked['red'] and not locked['exit'], locked)
    blue = page.evaluate(REACH, ['D', 'S', 'A', 'a', 'b', 'U'])
    check('with the blue badge: Dark Roast and the red badge, but not the uplink hall or the exit',
          blue['roast'] and blue['red'] and not blue['uplink'] and not blue['exit'])
    full = page.evaluate(REACH, ['D', 'S', 'A', 'a', 'b', 'U', 'R'])
    check('with every door open: the exit is reachable', full['exit'])
    check('every pickup is reachable (the dead drop through its router pad)', not full['items'], full['items'][:6])
    check('every bug is reachable', not full['spawns'], full['spawns'][:6])
    check('all three secret areas are reachable', full['secrets'] == 0 and js(page, 'c.level.secretAreas.length') == 3, f"{js(page, 'c.level.secretAreas.length')} areas")
    js(page, 'c.freeze(true)')
    # lift -> meet-me room; the French Press in the open cage
    hold(page, 'KeyW', 1.4)
    check('the lift door opens into the meet-me room', js(page, 'c.player.z') < 55.6, f"z {js(page, 'c.player.z'):.1f}")
    js(page, 'c.tp(26.0, 51.5, a)', WEST); hold(page, 'KeyW', 0.5); js(page, 'c.sim(0.5)')
    check('the French Press is in the open cage', js(page, 'c.player.owned.press'))
    js(page, 'c.tp(31.5, 41.5, a)', NORTH); js(page, 'c.player.pitch = 0.05'); page.wait_for_timeout(300)
    page.screenshot(path=f'{out}/02-atrium.png')
    # the core's dais is a step up; the core itself is solid
    js(page, 'c.tp(31.5, 37.5, a)', NORTH); hold(page, 'KeyW', 0.3)
    check('the dais around the core is a 0.4 m step', abs(js(page, 'c.player.y') - 0.4) < 0.02, f"y {js(page, 'c.player.y'):.2f}")
    hold(page, 'KeyW', 1.0)
    check('the core column is solid', js(page, 'c.player.z') > 33.9, f"z {js(page, 'c.player.z'):.2f}")
    # both badge doors are locked at first
    js(page, 'c.tp(41.5, 31.5, a)', EAST); hold(page, 'KeyW', 0.8); m = msgs(page)
    check('the blue door is locked without the badge', js(page, 'c.player.x') < 43.0 and 'BLUE ACCESS BADGE REQUIRED' in m, m[:80])
    js(page, 'c.tp(31.5, 22.0, a)', NORTH); js(page, 'c.sim(3)'); hold(page, 'KeyW', 0.8); m = msgs(page)
    check('the red door is locked without the badge', js(page, 'c.player.z') > 20.9 and 'RED ACCESS BADGE REQUIRED' in m, m[:80])
    # the patch room: The Grinder springs the south closets
    js(page, 'c.tp(10.0, 36.6, a)', SOUTH); hold(page, 'KeyW', 0.4); js(page, 'c.sim(0.8)'); page.wait_for_timeout(500)
    check('The Grinder is in the patch room', js(page, 'c.player.owned.grinder') and js(page, 'c.player.weapon') == 'grinder')
    check('taking it opens the patch-room closets', door(page, 'A') > 1.0 and 'BROADCAST STORM!' in msgs(page), door(page, 'A'))
    js(page, 'c.tp(16.0, 31.5, a)', WEST); js(page, 'c.player.pitch = 0'); page.wait_for_timeout(300)
    page.screenshot(path=f'{out}/03-patch.png')
    # the firewall cycles: live, it hurts; resting, it doesn't
    js(page, 'c.player.hp = 100'); js(page, 'c.level.time = 3.2 * 5 + 0.05'); js(page, 'c.tp(10.5, 19.5, a)', NORTH); js(page, 'c.sim(1.0)')
    check('a live firewall hurts: two ticks of 6 on Regular', js(page, 'c.player.hp') == 88 and 'FIREWALL!' in msgs(page), (js(page, 'c.player.hp'), msgs(page)[:60]))
    page.screenshot(path=f'{out}/04-firewall-live.png')
    js(page, 'c.player.hp = 100'); js(page, 'c.level.time = 3.2 * 6 + 1.65'); js(page, 'c.sim(1.4)')
    check('a resting firewall is safe to cross', js(page, 'c.player.hp') == 100, js(page, 'c.player.hp'))
    js(page, 'c.level.time = 3.2 * 7 + 1.7'); js(page, 'c.tp(10.5, 23.5, a)', NORTH); js(page, 'c.sim(0.05)'); page.wait_for_timeout(200)
    page.screenshot(path=f'{out}/05-firewall-rest.png')
    check('it cycles: 1.6 s live, 1.6 s resting', js(page, 'c.level.live(c.level.def.zones.z)') is False and js(page, '(c.level.time = 3.2 * 8 + 0.4, c.level.live(c.level.def.zones.z))') is True)
    # the cable vault: the blue badge springs SPLIT BRAIN (a Race Condition pair in a closet)
    js(page, 'c.tp(10.5, 8.6, a)', NORTH); hold(page, 'KeyW', 0.4); js(page, 'c.sim(0.8)'); page.wait_for_timeout(500)
    check('blue badge picked up from its pedestal', js(page, "c.player.badges.has('blue')"))
    check('taking it opens the vault closets on a Race Condition', door(page, 'a') > 1.5 and 'SPLIT BRAIN!' in msgs(page) and js(page, "c.enemies.list.filter(e => e.type === 'race' && e.x < 3 && e.z < 10).length") == 2, door(page, 'a'))
    js(page, 'c.tp(14.5, 15.5, -0.6)'); js(page, 'c.player.pitch = -0.05'); page.wait_for_timeout(300)
    page.screenshot(path=f'{out}/06-vault.png')
    js(page, 'c.tp(41.5, 31.5, a)', EAST); hold(page, 'KeyW', 1.2)
    check('the blue door opens with the badge', js(page, 'c.player.x') > 44.0, f"x {js(page, 'c.player.x'):.2f}")
    # the switch hall: Dark Roast springs PACKET STORM
    js(page, 'c.tp(54.5, 27.2, a)', NORTH); hold(page, 'KeyW', 0.5); js(page, 'c.sim(0.8)'); page.wait_for_timeout(500)
    check('Dark Roast is on its plinth: the weapon and 6 pods', js(page, 'c.player.owned.roast') and js(page, 'c.player.weapon') == 'roast' and js(page, 'c.player.ammo.pods') == 6, js(page, 'c.player.ammo.pods'))
    check('taking it opens the switch-hall closets', door(page, 'b') > 1.5 and 'PACKET STORM!' in msgs(page), door(page, 'b'))
    js(page, 'c.tp(54.5, 21.3, a)', SOUTH); js(page, 'c.player.pitch = -0.05'); page.wait_for_timeout(300)
    page.screenshot(path=f'{out}/07-switch-hall.png')
    # the ops room: the red badge, and the router pad back to the atrium
    js(page, 'c.tp(60.5, 8.5, a)', NORTH); hold(page, 'KeyW', 0.4)
    check('red badge picked up in the ops room', js(page, "c.player.badges.has('red')"))
    js(page, 'c.tp(48.9, 11.6, a)', SOUTH); hold(page, 'KeyW', 0.35); js(page, 'c.sim(0.1)')
    check('the ops-room router pad sends you to the atrium, by the red door', abs(js(page, 'c.player.x') - 31.5) < 0.6 and abs(js(page, 'c.player.z') - 22.5) < 0.6 and 'ROUTED!' in msgs(page),
          (round(js(page, 'c.player.x'), 2), round(js(page, 'c.player.z'), 2)))
    hold(page, 'KeyW', 1.4)
    check('the red door opens with the badge', js(page, 'c.player.z') < 19.5, f"z {js(page, 'c.player.z'):.2f}")
    # the uplink hall: stairs to the mezzanine
    js(page, 'c.tp(31.5, 14.6, a)', NORTH); hold(page, 'KeyW', 1.2)
    check('the stairs climb to the 2.1 m mezzanine', abs(js(page, 'c.player.y') - 2.1) < 0.02 and js(page, 'c.player.z') < 9.0, f"y {js(page, 'c.player.y'):.2f} z {js(page, 'c.player.z'):.1f}")
    js(page, 'c.tp(31.5, 15.4, a)', NORTH); js(page, 'c.player.pitch = 0.15'); page.wait_for_timeout(300)
    page.screenshot(path=f'{out}/08-uplink.png')
    # secrets: the cracked wall and its router pad, the dead drop, and the cable chase over the stacks
    js(page, 'c.tp(4.7, 28.5, a)', WEST); hold(page, 'KeyW', 1.6)
    s1 = js(page, 'c.level.secretsFound')
    js(page, 'c.tp(c.player.x, c.player.z, a)', NORTH); hold(page, 'KeyW', 0.8); js(page, 'c.sim(0.1)')
    s2 = js(page, 'c.level.secretsFound'); dz = (round(js(page, 'c.player.x'), 1), round(js(page, 'c.player.z'), 1))
    page.screenshot(path=f'{out}/09-dead-drop.png')
    check('the cracked wall hides a router pad to the dead drop', (s1, s2) == (1, 2) and 7 < dz[0] < 13 and 1 < dz[1] < 3, (s1, s2, dz))
    js(page, 'c.tp(6.8, 2.0, a)', WEST); hold(page, 'KeyW', 0.3); js(page, 'c.sim(0.1)')
    check('the dead drop\'s pad sends you back to the patch room', 5 < js(page, 'c.player.x') < 8 and 27.5 < js(page, 'c.player.z') < 29.5, (round(js(page, 'c.player.x'), 2), round(js(page, 'c.player.z'), 2)))
    js(page, 'c.tp(60.4, 42.5, a)', WEST); hold(page, 'KeyW', 0.25)
    y0 = js(page, 'c.player.y')
    js(page, 'c.tp(59.5, 42.5, a)', NORTH); page.keyboard.down('KeyW')
    for i in range(30):
        js(page, 'c.sim(0.05)')
        if js(page, 'c.player.z') < 38.7: break
    page.keyboard.up('KeyW'); js(page, 'c.tp(c.player.x, c.player.z, a)', WEST)
    y1 = js(page, 'c.player.y'); hold(page, 'KeyW', 0.3)
    y2 = js(page, 'c.player.y')
    js(page, 'c.tp(c.player.x, c.player.z, a)', SOUTH); hold(page, 'KeyW', 1.2)
    check('boxes climb onto the east switch stack (0.4 -> 2.0 -> 2.4 m)', abs(y0 - 0.4) < 0.02 and abs(y1 - 2.0) < 0.02 and abs(y2 - 2.4) < 0.02, (y0, y1, y2))
    check('and along it into the cable chase: the third secret', js(page, 'c.level.secretsFound') == 3 and js(page, 'c.player.z') > 43, (js(page, 'c.level.secretsFound'), round(js(page, 'c.player.z'), 2)))
    page.screenshot(path=f'{out}/10-chase.png')

    # the Race Condition
    start(page, 1); clear(page); js(page, 'c.freeze(true)'); js(page, 'c.player.hp = 100')
    js(page, 'c.tp(31.5, 42.0, a)', NORTH); js(page, 'c.player.pitch = -0.05')
    pair(page, 31.5, 38.5, True); js(page, 'c.sim(0.05)'); page.wait_for_timeout(300); page.screenshot(path=f'{out}/11-race-pair.png')
    k0 = js(page, 'c.enemies.kills')
    js(page, 'c.enemies.damage(window.__pr.a, 9, { x: 0, y: 0, z: -1 })'); js(page, 'c.sim(0.05)'); page.wait_for_timeout(200)
    check('kill one twin and it goes down, not out', js(page, 'window.__pr.a.alive && window.__pr.a.down') and js(page, 'c.enemies.kills') == k0 and 'KILL ITS TWIN!' in msgs(page))
    page.screenshot(path=f'{out}/12-race-down.png')
    check('a downed twin can\'t be hit or targeted', js(page, 'c.enemies.hitTest(c.gfx.camera.position, { x: (window.__pr.a.x - c.player.x) / 3.5, y: -0.4, z: (window.__pr.a.z - c.player.z) / 3.5 }, 20)?.e !== window.__pr.a'))
    js(page, 'c.enemies.damage(window.__pr.b, 9, { x: 0, y: 0, z: -1 })')
    check('kill the other inside the window and both are gone', not js(page, 'window.__pr.a.alive') and not js(page, 'window.__pr.b.alive') and js(page, 'c.enemies.kills') == k0 + 2)
    clear(page); pair(page, 31.5, 38.5, True); js(page, 'c.player.hp = 9999')
    js(page, 'c.enemies.damage(window.__pr.a, 9, { x: 0, y: 0, z: -1 })'); js(page, 'c.freeze(false)'); js(page, 'c.sim(3.2)')
    check('miss the window (3 s on Regular) and the twin reboots at full health', js(page, 'window.__pr.a.alive && !window.__pr.a.down && window.__pr.a.hp === 9') and js(page, 'c.enemies.kills') == k0 + 2)
    js(page, 'window.__pr.a.fireCd = 0; window.__pr.b.fireCd = 0'); js(page, 'c.player.hp = 100')
    for i in range(30):
        js(page, 'c.sim(0.05)')
        if js(page, "c.enemies.bolts.some(b => b.on && b.kind.startsWith('packet'))"): page.wait_for_timeout(120); page.screenshot(path=f'{out}/13-packets.png'); break
    js(page, 'c.sim(1.0)')
    check('the twins fire packets, and they hurt', js(page, "c.enemies.bolts.some(b => b.kind.startsWith('packet'))") and js(page, 'c.player.hp') < 100, js(page, 'c.player.hp'))
    js(page, 'c.sim(3.0)')
    check('awake, they keep their distance and circle', 4.0 < js(page, 'Math.hypot(window.__pr.a.x - c.player.x, window.__pr.a.z - c.player.z)') < 11,
          round(js(page, 'Math.hypot(window.__pr.a.x - c.player.x, window.__pr.a.z - c.player.z)'), 2))
    # Dark Roast: a pod takes a crawler in one; a pod on one twin takes its mate too; it never hurts you
    clear(page); js(page, 'c.freeze(true)'); js(page, "c.player.giveWeapon('roast')"); js(page, 'c.player.ammo.pods = 10'); js(page, 'c.player.hp = 100'); js(page, 'c.sim(0.5)')
    js(page, 'c.tp(31.5, 42.0, a)', NORTH)
    js(page, "(() => { const e = c.enemies.spawn('crawler', 31.5, 38.5, 0); c.enemies.total++; window.__cr = e; })()")
    js(page, 'c.player.pitch = Math.atan2(window.__cr.T.hitY - 1.6, 3.5)'); k0 = js(page, 'c.enemies.kills')
    hold(page, 'Space', 0.05); js(page, 'c.sim(0.12)'); page.wait_for_timeout(100); page.screenshot(path=f'{out}/14-roast-blast.png'); js(page, 'c.sim(0.4)')
    check('one Dark Roast pod brings down a Web Crawler', js(page, 'c.enemies.kills') == k0 + 1 and js(page, 'c.player.ammo.pods') == 9, (js(page, 'c.enemies.kills') - k0, js(page, 'c.player.ammo.pods')))
    clear(page); pair(page, 31.5, 38.5, False); js(page, 'c.sim(1.0)')
    js(page, 'c.player.pitch = Math.atan2(0.95 - 1.6, 3.5)'); js(page, 'c.player.yaw = Math.atan2(-(window.__pr.a.x - c.player.x), -(window.__pr.a.z - c.player.z))'); k0 = js(page, 'c.enemies.kills')
    hold(page, 'Space', 0.05); js(page, 'c.sim(0.5)')
    check('a pod on one twin takes its mate with it', js(page, 'c.enemies.kills') == k0 + 2, js(page, 'c.enemies.kills') - k0)
    js(page, 'c.tp(31.5, 42.4, a)', SOUTH); js(page, 'c.player.pitch = 0'); hold(page, 'Space', 0.05); js(page, 'c.sim(0.5)')
    check('a pod bursting at your feet doesn\'t hurt you', js(page, 'c.player.hp') == 100 and js(page, 'c.roast.active') == 0, js(page, 'c.player.hp'))
    check('out of grounds, it never switches you to Dark Roast', js(page, "(c.player.weapon = 'grinder', c.player.owned.grinder = true, c.player.ammo.grounds = 0, c.player.bestLoaded())") != 'roast')
    # load: the atrium fight and the switch hall
    start(page, 1); js(page, 'c.tp(31.5, 41.5, 0)'); js(page, 'c.player.pitch = 0.0')
    js(page, 'c.enemies.list.forEach(e => { if (e.x > 20 && e.x < 43 && e.z > 20 && e.z < 43) { e.awake = true; e.state = e.type === "race" ? "fly" : e.type === "popup" ? e.state : "chase"; } })')
    js(page, 'c.player.hp = 9999'); js(page, 'c.sim(0.8)'); page.wait_for_timeout(1500)
    info = js(page, 'c.info()')
    check('draw calls stay low in the atrium fight', info['calls'] < 130, info)
    page.screenshot(path=f'{out}/15-atrium-fight.png')
    js(page, 'c.freeze(true)'); js(page, 'c.tp(47.5, 41.5, -0.6)'); js(page, 'c.player.pitch = 0.05'); page.wait_for_timeout(1200)
    info = js(page, 'c.info()')
    check('draw calls stay low in the switch hall', info['calls'] < 130, info)
    # the exit
    js(page, 'c.player.hp = 100'); js(page, 'c.tp(31.5, 6.4, a)', NORTH); hold(page, 'KeyW', 1.2); page.wait_for_timeout(2200)
    check('the exit lift ends the level with a score screen', js(page, 'c.state') == 'tally' and 'NETWORK CORE' in page.inner_text('#ov'))
    page.screenshot(path=f'{out}/16-tally.png')
    page.click('text=CONTINUE'); page.wait_for_timeout(200)
    check('continue goes on to Level 5, Cold Storage (12-12: it said the Legacy Vault was next)', js(page, 'c.level.def.id') == 'e1m5' and js(page, 'c.state') == 'play', js(page, 'c.level.def.id'))
    # Level 3 -> Level 4 carries health, weapons and ammo; a restart goes back to them
    js(page, 'c.startLevel(2, 1)'); js(page, 'c.freeze(true)'); js(page, "c.player.giveWeapon('grinder')"); js(page, 'c.player.ammo.grounds = 77'); js(page, 'c.player.ammo.pods = 5'); js(page, 'c.player.hp = 58')
    js(page, 'c.tp(56.5, 6.4, a)', NORTH); hold(page, 'KeyW', 1.2); page.wait_for_timeout(2200)
    page.click('text=CONTINUE'); page.wait_for_timeout(300)
    check('Level 3 continues into Level 4 with your kit', js(page, 'c.level.def.id') == 'e1m4' and js(page, 'c.player.owned.grinder') and js(page, 'c.player.ammo.grounds') == 77 and js(page, 'c.player.ammo.pods') == 5 and js(page, 'c.player.hp') == 58,
          (js(page, 'c.level.def.id'), js(page, 'c.player.ammo.grounds'), js(page, 'c.player.hp')))
    js(page, 'c.player.ammo.grounds = 2'); js(page, 'c.player.hp = 9'); page.keyboard.press('KeyP'); page.wait_for_timeout(150)
    page.click('text=RESTART LEVEL'); page.wait_for_timeout(200)
    check('restart puts back what you brought in', js(page, 'c.player.ammo.grounds') == 77 and js(page, 'c.player.hp') == 58)
    # floor select once Level 4 has been reached
    page.keyboard.press('KeyP'); page.wait_for_timeout(100); page.click('text=QUIT TO TITLE'); page.wait_for_timeout(200)
    page.click('text=NEW GAME'); page.wait_for_timeout(150); page.click('text=REGULAR'); page.wait_for_timeout(200)
    ov = page.inner_text('#ov')
    check('after reaching it, the floor list offers Level 4', 'WHICH FLOOR?' in ov and 'NETWORK CORE' in ov, ov.replace('\n', ' | ')[:140])
    page.screenshot(path=f'{out}/17-floors.png')
    page.click('text=NETWORK CORE'); page.wait_for_timeout(300)
    check('picking it starts Level 4 with the Single Shot', js(page, 'c.level.def.id') == 'e1m4' and js(page, 'c.state') == 'play' and not js(page, 'c.player.owned.press'))
    check('desktop console clean', not errs, errs[:4])
    page.close()

    # tablet / phone, landscape, touch
    ctx = b.new_context(viewport={'width': 1024, 'height': 600}, device_scale_factor=2, is_mobile=True, has_touch=True)
    page = ctx.new_page(); errs = watch(page)
    page.goto(URL); page.evaluate("localStorage.setItem('cc.reached', '3')"); page.reload()
    page.wait_for_function('() => window.__cc', timeout=90000); page.wait_for_timeout(1200)
    page.tap('text=NEW GAME'); page.wait_for_timeout(150); page.tap('text=REGULAR'); page.wait_for_timeout(200)
    page.screenshot(path=f'{out}/18-tablet-floors.png')
    page.tap('text=NETWORK CORE'); page.wait_for_timeout(300)
    check('tablet: floor list into Level 4', js(page, 'c.level.def.id') == 'e1m4' and js(page, 'c.state') == 'play')
    check('touch: auto-fire off by default', js(page, 'c.player.autoFire') is False)
    page.tap('#b-auto'); page.wait_for_timeout(100)
    check('touch: AUTO turns auto-fire on', js(page, 'c.player.autoFire') is True)
    clear(page); js(page, 'c.freeze(false)'); js(page, 'c.player.hp = 9999'); js(page, "c.player.giveWeapon('grinder')"); js(page, 'c.player.ammo.grounds = 200'); js(page, 'c.sim(0.5)')
    js(page, 'c.tp(31.5, 42.0, a)', NORTH); js(page, 'c.player.pitch = 0.0')
    pair(page, 31.5, 37.5, True)           # a standing, never-turning auto-fire turret: allow 12 s, since the second twin must circle into the cone (40/40 within 12 s on 12-12)
    for _ in range(48):
        js(page, 'c.sim(0.25)')
        if not js(page, 'window.__pr.a.alive') and not js(page, 'window.__pr.b.alive'): break
    check('tablet: auto-fire with The Grinder clears a Race Condition pair', not js(page, 'window.__pr.a.alive') and not js(page, 'window.__pr.b.alive'),
          (js(page, 'window.__pr.a.hp'), js(page, 'window.__pr.a.down'), js(page, 'window.__pr.b.hp'), js(page, 'window.__pr.b.down')))
    js(page, 'c.tp(10.0, 38.0, -0.4)'); js(page, 'c.freeze(true)'); page.wait_for_timeout(1200)
    page.screenshot(path=f'{out}/19-tablet-patch.png')
    check('tablet console clean', not errs, errs[:4])
    b.close()
srv.shutdown()
print('\nRESULT', 'OK' if not fails else 'FAILED: ' + ', '.join(fails))
sys.exit(1 if fails else 0)
