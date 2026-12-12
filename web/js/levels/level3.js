// Level 3: Cooling Plant. One cell = 1 m. Generated layout (see tools/level3_map.py), hand-placed things.
// Route: arrival lift -> locker room (French Press) -> chiller hall (stairs to a catwalk over the chillers)
//        -> pump room (The Grinder, hot coolant) -> cooling-tower yard, outdoors -> water treatment (yellow badge)
//        -> stairwell that drops onto the catwalk -> yellow door -> control room -> pipe gallery -> exit lift.
export default {
  id: 'e1m3', name: 'COOLING PLANT', par: 300,
  triggers: [
    { pickup: 'Z', open: 'A', message: 'PRESSURE DROP!' },
    { pickup: 'y', open: 'a', message: 'COOLANT LEAK!' }
  ],
  // walls: char -> texture. floors: char -> zone. doors: D normal, Y yellow badge, S secret, A / a ambush.
  // zone extras: hurt (damage per tick while standing in it), glow (fixed floor light), sky (open sky, no fog)
  walls: { '#': 'wallSteel', P: 'wallPlant', F: 'wallFacade', K: 'wallLocker', I: 'wallPipes', T: 'wallTile', B: 'wallConcrete', V: 'wallScreen', E: 'wallExit' },
  doorTex: { A: 'wallPlant', a: 'wallTile' },
  zones: {
    '.': { floor: 0, ceil: 3, ftex: 'floorPlate', ctex: 'ceilTile', amb: 0.2 },
    L: { floor: 0, ceil: 3.4, ftex: 'floorLift', ctex: 'ceilTile', amb: 0.3 },
    v: { floor: 0, ceil: 3.2, ftex: 'floorTile', ctex: 'ceilTile', amb: 0.24 },
    f: { floor: 0.45, ceil: 3.2, ftex: 'benchTop', ctex: 'ceilTile', amb: 0.24, side: 'bench' },
    '&': { floor: 0, ceil: 2.6, ftex: 'floorPlate', ctex: 'ceilDark', amb: 0.12, secret: true },
    h: { floor: 0, ceil: 7, ftex: 'floorSealed', ctex: 'ceilTruss', amb: 0.14, side: 'stepEdge', upper: 'wallPlant' },
    w: { floor: 2.8, ceil: 7, ftex: 'grate', ctex: 'ceilTruss', amb: 0.15, side: 'truss', upper: 'wallPlant' },
    1: { floor: 0.35, ceil: 7, ftex: 'grate', ctex: 'ceilTruss', amb: 0.15, side: 'truss', upper: 'wallPlant' },
    2: { floor: 0.7, ceil: 7, ftex: 'grate', ctex: 'ceilTruss', amb: 0.15, side: 'truss', upper: 'wallPlant' },
    3: { floor: 1.05, ceil: 7, ftex: 'grate', ctex: 'ceilTruss', amb: 0.15, side: 'truss', upper: 'wallPlant' },
    4: { floor: 1.4, ceil: 7, ftex: 'grate', ctex: 'ceilTruss', amb: 0.15, side: 'truss', upper: 'wallPlant' },
    5: { floor: 1.75, ceil: 7, ftex: 'grate', ctex: 'ceilTruss', amb: 0.15, side: 'truss', upper: 'wallPlant' },
    6: { floor: 2.1, ceil: 7, ftex: 'grate', ctex: 'ceilTruss', amb: 0.15, side: 'truss', upper: 'wallPlant' },
    7: { floor: 2.45, ceil: 7, ftex: 'grate', ctex: 'ceilTruss', amb: 0.15, side: 'truss', upper: 'wallPlant' },
    8: { floor: 2.8, ceil: 7, ftex: 'grate', ctex: 'ceilTruss', amb: 0.15, side: 'truss', upper: 'wallPlant' },
    9: { floor: 3.15, ceil: 7, ftex: 'grate', ctex: 'ceilTruss', amb: 0.15, side: 'truss', upper: 'wallPlant' },
    j: { floor: 3.5, ceil: 6.1, ftex: 'floorPlate', ctex: 'ceilTile', amb: 0.18, side: 'stepEdge', upper: 'wallConcrete' },
    C: { floor: 2.6, ceil: 7, ftex: 'chillerTop', ctex: 'ceilTruss', amb: 0.14, side: 'chiller', upper: 'wallPlant' },
    H: { floor: 1.0, ceil: 7, ftex: 'pipeTop', ctex: 'ceilTruss', amb: 0.14, side: 'pipeRack' },
    '%': { floor: 2.8, ceil: 5.0, ftex: 'grate', ctex: 'ceilDark', amb: 0.12, secret: true },
    p: { floor: 0, ceil: 4.4, ftex: 'floorSealed', ctex: 'ceilDark', amb: 0.11, side: 'stepEdge' },
    g: { floor: -0.3, ceil: 4.4, ftex: 'coolant', ctex: 'ceilDark', amb: 0.12, hurt: [3, 4, 5], glow: 0.75 },
    G: { floor: 0, ceil: 4.4, ftex: 'grate', ctex: 'ceilDark', amb: 0.13, side: 'stepEdge' },
    k: { floor: 0.1, ceil: 4.4, ftex: 'floorPlate', ctex: 'ceilDark', amb: 0.13, side: 'stepEdge' },
    m: { floor: 1.2, ceil: 4.4, ftex: 'pumpTop', ctex: 'ceilDark', amb: 0.11, side: 'pump' },
    q: { floor: 0, ceil: 3.0, ftex: 'floorPlate', ctex: 'ceilDark', amb: 0.1 },
    y: { floor: 0, ceil: 10, ftex: 'floorYard', ctex: 'skyNight', amb: 0.17, sky: true, side: 'wallConcrete' },
    t: { floor: 6.5, ceil: 10, ftex: 'towerTop', ctex: 'skyNight', amb: 0.17, sky: true, side: 'louver' },
    b: { floor: -0.4, ceil: 10, ftex: 'water', ctex: 'skyNight', amb: 0.17, sky: true },
    r: { floor: 1.1, ceil: 10, ftex: 'pipeTop', ctex: 'skyNight', amb: 0.17, sky: true, side: 'pipeRack' },
    $: { floor: 0, ceil: 3.0, ftex: 'floorYard', ctex: 'ceilDark', amb: 0.08, secret: true },
    n: { floor: 0, ceil: 4.0, ftex: 'floorTile', ctex: 'ceilTile', amb: 0.24 },
    u: { floor: 2.4, ceil: 4.0, ftex: 'tankTop', ctex: 'ceilTile', amb: 0.24, side: 'tank' },
    o: { floor: 2.8, ceil: 5.8, ftex: 'floorCarpet', ctex: 'ceilTile', amb: 0.22, upper: 'wallPlant' },
    d: { floor: 3.7, ceil: 5.8, ftex: 'deskTop', ctex: 'ceilTile', amb: 0.22, side: 'desk' },
    z: { floor: 3.9, ceil: 5.0, ftex: 'floorPlate', ctex: 'ceilTile', amb: 0.2, side: 'wallPlant', upper: 'wallPlant' },
    i: { floor: 2.8, ceil: 5.4, ftex: 'grate', ctex: 'ceilDark', amb: 0.12 },
    x: { floor: 2.8, ceil: 5.8, ftex: 'floorTile', ctex: 'ceilTile', amb: 0.24 },
    l: { floor: 2.8, ceil: 6.2, ftex: 'floorLift', ctex: 'ceilTile', amb: 0.32, exit: true }
  },
  map: [
    "################################################################",
    "#######################################################EEE######",
    "##FFFFFFFFFFFFFFFFFFFFFFFFFFFFTTTTTTTTTTTTTTTTT########lll######",
    "#$$ytttttttyyyytttttttyyyyyyyFnnnnnnnnnnnnnnnnT########lll######",
    "#$$ytttttttyyyytttttttyyyyyyyFnnuuunnuuunnnnnnaqq######lll######",
    "#$$ytttttttyyyytttttttyyyyyyyFnnuuunnuuunnnnnnaqq##PPPPDDDPPPPP#",
    "##FytttttttyyyytttttttyyyyyyyFnnuuunnuuunnnnnnaqq##PxxxxxxxxxxP#",
    "##FytttttttyyyytttttttyyyyyyyDnnnnnnnnnnnnnnnnT####PxxxxxxxxxxP#",
    "##FytttttttyyyytttttttyyyyyyyDnnnnnnnnnnnnnnnnT####PxxxxxxxxxxP#",
    "##FytttttttyyyytttttttyyyyyyyFnnuunnnnnnnnnnnnaqq##PxxxxxxxxxxP#",
    "##FybbbbbbbbbbbbbbbbbbyyyyyyyFnnuunnnnnnnnnnnnaqq##PxxxxxxxxxxP#",
    "##FybbbbbbbbbbbbbbbbbbyyyyyyyFnnnnnnnnnnnnnnnnaqq##PxxxxxxxxxxP#",
    "##FybbbbbbbbbbbbbbbbbbyyyyyyyFnnnnnnnnnnnnnnnnT####PxxxxxxxxxxP#",
    "##FybbbbbbbbbbbbbbbbbbyyyyyyyFTDDTTTTTTTTTTTTTT####PxxxxxxxxxxP#",
    "##FyyyyyyyyyyyyyyyyyyyyyyyyyyFB..B######IIIIIIIIIIIIIIIDDIPPPPP#",
    "##FyyyyyyyyyyyyyyyyyyyyyyyyyyFB11B######IiiiiiiiiiiiiiiiiI######",
    "##FyyyyyyyyyyyyyyyyyyyyyyyyyyFB22B######IiiiiiiiiiiiiiiiiI######",
    "##FyyyyyyyyyyyyyyyyyyyyyyyyyyFB33B######IiiIIIIIIIIIIIIIII######",
    "##FyyyyyyyyyyyyyyyyyyyyyyyyyyFB44B######IiiI####################",
    "##FyrrrryyyyrrrrrrrrrrrrryyyyFB55B######IiiI####################",
    "##FyrrrryyyyrrrrrrrrrrrrryyyyFB66B##PPVVVDDVVVVPP###############",
    "##FyyyyyyyyyyyyyyyyyyyyyyyyyyFB77B##PoooooooooooP###############",
    "##FyyyyyyyyyyyyyyyyyyyyyyyyyyFB88B##PoooooooooooP###############",
    "##FyyyyyyyyyyyyyyyyyyyyyyyyyyFB99B##PooddddddoooP###############",
    "##FyyyyyyyyyyyyyyyyyyyyyyyyyyFBjjB##PoooooooooooP###############",
    "##FyyyyyyyyyyyyyyyyyyyyyyyyyyFBjjB##PoooooooooooP###############",
    "##FyyyyyyyyyyyyyyyyyyyyyyyyyyFBjjB##PoooooooooooP###############",
    "##FFFFFFFDDFFFFFFFFFFFFFFFFFFFBjjB##PooddddddoooP###############",
    "#########..###########%%%%####BjjB##PoooooooooooP###############",
    "#########..###########%%%%####BjjB##PoooooooooooP###############",
    "##PPPPPPPDDPPPPPPPP##PPSPPPPPPPjjPPPPPzzzzzzPYYPPPP#############",
    "##PpppppppppppppppP##PwwwwwwwwwwwwwwwwwwwwwwwwwwwwP#############",
    "##PpppppppppppppppP##PwwwwwwwwwwwwwwwwwwwwwwwwwwwwP#############",
    "##PpmmpppppppmmpppP##PhhhhCCCCCCChhhhCCCCCCChhhhwwP#############",
    "##PpmmpppppppmmpppP##PhhhhCCCCCCChhhhCCCCCCChhhhwwP#############",
    "##PpppppppppppppppP##PhhhhCCCCCCChhhhCCCCCCChhhhwwP#############",
    "##PpmmpppppppmmpppP##PhhhhhhhhhhhhhhhhhhhhhhhhhhwwP#####&&&#####",
    "##PpmmpppppppmmpppP##PhhhhhhhhhhhhhhhhhhhhhhhhhhwwP#####&&&#####",
    "##PpppppppppppppppP##Phhhhhhhhhhhhhhhhhhhhhhhhhh77P#####&&&#####",
    "##PgggggggggggGGggP##Phhhhhhhhhhhhhhhhhhhhhhhhhh66PPPPPPPSPPPPPP",
    "##PgggkkggggggGGggP##Phhhhhhhhhhhhhhhhhhhhhhhhhh55PvvvvvvvvvvvvK",
    "##PgggkkggggggGGggP##PhhhhCCCCCCChhhhCCCCCCChhhh44PvvvvvvvvvvvvK",
    "##PgggggggggggGGggP##PhhhhCCCCCCChhhhCCCCCCChhhh33PvvvvvvvvvvvvK",
    "##PpppppppppppppppP##PhhhhCCCCCCChhhhCCCCCCChhhh22PvvvvvvvvvvvvK",
    "##PppmmpppmmppppppP##Phhhhhhhhhhhhhhhhhhhhhhhhhh11PvvvvvvvffffvK",
    "##PppmmpppmmppppppP##PhhhhhhhhhhhhhhhhhhhhhhhhhhhhPvvvvvvvvvvvvK",
    "##Pppppppppppppppp...DhhhhhhhhhhhhhhhhhhhhhhhhhhhhDvvvvvvvvvvvvK",
    "##Pppppppppppppppp...DhhhhhhhhhhhhhhhhhhhhhhhhhhhhDvvvvvvvvvvvvK",
    "##PppmmpppmmppppppP##PhhhhhhhhhhhhhhhhhhhhhhhhhhhhPvvvvvvvvvvvvK",
    "##PppmmpppmmppppppP##PhhhhhhhhhhhhhhhhhhhhhhhhhhhhPPPPPPDDDPPPPP",
    "##PpppppppppppppppP##PhHHHHHHHHHHHHHHHHHHHHHHHHHhhP#####LLL#####",
    "##PPAAAPPPPPPAAAPPP##PPPPPPPPPPPPPPPPPPPPPPPPPPPPPP#####LLL#####",
    "####qqq######qqq########################################LLL#####",
    "####qqq######qqq################################################",
    "################################################################",
    "################################################################"
  ],
  // [kind, x, z, facing (radians, 0 = north)]  g/G/q glitch, w/W/X crawler, o/O/Q pop-up, l/L/J memory leak (all / regular+ / espresso)
  // h coffee, H travel mug, b beans, B bean crate, n grounds, N tin of grounds, F French Press, Z The Grinder,
  // y yellow badge, m coffee machine (solid), d chemical drum (solid), M desk monitor (decoration)
  things: [
    // arrival lift and locker room (French Press on the bench)
    ['P', 57.5, 51.5, 0], ['g', 53, 41.5, 3.14], ['G', 61, 41.5, 3.14], ['F', 59.5, 44.5, 0], ['h', 52.5, 47.5, 0], ['b', 62, 47.6, 0],
    ['m', 61.6, 40.6, 0],
    // secret closet behind the bench wall
    ['H', 57.5, 37, 0], ['B', 56.6, 36.6, 0], ['n', 58.4, 37.6, 0],
    // chiller hall: floor
    ['g', 30.5, 47.5, 0], ['q', 40.5, 46.5, 0], ['g', 24, 38.5, 4.71], ['q', 45.5, 39.5, 1.57], ['o', 34.5, 34, 3.14], ['Q', 23.5, 44.5, 4.71],
    ['Q', 34.5, 42, 3.14], ['o', 45.5, 44.5, 1.57], ['W', 30, 38.5, 4.71], ['l', 24.5, 35, 3.14], ['h', 47.5, 48.5, 0], ['b', 22.8, 48.5, 0],
    ['n', 36, 46.5, 0], ['b', 35, 39.5, 0], ['h', 22.8, 36, 0],
    // chiller hall: catwalk and chiller tops
    ['g', 27.5, 31.6, 3.14], ['q', 40.5, 31.8, 3.14], ['O', 44.5, 31.5, 3.14], ['q', 29, 34.2, 3.14], ['h', 29.5, 34.8, 0], ['n', 40.5, 34, 0],
    ['b', 48.5, 34.5, 0],
    // secret closet off the west end of the catwalk
    ['H', 22.6, 28.6, 0], ['N', 24.6, 28.6, 0],
    // pump room: The Grinder sits in the coolant and springs the closets
    ['Z', 7, 41, 0], ['g', 8.5, 47, 0], ['g', 4, 43.5, 4.71], ['q', 16, 44, 1.57], ['g', 8.5, 34, 3.14], ['q', 16, 35.5, 1.57],
    ['o', 9.5, 37.5, 3.14], ['l', 7.5, 32.5, 3.14], ['L', 11.5, 35.5, 3.14], ['L', 5, 52.5, 0], ['g', 4.4, 53.3, 0], ['g', 6, 53.3, 0],
    ['W', 14, 52.6, 0], ['n', 16.5, 49.5, 0], ['h', 3.5, 49.5, 0], ['b', 12, 43.5, 0], ['h', 16.5, 31.5, 0], ['b', 3.5, 31.5, 0],
    // cooling-tower yard
    ['l', 24, 16, 1.57], ['L', 13, 23, 0], ['l', 6, 16, 4.71], ['J', 20, 24, 0], ['g', 25.5, 5.5, 3.14], ['g', 26.5, 22.5, 1.57],
    ['q', 12.5, 15.5, 3.14], ['q', 4.5, 24.5, 4.71], ['w', 24.5, 10.5, 1.57], ['o', 12.5, 5, 3.14], ['O', 27, 13.5, 1.57], ['Q', 3.5, 15, 4.71],
    ['h', 27.5, 25.5, 0], ['b', 3.5, 25.5, 0], ['n', 13, 7.5, 0], ['B', 27.5, 3.5, 0], ['n', 25.5, 18.5, 0], ['d', 27.6, 9.8, 0],
    ['d', 26.7, 10.5, 0], ['d', 3.6, 18.2, 0], ['d', 27.3, 23.8, 0],
    // secret: the slot behind the west tower
    ['N', 1.5, 3.6, 0], ['H', 1.6, 4.9, 0],
    // water treatment: the yellow badge springs two closets
    ['y', 44, 4.5, 0], ['g', 36, 11, 0], ['o', 35.5, 8, 4.71], ['O', 44, 11, 1.57], ['l', 41, 4.5, 4.71], ['L', 47.5, 5, 1.57],
    ['g', 48.2, 4.4, 1.57], ['J', 48.2, 6.2, 1.57], ['l', 47.5, 10, 1.57], ['G', 48.3, 11.2, 1.57], ['q', 47.5, 9.4, 1.57], ['h', 30.6, 11.5, 0],
    ['b', 35.5, 3.5, 0], ['n', 44.5, 8.5, 0], ['d', 45.3, 12.2, 0], ['d', 44.4, 12.4, 0], ['d', 30.7, 3.6, 0],
    // stairwell
    ['g', 31.5, 27, 3.14], ['h', 31.5, 28.5, 0], ['b', 32.2, 25.5, 0],
    // control room (behind the yellow door)
    ['o', 41.5, 25, 3.14], ['O', 46, 22, 3.14], ['g', 38, 28.5, 4.71], ['G', 46.5, 28.5, 1.57], ['q', 38.5, 21.5, 3.14], ['q', 45.5, 25.5, 1.57],
    ['M', 39.5, 27.5, 0], ['M', 41.5, 27.5, 0], ['M', 43.5, 27.5, 0], ['M', 40.5, 23.5, 0], ['M', 42.5, 23.5, 0], ['n', 46.5, 25, 0],
    ['h', 37.5, 25, 0],
    // pipe gallery
    ['o', 55.5, 15.5, 1.57], ['g', 48.5, 16, 1.57], ['q', 41.5, 18, 3.14], ['b', 42, 16.5, 0], ['h', 49.5, 15.5, 0],
    // exit lobby
    ['g', 54.5, 7.5, 3.14], ['o', 60.5, 7, 3.14], ['L', 57, 9.5, 3.14], ['h', 61, 12.5, 0], ['n', 52.5, 6.5, 0]
  ],
  // [x, y, z, radius, intensity, colour, fixture]  fixture: tube | beacon | lamp | none
  lights: [
    // lift and locker room
    [57.5, 3.35, 51.5, 4.5, 0.8, 0xdfeaff, 'tube'], [54.5, 3.15, 43.5, 7, 0.75, 0xfff2d9, 'tube'], [60, 3.15, 43.5, 7, 0.75, 0xfff2d9, 'tube'], [57, 3.15, 47.5, 5, 0.45, 0xfff2d9, 'tube'], [57.5, 2.5, 37, 3, 0.6, 0x4ccc68, 'lamp'],
    // chiller hall: high bays, chiller status lights, beacons
    [28, 6.95, 38.5, 11, 0.7, 0xcfe4ff, 'tube'], [41, 6.95, 38.5, 11, 0.7, 0xcfe4ff, 'tube'], [28, 6.95, 46.5, 11, 0.7, 0xcfe4ff, 'tube'], [41, 6.95, 46.5, 11, 0.7, 0xcfe4ff, 'tube'], [24.5, 6.95, 32, 8, 0.55, 0xcfe4ff, 'tube'], [35, 6.95, 32, 9, 0.55, 0xcfe4ff, 'tube'],
    [45.5, 6.95, 32, 8, 0.55, 0xcfe4ff, 'tube'], [29.5, 3, 37, 5, 0.4, 0x3fd0e4, 'none'], [40.5, 3, 37, 5, 0.4, 0x3fd0e4, 'none'], [29.5, 3, 45, 5, 0.4, 0x3fd0e4, 'none'], [40.5, 3, 45, 5, 0.4, 0x3fd0e4, 'none'], [47.3, 5.5, 31.2, 5, 0.9, 0xffd23a, 'beacon'],
    [31.5, 6, 31.2, 4, 0.6, 0xffa020, 'beacon'], [23.5, 4.8, 28.5, 3, 0.6, 0x4ccc68, 'lamp'],
    // pump room: dim, lit green from the coolant
    [10, 4.35, 34.5, 7, 0.5, 0xdfeaff, 'tube'], [10, 4.35, 47, 7, 0.5, 0xdfeaff, 'tube'], [5, 0.5, 40.5, 4, 0.5, 0x4ccc68, 'none'], [11, 0.5, 40.5, 4, 0.5, 0x4ccc68, 'none'], [16.5, 0.5, 40.5, 3.5, 0.45, 0x4ccc68, 'none'], [7, 4.2, 40.5, 3.5, 0.6, 0xdfeaff, 'lamp'],
    // cooling-tower yard: sodium floodlights and aviation beacons
    [27.6, 6, 15, 16, 1, 0xffb050, 'lamp'], [3.4, 6, 21.5, 15, 0.95, 0xffb050, 'lamp'], [15, 6, 26.6, 15, 0.95, 0xffb050, 'lamp'], [24, 6, 3.4, 12, 0.8, 0xffb050, 'lamp'], [13, 7.5, 12, 12, 0.5, 0xbfd4ff, 'none'], [7, 6.9, 6, 4, 0.9, 0xff3020, 'beacon'],
    [18, 6.9, 6, 4, 0.9, 0xff3020, 'beacon'], [1.5, 2.6, 4, 3, 0.6, 0x4ccc68, 'lamp'],
    // water treatment
    [34, 3.95, 7.5, 8, 0.7, 0xeef6ff, 'tube'], [41, 3.95, 7.5, 8, 0.7, 0xeef6ff, 'tube'], [37.5, 3.95, 11, 6, 0.5, 0xeef6ff, 'tube'], [44.5, 3.6, 4.5, 3.5, 0.8, 0xffd23a, 'lamp'], [45.85, 3, 5, 4, 0.6, 0xff3020, 'beacon'], [45.85, 3, 10, 4, 0.6, 0xff3020, 'beacon'],
    // stairwell
    [31.5, 2.95, 14.5, 4, 0.6, 0xdfeaff, 'tube'], [31.5, 5.2, 19.5, 5, 0.6, 0xffa020, 'lamp'], [31.5, 6.05, 27, 6, 0.6, 0xdfeaff, 'tube'],
    // control room, pipe gallery, exit
    [40, 5.75, 25, 8, 0.65, 0xfff2d9, 'tube'], [45, 5.75, 25, 6, 0.5, 0xfff2d9, 'tube'], [42, 4.6, 21, 8, 0.6, 0x4ccc68, 'none'], [41.5, 5.2, 18.5, 4, 0.7, 0xffb040, 'lamp'], [46, 5.2, 15.5, 5, 0.7, 0xffb040, 'lamp'], [52, 5.2, 15.5, 5, 0.7, 0xffb040, 'lamp'],
    [56.5, 5.75, 9.5, 8, 0.7, 0xdfeaff, 'tube'], [56.5, 6.15, 3, 4, 0.9, 0x4ccc68, 'tube']
  ]
};
