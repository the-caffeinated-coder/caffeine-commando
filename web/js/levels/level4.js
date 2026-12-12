// Level 4: Network Core. One cell = 1 m. Generated layout (see tools/level4_map.py), hand-placed things.
// A star network: the core atrium is the hub, with a wing off each side.
// Route: arrival lift -> meet-me room (French Press in an open cage) -> core atrium
//        -> west: patch room (The Grinder) -> a cycling firewall -> cable vault (blue badge)
//        -> blue door -> switch hall (Dark Roast) -> ops room (red badge; a router pad back to the atrium)
//        -> red door -> uplink hall, stairs to the mezzanine -> exit lift.
const NORTH = 0, EAST = -Math.PI / 2, WEST = Math.PI / 2;
export default {
  id: 'e1m4', name: 'NETWORK CORE', par: 330,
  triggers: [
    { pickup: 'Z', open: 'A', message: 'BROADCAST STORM!' },
    { pickup: 'u', open: 'a', message: 'SPLIT BRAIN!' },
    { pickup: 'D', open: 'b', message: 'PACKET STORM!' }
  ],
  // walls: char -> texture. floors: char -> zone. doors: D normal, U blue badge, R red badge, S secret, A / a / b ambush.
  // zone extras: tele [x, z, facing] (a router pad), cycle [on s, off s] (the firewall goes live and rests), hurtMsg
  walls: { '#': 'wallSteel', P: 'wallPanel', C: 'wallCage', Q: 'wallCore', W: 'wallPatch', F: 'wallFiber', V: 'wallScreen', E: 'wallExit' },
  doorTex: { A: 'wallPatch', a: 'wallFiber', b: 'wallPanel' },
  zones: {
    '.': { floor: 0, ceil: 3, ftex: 'floorPlate', ctex: 'ceilTile', amb: 0.2 },
    L: { floor: 0, ceil: 3.4, ftex: 'floorLift', ctex: 'ceilTile', amb: 0.3 },
    v: { floor: 0, ceil: 3.6, ftex: 'floorRaised', ctex: 'ceilGrid', amb: 0.16 },
    c: { floor: 0, ceil: 3.6, ftex: 'floorRaised', ctex: 'ceilGrid', amb: 0.12 },
    h: { floor: 0, ceil: 9, ftex: 'floorCore', ctex: 'ceilGrid', amb: 0.12, upper: 'wallPanel' },
    k: { floor: 0.4, ceil: 9, ftex: 'floorCore', ctex: 'ceilGrid', amb: 0.14, side: 'daisEdge', upper: 'wallPanel' },
    p: { floor: 0, ceil: 3.6, ftex: 'floorRaised', ctex: 'ceilGrid', amb: 0.15 },
    f: { floor: 2.2, ceil: 3.6, ftex: 'patchTop', ctex: 'ceilGrid', amb: 0.15, side: 'patchFront' },
    q: { floor: 0, ceil: 3.0, ftex: 'floorPlate', ctex: 'ceilDark', amb: 0.1 },
    '&': { floor: 0, ceil: 2.8, ftex: 'floorPlate', ctex: 'ceilDark', amb: 0.1, secret: true },
    t: { floor: 0, ceil: 2.8, ftex: 'routerPad', ctex: 'ceilDark', amb: 0.1, glow: 0.95, secret: true, tele: [8.0, 2.0, EAST] },
    $: { floor: 0, ceil: 2.8, ftex: 'floorCore', ctex: 'ceilDark', amb: 0.12, secret: true },
    T: { floor: 0, ceil: 2.8, ftex: 'routerPad', ctex: 'ceilDark', amb: 0.12, glow: 0.95, secret: true, tele: [5.5, 28.5, EAST] },
    z: { floor: 0, ceil: 3, ftex: 'firewall', ctex: 'ceilDark', amb: 0.14, glow: 1.0, hurt: [4, 6, 8], cycle: [1.6, 1.6], hurtMsg: 'FIREWALL!' },
    n: { floor: 0, ceil: 3.8, ftex: 'floorPlate', ctex: 'ceilDark', amb: 0.1 },
    r: { floor: 1.0, ceil: 3.8, ftex: 'trayTop', ctex: 'ceilDark', amb: 0.1, side: 'tray' },
    e: { floor: 0.4, ceil: 3.8, ftex: 'floorCore', ctex: 'ceilDark', amb: 0.12, side: 'daisEdge' },
    s: { floor: 0, ceil: 5.0, ftex: 'floorRaised', ctex: 'ceilGrid', amb: 0.13, upper: 'wallPanel' },
    w: { floor: 2.4, ceil: 5.0, ftex: 'rackTop', ctex: 'ceilGrid', amb: 0.13, side: 'switchFront', upper: 'wallPanel' },
    1: { floor: 0.4, ceil: 5.0, ftex: 'boxTop', ctex: 'ceilGrid', amb: 0.13, side: 'serverBox' },
    2: { floor: 0.8, ceil: 5.0, ftex: 'boxTop', ctex: 'ceilGrid', amb: 0.13, side: 'serverBox' },
    3: { floor: 1.2, ceil: 5.0, ftex: 'boxTop', ctex: 'ceilGrid', amb: 0.13, side: 'serverBox' },
    4: { floor: 1.6, ceil: 5.0, ftex: 'boxTop', ctex: 'ceilGrid', amb: 0.13, side: 'serverBox' },
    5: { floor: 2.0, ceil: 5.0, ftex: 'boxTop', ctex: 'ceilGrid', amb: 0.13, side: 'serverBox' },
    '%': { floor: 2.4, ceil: 4.3, ftex: 'grate', ctex: 'ceilDark', amb: 0.1, secret: true, upper: 'wallPanel' },
    m: { floor: 0.3, ceil: 5.0, ftex: 'floorCore', ctex: 'ceilGrid', amb: 0.15, side: 'daisEdge' },
    o: { floor: 0, ceil: 3.4, ftex: 'floorCarpet', ctex: 'ceilTile', amb: 0.2 },
    d: { floor: 0.9, ceil: 3.4, ftex: 'deskTop', ctex: 'ceilTile', amb: 0.2, side: 'desk' },
    g: { floor: 0, ceil: 3.4, ftex: 'routerPad', ctex: 'ceilTile', amb: 0.2, glow: 0.95, tele: [31.5, 22.5, NORTH] },
    x: { floor: 0, ceil: 6.5, ftex: 'floorPlate', ctex: 'ceilGrid', amb: 0.12, upper: 'wallPanel' },
    y: { floor: 2.1, ceil: 6.5, ftex: 'grate', ctex: 'ceilGrid', amb: 0.13, side: 'truss', upper: 'wallPanel' },
    6: { floor: 0.35, ceil: 6.5, ftex: 'grate', ctex: 'ceilGrid', amb: 0.13, side: 'truss', upper: 'wallPanel' },
    7: { floor: 0.7, ceil: 6.5, ftex: 'grate', ctex: 'ceilGrid', amb: 0.13, side: 'truss', upper: 'wallPanel' },
    8: { floor: 1.05, ceil: 6.5, ftex: 'grate', ctex: 'ceilGrid', amb: 0.13, side: 'truss', upper: 'wallPanel' },
    9: { floor: 1.4, ceil: 6.5, ftex: 'grate', ctex: 'ceilGrid', amb: 0.13, side: 'truss', upper: 'wallPanel' },
    0: { floor: 1.75, ceil: 6.5, ftex: 'grate', ctex: 'ceilGrid', amb: 0.13, side: 'truss', upper: 'wallPanel' },
    j: { floor: 2.2, ceil: 6.5, ftex: 'rackTop', ctex: 'ceilGrid', amb: 0.12, side: 'rackFront' },
    l: { floor: 2.1, ceil: 5.4, ftex: 'floorLift', ctex: 'ceilTile', amb: 0.32, exit: true }
  },
  map: [
    "################################################################",
    "#####T$$$$$$$#################EEE###############################",
    "#####T$$$$$$$#################lll###############################",
    "#####T$$$$$$$#################lll###############################",
    "##############################lll###############################",
    "###FFFFFFFFFFFFFFF###PPPPPPPPPDDDPPPPPPPPPP###PPPPVVVVVVVVVPPPP#",
    "###FnnnnneeennnnnF###PyyyyyyyyyyyyyyyyyyyyP###PoooooooooooooooP#",
    "###FnnnnneeennnnnF###PyyyyyyyyyyyyyyyyyyyyP###PoooooooooooooooP#",
    "#qqannnnnnnnnnnnnF###PyyyyyyyyyyyyyyyyyyyyP###PoooooooooooooooP#",
    "#qqannnnnnnnnnnnnF###Pxxxxxxxx0000xxxxxxxxP###PooodddddddddoooP#",
    "###FnnrrrrnnrrrrnF###Pxxxxxxxx9999xxxxxxxxP###PoooooooooooooooP#",
    "###FnnrrrrnnrrrrnF###Pxxjjxxxx8888xxxxjjxxP###PoooooooooooooooP#",
    "###FnnnnnnnnnnnnnF###Pxxjjxxxx7777xxxxjjxxP###PooodddddddddoooP#",
    "#qqannnnnnnnnnnnnF###Pxxjjxxxx6666xxxxjjxxP###PoggooooooooooooP#",
    "#qqannrrrnnnnrrrnF###PxxjjxxxxxxxxxxxxjjxxP###PoggooooooooooooP#",
    "###FnnnnnnnnnnnnnF###PxxxxxxxxxxxxxxxxxxxxP###PoooooooooooooooP#",
    "###FnnnnnnnnnnnnnF###PPPPPPPPPP..PPPPPPPPPP###PPPPPPP..PPPPPPPP#",
    "###FFFFFF...FFFFFF#############..####################..#########",
    "#########zzz###################..###############qqq##..###qqq###",
    "#########zzz###################..###############qqq##..###qqq###",
    "#########zzz########PPPPPPPPPPPRRPPPPPPPPPPP##PPbbbPPDDPPPbbbPP#",
    "#########...########PhhhhhhhhhhhhhhhhhhhhhhP##PsssssssssssssssP#",
    "###WWWWWW...WWWWWW##PhhhhhhhhhhhhhhhhhhhhhhP##PsssssssssssssssP#",
    "###WpppppppppppppW##PhhPPhhhhhhhhhhhhhhPPhhP##PssssssmmmssssssP#",
    "###WpppppppppppppW##PhhPPhhhhhhhhhhhhhhPPhhP##PssssssmmmssssssP#",
    "###WpppppppppppppW##PhhhhhhhhhhhhhhhhhhhhhhP##PssssssmmmssssssP#",
    "#ttWppfffffffffppW##PhhhhhhhhhhhhhhhhhhhhhhP##PsssssssssssssssP#",
    "#ttWpppppppppppppW##PhhhhhhkkkkkkkkkkhhhhhhP##PsssssssssssssssP#",
    "#&&SpppppppppppppW##PhhhhhhkkkkkkkkkkhhhhhhP##PsssssssssssssssP#",
    "#&&WpppppppppppppW##PhhhhhhkkkkkkkkkkhhhhhhP##PsssssssssssssssP#",
    "#&&WppfffffffffppW##PhhhhhhkkkQQQQkkkhhhhhhP##PsswwsswwsswwsssP#",
    "###Wppppppppppppp...DhhhhhhkkkQQQQkkkhhhhhhU...sswwsswwsswwsssP#",
    "###Wppppppppppppp...DhhhhhhkkkQQQQkkkhhhhhhU...sswwsswwsswwsssP#",
    "###WpppppppppppppW##PhhhhhhkkkQQQQkkkhhhhhhP##PsswwsswwsswwsssP#",
    "###WppfffffffffppW##PhhhhhhkkkkkkkkkkhhhhhhP##PsswwsswwsswwsssP#",
    "###WpppppppppppppW##PhhhhhhkkkkkkkkkkhhhhhhP##PsssssssssssssssP#",
    "###WpppppppppppppW##PhhhhhhkkkkkkkkkkhhhhhhP##PsssssssssssssssP#",
    "###WpppppppppppppW##PhhhhhhhhhhhhhhhhhhhhhhP##PsswwsswwsswwsssP#",
    "###WpppppppppppppW##PhhhhhhhhhhhhhhhhhhhhhhP##Psswwsswwssww5ssP#",
    "###WpppppppppppppW##PhhPPhhhhhhhhhhhhhhPPhhP##Psswwsswwssww4ssP#",
    "###WpppppppppppppW##PhhPPhhhhhhhhhhhhhhPPhhP##Psswwsswwssww3ssP#",
    "###WWWAAAWWWAAAWWW##PhhhhhhhhhhhhhhhhhhhhhhP##Psswwsswwssww2ssP#",
    "######qqq###qqq#####PhhhhhhhhhhhhhhhhhhhhhhP##Psswwsswwssww1ssP#",
    "######qqq###qqq#####PPPPPPPPPPPDDPPPPPPPPPPP##PPPPPPPPPPP%%PPPP#",
    "###############################..########################%%#####",
    "#####################PPPPPPPPPP..PPPPPPPPPP##############%%#####",
    "#####################PCCCvvvvvvvvvvvvvvCCCP#####################",
    "#####################PCCCvvvvvvvvvvvvvvccCP#####################",
    "#####################PCCCvvvvvvvvvvvvvvccCP#####################",
    "#####################PCCCvvvvvvvvvvvvvvCCCP#####################",
    "#####################PccCvvvvvvvvvvvvvvCCCP#####################",
    "#####################PcccvvvvvvvvvvvvvvCCCP#####################",
    "#####################PccCvvvvvvvvvvvvvvCCCP#####################",
    "#####################PCCCvvvvvvvvvvvvvvCCCP#####################",
    "#####################PCCCvvvvvvvvvvvvvvCCCP#####################",
    "#####################PCCCvvvvvvvvvvvvvvCCCP#####################",
    "#####################PPPPPPPPPDDDPPPPPPPPPP#####################",
    "##############################LLL###############################",
    "##############################LLL###############################",
    "##############################LLL###############################",
    "################################################################",
    "################################################################"
  ],
  // [kind, x, z, facing (radians, 0 = north)]  g/G/q glitch, w/W/X crawler, o/O/Q pop-up, l/L/J memory leak,
  // c/C/K a Race Condition pair (all / regular+ / espresso)
  // h coffee, H travel mug, b beans, B bean crate, n grounds, N tin of grounds, e pods, E sleeve of pods, F French Press,
  // Z The Grinder, D Dark Roast, u blue badge, r red badge, M desk monitor (decoration)
  things: [
    // arrival lift and meet-me room (French Press in the open cage)
    ['P', 31.5, 58.5, NORTH], ['F', 22.9, 51.5, 0], ['g', 28, 48.5, 3.14], ['G', 35.5, 50.5, 3.14], ['q', 31.5, 47.0, 3.14], ['o', 36.5, 47.5, 3.14],
    ['h', 25.5, 54.6, 0], ['b', 37.6, 54.6, 0], ['b', 39.5, 47.5, 0], ['h', 40.3, 48.4, 0],
    // core atrium
    ['g', 25.5, 27.5, 3.14], ['g', 38.5, 27.0, 3.14], ['g', 26.0, 38.0, 0], ['q', 37.5, 38.5, 0], ['o', 28.0, 28.0, 3.14], ['O', 35.5, 35.5, 0],
    ['l', 22.5, 22.5, 3.14], ['C', 31.5, 24.5, 3.14], ['Q', 28.0, 35.5, 0], ['q', 22.5, 33.5, 1.57],
    ['h', 21.6, 41.5, 0], ['b', 42.3, 21.6, 0], ['h', 31.5, 36.6, 0], ['n', 21.7, 21.7, 0],
    // west: patch room; The Grinder springs the south closets
    ['Z', 10.0, 38.5, 0], ['g', 5.0, 24.5, 3.14], ['g', 15.5, 28.5, 1.57], ['w', 10.0, 32.2, 1.57], ['o', 15.5, 36.5, 1.57], ['O', 4.8, 32.0, 4.71],
    ['q', 8.0, 36.2, 3.14], ['l', 14.8, 24.2, 3.14], ['g', 7.0, 42.8, 0], ['g', 6.3, 43.4, 0], ['q', 7.8, 43.4, 0], ['l', 13.0, 42.7, 0], ['q', 13.8, 43.4, 0],
    ['b', 16.3, 40.3, 0], ['h', 4.4, 40.3, 0], ['n', 15.5, 23.6, 0], ['n', 4.5, 28.5, 0],
    // secret: the router closet, and the dead drop it sends you to
    ['b', 1.5, 30.2, 0], ['N', 11.5, 2.0, 0], ['E', 10.0, 1.4, 0], ['H', 12.0, 2.9, 0], ['B', 9.0, 2.8, 0],
    // the firewall corridor and the cable vault; the blue badge springs the west closets
    ['u', 10.5, 6.5, 0], ['g', 13.0, 8.0, 3.14], ['o', 5.0, 12.5, 4.71], ['Q', 15.5, 12.5, 1.57], ['l', 8.0, 15.5, 0], ['q', 5.5, 7.5, 3.14],
    ['c', 1.5, 8.5, 0], ['g', 1.5, 13.4, 0], ['G', 1.6, 14.4, 0], ['q', 10.0, 15.6, 0],
    ['h', 15.6, 6.4, 0], ['b', 4.5, 15.5, 0], ['n', 10.5, 12.5, 0], ['h', 10.0, 21.5, 0],
    // switch hall: Dark Roast on its plinth springs the north closets
    ['D', 54.5, 24.5, 0], ['o', 47.6, 27.5, 4.71], ['Q', 61.3, 23.5, 1.57], ['g', 51.5, 35.5, 3.14], ['q', 55.5, 36.0, 3.14], ['q', 60.5, 30.0, 1.57],
    ['w', 51.0, 26.0, 3.14], ['L', 48.0, 41.0, 0], ['C', 55.5, 28.3, 3.14], ['Q', 59.5, 35.5, 1.57],
    ['c', 49.5, 18.5, 0], ['l', 58.8, 18.6, 0], ['g', 60.2, 19.3, 0], ['q', 59.5, 18.4, 0],
    ['e', 47.6, 21.6, 0], ['b', 61.3, 41.5, 0], ['n', 51.5, 41.5, 0], ['h', 55.5, 41.6, 0], ['e', 61.3, 21.6, 0],
    // secret: the cable chase above the east stacks
    ['E', 57.5, 44.5, 0], ['H', 58.4, 45.4, 0],
    // ops room: the red badge, and a router pad back to the atrium
    ['r', 60.5, 6.6, 0], ['g', 52.0, 7.0, 3.14], ['g', 59.0, 10.5, 1.57], ['o', 48.5, 7.0, 4.71], ['Q', 60.5, 14.5, 1.57], ['C', 55.5, 14.2, 0], ['q', 53.0, 10.5, 3.14],
    ['h', 61.3, 10.5, 0], ['e', 47.5, 10.5, 0],
    ['M', 51.5, 9.5, 0], ['M', 54.5, 9.5, 0], ['M', 57.5, 9.5, 0], ['M', 53.0, 12.5, 0], ['M', 56.0, 12.5, 0],
    // north corridor and the uplink hall
    ['g', 31.5, 17.0, 3.14],
    ['o', 25.0, 7.0, 3.14], ['O', 39.0, 7.0, 3.14], ['Q', 34.5, 7.0, 3.14], ['g', 27.0, 14.0, 3.14], ['g', 36.0, 14.0, 3.14], ['G', 23.0, 9.5, 1.57],
    ['W', 35.5, 10.5, 3.14], ['L', 28.0, 10.0, 3.14], ['l', 40.5, 14.6, 1.57], ['C', 31.5, 7.0, 3.14], ['K', 27.0, 7.0, 3.14],
    ['h', 22.6, 15.3, 0], ['b', 41.3, 15.3, 0], ['e', 22.6, 6.5, 0], ['n', 41.3, 6.5, 0], ['H', 36.5, 6.5, 0]
  ],
  // [x, y, z, radius, intensity, colour, fixture]  fixture: tube | beacon | lamp | none
  lights: [
    // lift and meet-me room
    [31.5, 3.35, 58.5, 4.5, 0.8, 0xdfeaff, 'tube'], [28, 3.55, 48.5, 7, 0.6, 0xdfeaff, 'tube'], [35, 3.55, 48.5, 7, 0.6, 0xdfeaff, 'tube'], [28, 3.55, 53.5, 7, 0.6, 0xdfeaff, 'tube'], [35, 3.55, 53.5, 7, 0.6, 0xdfeaff, 'tube'],
    [23, 3.0, 51.5, 3, 0.6, 0x4ccc68, 'lamp'], [39.8, 3.0, 47.8, 3, 0.5, 0x4ccc68, 'lamp'],
    // core atrium: the core's glow, high bays, a beacon over each badge door
    [31.5, 2.0, 28.6, 7, 0.9, 0x3fd0e4, 'none'], [31.5, 2.0, 34.4, 7, 0.9, 0x3fd0e4, 'none'], [28.6, 2.0, 31.5, 7, 0.9, 0x3fd0e4, 'none'], [34.4, 2.0, 31.5, 7, 0.9, 0x3fd0e4, 'none'],
    [31.5, 6.5, 28.6, 7, 0.6, 0x3fd0e4, 'none'], [31.5, 6.5, 34.4, 7, 0.6, 0x3fd0e4, 'none'], [28.6, 6.5, 31.5, 7, 0.6, 0x3fd0e4, 'none'], [34.4, 6.5, 31.5, 7, 0.6, 0x3fd0e4, 'none'],
    [25, 8.95, 25, 10, 0.5, 0xcfe4ff, 'tube'], [38, 8.95, 25, 10, 0.5, 0xcfe4ff, 'tube'], [25, 8.95, 38, 10, 0.5, 0xcfe4ff, 'tube'], [38, 8.95, 38, 10, 0.5, 0xcfe4ff, 'tube'],
    [31.5, 3.5, 21.2, 4, 0.8, 0xff3020, 'beacon'], [42.2, 3.5, 31.5, 4, 0.8, 0x3fd0e4, 'beacon'], [21.0, 3.5, 31.5, 4, 0.6, 0xffd23a, 'beacon'],
    // corridors
    [31.5, 2.95, 44.5, 4, 0.6, 0xdfeaff, 'tube'], [18, 2.95, 31.5, 4, 0.6, 0xdfeaff, 'tube'], [45, 2.95, 31.5, 4, 0.6, 0xdfeaff, 'tube'], [31.5, 2.95, 17.8, 4, 0.6, 0xdfeaff, 'tube'], [53.5, 2.95, 17.5, 4, 0.5, 0xdfeaff, 'tube'],
    // patch room
    [7.5, 3.55, 24.5, 7, 0.65, 0xeef6ff, 'tube'], [13.5, 3.55, 24.5, 7, 0.65, 0xeef6ff, 'tube'], [7.5, 3.55, 32.2, 7, 0.6, 0xeef6ff, 'tube'], [13.5, 3.55, 32.2, 7, 0.6, 0xeef6ff, 'tube'],
    [7.5, 3.55, 38.5, 6, 0.55, 0xeef6ff, 'tube'], [13.5, 3.55, 38.5, 6, 0.55, 0xeef6ff, 'tube'], [10, 3.3, 38.5, 3.5, 0.8, 0xffb040, 'lamp'],
    // the router closet and the dead drop
    [1.5, 2.6, 26.6, 3, 0.7, 0x3fd0e4, 'lamp'], [9, 2.75, 2, 5, 0.6, 0x4ccc68, 'tube'], [5.5, 2.6, 2.0, 3, 0.7, 0x3fd0e4, 'lamp'],
    // the firewall: it lights the corridor red
    [10, 1.2, 19, 4.5, 0.9, 0xff3020, 'none'], [10, 2.75, 17.2, 3, 0.8, 0xff3020, 'beacon'], [10, 2.75, 21.8, 3, 0.8, 0xff3020, 'beacon'],
    // cable vault
    [7, 3.75, 8.5, 7, 0.45, 0xdfeaff, 'tube'], [14, 3.75, 8.5, 7, 0.45, 0xdfeaff, 'tube'], [7, 3.75, 14, 7, 0.45, 0xdfeaff, 'tube'], [14, 3.75, 14, 7, 0.45, 0xdfeaff, 'tube'], [10, 3.4, 6.8, 3.5, 0.9, 0x3fd0e4, 'lamp'],
    // switch hall: high bays, LED glow between the stacks, a lamp over the plinth
    [50, 4.95, 24, 9, 0.6, 0xcfe4ff, 'tube'], [58, 4.95, 24, 9, 0.6, 0xcfe4ff, 'tube'], [51.5, 4.95, 35.5, 8, 0.5, 0xcfe4ff, 'tube'], [59.5, 4.95, 35.5, 8, 0.5, 0xcfe4ff, 'tube'],
    [51.5, 1.5, 32, 4, 0.35, 0x4ccc68, 'none'], [55.5, 1.5, 39.5, 4, 0.35, 0x4ccc68, 'none'], [51.5, 1.5, 39.5, 4, 0.35, 0x4ccc68, 'none'], [55.5, 1.5, 32, 4, 0.35, 0x4ccc68, 'none'],
    [54.5, 4.6, 24.5, 4.5, 0.9, 0xffb040, 'lamp'], [57.5, 4.1, 44.5, 3, 0.6, 0x4ccc68, 'lamp'],
    // ops room
    [50, 3.35, 7.5, 7, 0.65, 0xfff2d9, 'tube'], [57, 3.35, 7.5, 7, 0.65, 0xfff2d9, 'tube'], [50, 3.35, 13.5, 7, 0.6, 0xfff2d9, 'tube'], [57, 3.35, 13.5, 7, 0.6, 0xfff2d9, 'tube'],
    [54.5, 2.5, 6.0, 6, 0.6, 0x4ccc68, 'none'], [60.5, 3.0, 6.6, 3, 0.8, 0xff3020, 'lamp'], [48.5, 3.2, 13.5, 3.5, 0.8, 0x3fd0e4, 'lamp'],
    // uplink hall: high bays, aviation beacons, the exit
    [26, 6.45, 11.5, 10, 0.55, 0xcfe4ff, 'tube'], [37, 6.45, 11.5, 10, 0.55, 0xcfe4ff, 'tube'], [31.5, 6.45, 7, 8, 0.5, 0xcfe4ff, 'tube'],
    [22.5, 5, 6.3, 4, 0.8, 0xff3020, 'beacon'], [41, 5, 6.3, 4, 0.8, 0xff3020, 'beacon'], [24.5, 3.0, 12.5, 3, 0.5, 0xffb040, 'lamp'], [38.5, 3.0, 12.5, 3, 0.5, 0xffb040, 'lamp'],
    [31.5, 5.35, 3, 4, 0.9, 0x4ccc68, 'tube']
  ]
};
