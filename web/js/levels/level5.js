// Level 5: Cold Storage. One cell = 1 m. Generated layout (see tools/level5_map.py), hand-placed things.
// The boss level. A lift ride down that gets darker floor by floor, a short slaughterhouse run, then one arena.
// Route: descent lift (its gate opens at the bottom) -> receiving bay (French Press)
//        -> kill floor: server racks on meat hooks, a red gutter (The Grinder on a steel table springs the west closets)
//        -> east into the cold room (Dark Roast; the red badge springs the north closets)
//        -> red door -> the chute, stairs down -> the gate drops shut behind you -> the arena and the Code Breaker
//        -> when he's down the lights come up and the exit lift behind his dais opens.
// GORE ON swaps the textures named here for their 'Gore' versions (blood in place of red coolant) and the
// hanging servers for carcasses (see main.js and things.js). It is off by default.
const NORTH = 0, EAST = -Math.PI / 2, WEST = Math.PI / 2, SOUTH = Math.PI;
export default {
  id: 'e1m5', name: 'COLD STORAGE', par: 240,
  descent: { floors: 5, door: 'X' },          // the lift ride down: one step darker per floor, then door X opens
  arena: { gate: 'G', exit: 'b' },            // gate G starts open and drops shut when you're in; b opens when the boss is down
  fog: [0x060102, 3, 34],
  triggers: [
    { pickup: 'Z', open: 'A', message: 'FRESH MEAT!' },
    { pickup: 'r', open: 'a', message: 'COLD START!' }
  ],
  // walls: char -> texture. floors: char -> zone. doors: D normal, R red badge, S secret, A / a ambush,
  // X the descent lift's gate, G the arena gate (open at the start), b the exit lift.
  walls: { '#': 'wallSteel', H: 'wallShaft', T: 'wallTileK', N: 'wallSign', F: 'wallFrost', C: 'wallCrypt', P: 'pillarCrypt' },
  doorTex: { A: 'wallTileK', a: 'wallFrost', X: 'liftGate', b: 'liftGate', G: 'gateCrypt' },
  zones: {
    L: { floor: 0, ceil: 3.4, ftex: 'floorLift', ctex: 'ceilDark', amb: 0.12 },
    '.': { floor: 0, ceil: 3.6, ftex: 'floorKill', ctex: 'ceilDark', amb: 0.1 },
    v: { floor: 0.9, ceil: 3.6, ftex: 'tableTop', ctex: 'ceilDark', amb: 0.1, side: 'tableSide' },
    '&': { floor: 0, ceil: 2.8, ftex: 'floorTile', ctex: 'ceilTile', amb: 0.16, secret: true },
    k: { floor: 0, ceil: 4.2, ftex: 'floorKill', ctex: 'ceilRail', amb: 0.08, side: 'gutterSide' },
    '~': { floor: -0.25, ceil: 4.2, ftex: 'gutter', ctex: 'ceilRail', amb: 0.1 },
    t: { floor: 0.9, ceil: 4.2, ftex: 'tableTop', ctex: 'ceilRail', amb: 0.08, side: 'tableSide' },
    q: { floor: 0, ceil: 3.0, ftex: 'floorKill', ctex: 'ceilDark', amb: 0.06 },
    '-': { floor: 0, ceil: 3.0, ftex: 'floorKill', ctex: 'ceilDark', amb: 0.08 },
    f: { floor: 0, ceil: 3.4, ftex: 'floorFrost', ctex: 'ceilFrost', amb: 0.13 },
    $: { floor: 0, ceil: 2.8, ftex: 'floorFrost', ctex: 'ceilFrost', amb: 0.12, secret: true },
    0: { floor: 0, ceil: 2.6, ftex: 'floorCrypt', ctex: 'ceilDark', amb: 0.07, side: 'stepCrypt' },
    1: { floor: -0.35, ceil: 2.6, ftex: 'floorCrypt', ctex: 'ceilDark', amb: 0.07, side: 'stepCrypt' },
    2: { floor: -0.7, ceil: 2.6, ftex: 'floorCrypt', ctex: 'ceilDark', amb: 0.07, side: 'stepCrypt' },
    3: { floor: -1.05, ceil: 2.6, ftex: 'floorCrypt', ctex: 'ceilDark', amb: 0.07, side: 'stepCrypt' },
    4: { floor: -1.4, ceil: 2.6, ftex: 'floorCrypt', ctex: 'ceilDark', amb: 0.07, side: 'stepCrypt' },
    x: { floor: -1.4, ceil: 8.6, ftex: 'floorCrypt', ctex: 'ceilCrypt', amb: 0.09, upper: 'wallCrypt', arena: true },
    y: { floor: -1.4, ceil: 8.6, ftex: 'floorCrypt', ctex: 'ceilCrypt', amb: 0.09, upper: 'wallCrypt' },
    d: { floor: -1.0, ceil: 8.6, ftex: 'floorDais', ctex: 'ceilCrypt', amb: 0.07, side: 'daisSide', upper: 'wallCrypt', arena: true },
    l: { floor: -1.0, ceil: 2.4, ftex: 'floorLift', ctex: 'ceilDark', amb: 0.22, exit: true }
  },
  map: [
    "###################HHHHH##################################",
    "###################HlllH##################################",
    "###################HlllH##################################",
    "###################HlllH##################################",
    "#######CCCCCCCCCCCCCbbbCCCCCCCCCCCCC######################",
    "#######CxxxxxxxxxdddddddddxxxxxxxxxC######################",
    "#######CxxxxxxxxxdddddddddxxxxxxxxxC######################",
    "#######CxxxxxxxxxdddddddddxxxxxxxxxC######################",
    "#######CxxxxxxxxxdddddddddxxxxxxxxxC######################",
    "#######CxxxxPPxxxxxxxxxxxxxxxPPxxxxC######################",
    "#######CxxxxPPxxxxxxxxxxxxxxxPPxxxxC######################",
    "#######CxxxxxxxxxxxxxxxxxxxxxxxxxxxC######################",
    "#######CxxxxxxxxxxxxxxxxxxxxxxxxxxxC######################",
    "#######CxxxxxxxxxxxxxxxxxxxxxxxxxxxC######################",
    "#######CxxxxPPxxxxxxxxxxxxxxxPPxxxxC######################",
    "#######CxxxxPPxxxxxxxxxxxxxxxPPxxxxC######################",
    "#######CxxxxxxxxxxxxxxxxxxxxxxxxxxxC######################",
    "#######CxxxxxxxxxxxxxxxxxxxxxxxxxxxC######################",
    "#######CxxxxxxxxxxxxxxxxxxxxxxxxxxxC######################",
    "#######CxxxxPPxxxxxxxxxxxxxxxPPxxxxC######################",
    "#######CxxxxPPxxxxxxxxxxxxxxxPPxxxxC######################",
    "#######CxxxxxxxxxxxxxxxxxxxxxxxxxxxC######################",
    "#######CyyyyyyyyyyyyyyyyyyyyyyyyyyyC######################",
    "#######CyyyyyyyyyyyyyyyyyyyyyyyyyyyC######################",
    "#######CCCCCCCCCCCCCGGGCCCCCCCCCCCCC######################",
    "###################C444C##################################",
    "###################C333C##################################",
    "###################C222C##################################",
    "###################C111C##################################",
    "###################C000C##################FFFFFFFFFFF#####",
    "#####TTTTTTTTTTTTTTTRRRTTTTTTTTTTTTTTT####FqqqFFFqqqF#####",
    "#####TkkkkkkkkkkkkkkkkkkkkkkkkktttkkkT####FqqqFFFqqqF#####",
    "##TTTTkkkkkkkkkkkkkkkkkkkkkkkkktttkkkT#FFFFaaaFFFaaaFFF###",
    "##TqqTkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkT#FffffffffffffffF###",
    "##TqqAkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkT#FffffffffffffffF###",
    "##TqqAkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkT#FffffffffffffffF###",
    "##TqqTkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkT#FffffffffffffffF###",
    "##TTTTkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkT#FffffffffffffffFFFF",
    "#####Tk~~~~~~~~~~~~~~~~~~~~~~~~~~~~~kT#FffffffffffffffF$$F",
    "#####TkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkT#FffffffffffffffF$$F",
    "##TTTTkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk--DffffffffffffffS$$F",
    "##TqqTkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk--DffffffffffffffF$$F",
    "##TqqAkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkT#FffffffffffffffF$$F",
    "##TqqAkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkT#FffffffffffffffFFFF",
    "##TqqTkkktttkkkkkkkkkkkkkkkkkkkkkkkkkT#FffffffffffffffF###",
    "##TTTTkkktttkkkkkkkkkkkkkkkkkkkkkkkkkT#FffffffffffffffF###",
    "#####TkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkT#FffffffffffffffF###",
    "#####TTTTTTTTTTTNNTTDDDTNNTTTTTTTTTTTT#FFFFFFFFFFFFFFFF###",
    "##############T.................T#########################",
    "#########TTTTTT............vvv..T#########################",
    "#########T&&&&T.................T#########################",
    "#########T&&&&T.................T#########################",
    "#########T&&&&S.................T#########################",
    "#########T&&&&T.................T#########################",
    "#########T&&&&T...vv............T#########################",
    "#########TTTTTT...vv............T#########################",
    "##############TTTTTHXXXHTTTTTTTTT#########################",
    "###################HLLLH##################################",
    "###################HLLLH##################################",
    "###################HLLLH##################################",
    "###################HHHHH##################################",
    "##########################################################"
  ],
  // [kind, x, z, facing (radians, 0 = north)]  g/G/q glitch, w/W/X crawler, o/O/Q pop-up, c/C/K a Race Condition pair,
  // V the Code Breaker (every difficulty; he wakes only when you're in the arena)
  // h coffee, H travel mug, b beans, B bean crate, n grounds, N tin of grounds, e pods, E sleeve of pods, F French Press,
  // Z The Grinder, D Dark Roast, r red badge
  // decorations: k a server rack on a meat hook (GORE ON: a bloody one), j a gutted tower on a hook (GORE ON: a carcass), i an empty hook
  things: [
    // the descent lift and the receiving bay (French Press)
    ['P', 21.5, 58.5, NORTH], ['F', 16.6, 49.2, 0], ['g', 25.5, 50.5, SOUTH], ['g', 17.5, 52.8, EAST], ['q', 29.5, 53.0, WEST],
    ['h', 30.5, 54.5, 0], ['b', 28.0, 49.8, 0], ['i', 15.8, 54.4, 0], ['i', 29.6, 50.0, 0], ['k', 30.0, 51.5, 0],
    // secret: the butchers' break room
    ['H', 11.0, 51.0, 0], ['B', 12.4, 53.6, 0], ['h', 10.7, 53.8, 0],
    // the kill floor: hooks on the rails, a gutter across the middle; The Grinder on its table springs the west closets
    ['k', 8, 33, 0], ['j', 11, 33, 0], ['k', 14, 33, 0], ['j', 17, 33, 0], ['k', 25, 33, 0], ['j', 28, 33, 0], ['k', 35, 34.6, 0],
    ['j', 9.5, 35, 0], ['k', 15.5, 35, 0], ['j', 26.5, 35, 0], ['k', 32.5, 35, 0],
    ['k', 9.5, 41, 0], ['j', 15.5, 41, 0], ['k', 26.5, 41, 0], ['j', 32.5, 41, 0],
    ['j', 8, 43, 0], ['k', 14, 43, 0], ['j', 17, 43, 0], ['k', 25, 43, 0], ['j', 28, 43, 0], ['k', 31, 43, 0], ['j', 34, 43, 0],
    ['g', 14.5, 37.0, SOUTH], ['g', 27.5, 36.5, SOUTH], ['g', 11.0, 40.0, EAST], ['G', 30.0, 44.6, WEST], ['o', 23.5, 34.0, SOUTH], ['O', 18.5, 40.5, SOUTH],
    ['w', 21.5, 32.5, SOUTH], ['q', 8.0, 31.8, SOUTH], ['Q', 33.5, 39.8, WEST],
    ['Z', 10.0, 44.5, 0], ['h', 6.6, 31.6, 0], ['n', 35.5, 31.6, 0], ['b', 35.5, 45.6, 0], ['e', 32.0, 32.6, 0], ['h', 23.6, 45.7, 0],
    ['g', 3.5, 34.0, EAST], ['G', 3.6, 35.6, EAST], ['q', 4.0, 33.4, EAST], ['W', 3.5, 42.8, EAST], ['q', 4.0, 44.2, EAST],
    // the cold room: Dark Roast by the door; the red badge springs the north closets
    ['D', 41.5, 45.0, 0], ['r', 52.6, 34.0, 0],
    ['j', 43, 37, 0], ['k', 46, 37, 0], ['j', 49, 37, 0], ['j', 52, 37.5, 0], ['k', 44.5, 43, 0], ['j', 47.5, 43, 0], ['j', 50.5, 43, 0],
    ['g', 46.5, 40.0, WEST], ['G', 50.0, 45.0, WEST], ['o', 47.5, 34.5, SOUTH], ['q', 52.0, 41.0, WEST], ['K', 45.5, 35.2, SOUTH],
    ['e', 40.6, 33.6, 0], ['h', 53.3, 45.6, 0], ['B', 48.0, 45.6, 0], ['n', 53.3, 39.0, 0],
    ['c', 44.0, 30.8, SOUTH], ['g', 50.0, 30.7, SOUTH], ['G', 50.9, 31.3, SOUTH],
    // secret: the backup freezer behind a cracked frost panel
    ['E', 55.5, 39.0, 0], ['N', 56.0, 41.4, 0], ['H', 55.5, 42.2, 0],
    // the chute
    ['g', 20.8, 26.4, SOUTH], ['h', 22.4, 29.5, 0],
    // the arena: the Code Breaker on his dais; health and ammo round the edges
    ['V', 21.5, 6.6, SOUTH],
    ['H', 9.0, 6.0, 0], ['E', 9.2, 12.0, 0], ['h', 9.0, 17.5, 0], ['N', 9.0, 22.6, 0], ['B', 10.5, 23.0, 0],
    ['H', 34.0, 6.0, 0], ['E', 33.8, 12.0, 0], ['h', 34.0, 17.5, 0], ['N', 34.0, 22.6, 0], ['e', 32.5, 23.0, 0]
  ],
  // [x, y, z, radius, intensity, colour, fixture]  fixture: tube | beacon | lamp | none. Steady light only: nothing flickers outside the lift.
  lights: [
    // the descent lift
    [21.5, 3.35, 58.5, 4.5, 0.45, 0xdfeaff, 'tube'],
    // receiving bay: dim red, a warm lamp over each sign
    [21.5, 3.55, 51.5, 7, 0.42, 0xff4030, 'tube'], [17.5, 3.3, 52.5, 5, 0.35, 0xff3020, 'lamp'], [28.5, 3.3, 52.5, 5, 0.35, 0xff3020, 'lamp'],
    [17.0, 3.45, 48.5, 3, 0.8, 0xffb040, 'none'], [25.0, 3.45, 48.5, 3, 0.8, 0xffb040, 'none'],
    // the break room (secret): a homely light
    [11.5, 2.75, 52.0, 4.5, 0.6, 0xfff2d9, 'tube'],
    // kill floor: red tubes over the rails, the gutter's glow, the closets
    [10, 4.15, 34, 7, 0.5, 0xff3a2a, 'tube'], [21.5, 4.15, 34, 7, 0.5, 0xff3a2a, 'tube'], [33, 4.15, 34, 7, 0.5, 0xff3a2a, 'tube'],
    [10, 4.15, 42, 7, 0.5, 0xff3a2a, 'tube'], [21.5, 4.15, 42, 7, 0.5, 0xff3a2a, 'tube'], [33, 4.15, 42, 7, 0.5, 0xff3a2a, 'tube'],
    [14, 0.6, 38.5, 5, 0.35, 0xff2020, 'none'], [28, 0.6, 38.5, 5, 0.35, 0xff2020, 'none'],
    [10, 3.6, 45.0, 3, 0.6, 0xffb040, 'lamp'], [3.5, 2.75, 34.5, 2.5, 0.35, 0xff3020, 'lamp'], [3.5, 2.75, 42.5, 2.5, 0.35, 0xff3020, 'lamp'],
    // the cold room: cold white, a red lamp over the badge
    [43.5, 3.35, 36.5, 7, 0.5, 0xbfe8ff, 'tube'], [50.5, 3.35, 36.5, 7, 0.5, 0xbfe8ff, 'tube'], [43.5, 3.35, 43.5, 7, 0.5, 0xbfe8ff, 'tube'], [50.5, 3.35, 43.5, 7, 0.5, 0xbfe8ff, 'tube'],
    [52.6, 3.0, 34.0, 3, 0.7, 0xff3020, 'lamp'], [41.5, 3.0, 45.0, 3, 0.6, 0xffb040, 'lamp'], [44, 2.75, 30.5, 2.5, 0.3, 0x3fd0e4, 'lamp'], [50, 2.75, 30.5, 2.5, 0.3, 0x3fd0e4, 'lamp'],
    [55.5, 2.75, 40.0, 3.5, 0.6, 0x3fd0e4, 'lamp'],
    // the chute
    [20.2, 2.3, 28.5, 3.5, 0.55, 0xff3020, 'beacon'], [22.8, 2.3, 25.8, 3.5, 0.45, 0xff3020, 'beacon'],
    // the arena: red sconces on the walls, a cold light high over the nave, a red glow round the dais. Nothing flickers.
    [8.3, 1.6, 7, 7, 0.65, 0xff3020, 'beacon'], [8.3, 1.6, 12, 7, 0.65, 0xff3020, 'beacon'], [8.3, 1.6, 17, 7, 0.65, 0xff3020, 'beacon'], [8.3, 1.6, 22, 7, 0.65, 0xff3020, 'beacon'],
    [34.7, 1.6, 7, 7, 0.65, 0xff3020, 'beacon'], [34.7, 1.6, 12, 7, 0.65, 0xff3020, 'beacon'], [34.7, 1.6, 17, 7, 0.65, 0xff3020, 'beacon'], [34.7, 1.6, 22, 7, 0.65, 0xff3020, 'beacon'],
    [21.5, 8.0, 11, 14, 0.42, 0xbfc8d8, 'none'], [21.5, 8.0, 19, 14, 0.4, 0xbfc8d8, 'none'],
    [21.5, 0.2, 9.2, 6, 0.6, 0xff2a2a, 'none'], [21.5, 5.5, 6.8, 7, 0.35, 0xcfe4ff, 'none'],
    [20.0, 1.6, 23.6, 3, 0.6, 0xff3020, 'beacon'], [23.0, 1.6, 23.6, 3, 0.6, 0xff3020, 'beacon'],
    // the exit lift: green, the way out
    [21.5, 2.35, 2.0, 4, 0.8, 0x4ccc68, 'tube']
  ]
};
