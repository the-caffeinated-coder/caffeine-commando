// Level 2: Server Hall. One cell = 1 m. Generated layout (see tools/level2_map.py), hand-placed things.
// Route: arrival lift -> lobby -> server hall -> UPS room (The Grinder) -> tape library (blue badge)
//        -> service corridor -> network operations centre -> exit lift.
export default {
  id: 'e1m2', name: 'SERVER HALL', par: 240,
  triggers: [
    { pickup: 'Z', open: 'A', message: 'POWER SURGE!' },
    { pickup: 'u', open: 'a', message: 'INTRUDER ALERT!' }
  ],
  // walls: char -> texture. floors: char -> zone. doors: D normal, U blue badge, S secret, A / a ambush.
  walls: { '#': 'wallSteel', B: 'wallConcrete', P: 'wallPanel', Y: 'wallTape', V: 'wallScreen', E: 'wallExit' },
  doorTex: { A: 'wallPanel', a: 'wallTape' },
  zones: {
    '.': { floor: 0, ceil: 3, ftex: 'floorPlate', ctex: 'ceilTile', amb: 0.22 },
    L: { floor: 0, ceil: 3.4, ftex: 'floorLift', ctex: 'ceilTile', amb: 0.3 },
    v: { floor: 0, ceil: 3.2, ftex: 'floorTile', ctex: 'ceilTile', amb: 0.24 },
    f: { floor: 0.9, ceil: 3.2, ftex: 'deskTop', ctex: 'ceilTile', amb: 0.24, side: 'desk' },
    e: { floor: 0.3, ceil: 3.2, ftex: 'floorPlate', ctex: 'ceilTile', amb: 0.2, side: 'stepEdge' },
    h: { floor: 0.6, ceil: 4.6, ftex: 'floorRaised', ctex: 'ceilGrid', amb: 0.14, side: 'stepEdge', upper: 'wallPanel' },
    K: { floor: 2.2, ceil: 4.6, ftex: 'rackTop', ctex: 'ceilGrid', amb: 0.14, side: 'rackFront', upper: 'wallPanel' },
    '4': { floor: 1.0, ceil: 4.6, ftex: 'boxTop', ctex: 'ceilGrid', amb: 0.14, side: 'serverBox' },
    '5': { floor: 1.4, ceil: 4.6, ftex: 'boxTop', ctex: 'ceilGrid', amb: 0.14, side: 'serverBox' },
    '6': { floor: 1.8, ceil: 4.6, ftex: 'boxTop', ctex: 'ceilGrid', amb: 0.14, side: 'serverBox' },
    $: { floor: 2.2, ceil: 4.0, ftex: 'floorPlate', ctex: 'ceilDark', amb: 0.12, secret: true },
    u: { floor: 0, ceil: 3.4, ftex: 'floorPlate', ctex: 'ceilDark', amb: 0.18 },
    c: { floor: 1.8, ceil: 3.4, ftex: 'cabTop', ctex: 'ceilDark', amb: 0.18, side: 'battery' },
    k: { floor: 0, ceil: 3.0, ftex: 'floorPlate', ctex: 'ceilDark', amb: 0.1 },
    t: { floor: 0, ceil: 4.0, ftex: 'floorTile', ctex: 'ceilDark', amb: 0.16 },
    '%': { floor: 0, ceil: 2.6, ftex: 'floorPlate', ctex: 'ceilDark', amb: 0.12, secret: true },
    n: { floor: 0, ceil: 3.4, ftex: 'floorCarpet', ctex: 'ceilTile', amb: 0.26 },
    d: { floor: 0.9, ceil: 3.4, ftex: 'deskTop', ctex: 'ceilTile', amb: 0.26, side: 'desk' },
    x: { floor: 0, ceil: 3.4, ftex: 'floorTile', ctex: 'ceilTile', amb: 0.26 },
    l: { floor: 0, ceil: 3.4, ftex: 'floorLift', ctex: 'ceilTile', amb: 0.32, exit: true }
  },
  map: [
    "##########################################################",
    "#########################################kk######kk#######",
    "###########PPVVVVVVVVVVVVVVVVPP#BBBBB####kk######kk#######",
    "####PPPPPPPPnnnnnnnnnnnnnnnnnnP#B%%%B##YYaaYYYYYYaaYYY####",
    "####PxxxxxxPnnnnnnnnnnnnnnnnnnP#B%%%B##YtttttttttttttY####",
    "ElllDxxxxxxPnnddddddnnddddddnnBBBBSBBBBYtttYttYttYtttY####",
    "ElllDxxxxxxDnnnnnnnnnnnnnnnnnnD........UtttYttYttYtttY####",
    "ElllDxxxxxxDnnnnnnnnnnnnnnnnnnD........UtttYttYttYtttY####",
    "####PxxxxxxPnnddddddnnddddddnnBBBBBBBBBYtttYttYttYtttY####",
    "####PxxxxxxPnnnnnnnnnnnnnnnnnnP########YtttttttttttttY####",
    "####PPPPPPPPnnnnnnnnnnnnnnnnnnP########YtttttttttttttY####",
    "###PPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPYYYYYY..YYYYYYY####",
    "###PhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhP######..###########",
    "###PhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhPPPPPPPDDPPPPPP#####",
    "###PhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhPPuuuuuuuuuuuuP#####",
    "###PhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhPPuuuuuuuuuuuuPkk###",
    "###PhhKKKKKKKKKhhKKKKKKKKKhhKKKKKKKKhhPPuucuuuuuucuuAkk###",
    "###PhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhPPuucuuuuuucuuAkk###",
    "###PhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhPPuucuuuuuucuuPkk###",
    "###PhhKKKKKKKKKhhKKKKKKKKKhhKKKKKKKKhhPPuucuuuuuucuuP#####",
    "###PhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhDeuuuuuuuuuuuuP#####",
    "###PhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhDeuuuuuuuuuuuuP#####",
    "###PhhKKKKKKKKKhhhhhhhhhhhhhKKKKKKKKhhPPuucuuuuuucuuP#####",
    "###PhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhPPuucuuuuuucuuPkk###",
    "###PhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhPPuucuuuuuucuuAkk###",
    "###PhhKKKKKKKKKhhKKKKKKKKKhhKKKKKKKKhhPPuucuuuuuucuuAkk###",
    "###PhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhPPuuuuuuuuuuuuPkk###",
    "#$$PhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhPPuuuuuuuuuuuuP#####",
    "#$$$KKKKKKKKKKKhhKKKKKKKKKhhKKKKKKKKhhPPPPPPPPPPPPPPP#####",
    "#$$Ph6hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhP###################",
    "###Ph5hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhP###################",
    "###Ph4hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhP###################",
    "###PhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhP###################",
    "###PhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhP###################",
    "###PhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhP###################",
    "###PPPeeePPPPPPPPPPPPPPPPPPPPPPPPPPPPPP###################",
    "##PPPPDDDPPPPP############################################",
    "##PvvvvvvvvvvP############################################",
    "##PvvvvvvvvvvP############################################",
    "##PvvvvvvfffvP############################################",
    "##PvvvvvvvvvvP############################################",
    "##PvvvvvvvvvvP############################################",
    "##PvvvvvvvvvvP############################################",
    "##PvvvvvvvvvvP############################################",
    "##PPPDDDPPPPPP############################################",
    "#####LLL##################################################",
    "#####LLL##################################################",
    "#####LLL##################################################",
    "##########################################################",
    "##########################################################"
  ],
  // [kind, x, z, facing (radians, 0 = north)]  g/G/q glitch, w/W crawler, o/O/Q pop-up (all / regular+ / espresso)
  // h coffee, H travel mug, b beans, B bean crate, n grounds, N tin of grounds, F French Press, Z The Grinder,
  // u blue badge, m coffee machine (solid), M desk monitor (decoration)
  things: [
    // arrival lift and lobby
    ['P', 6.5, 46.5, 0],
    ['g', 4.5, 38.5, 3.14], ['g', 11.5, 42.5, 4.71], ['G', 8.0, 37.6, 3.14],
    ['F', 11.5, 37.5, 0], ['b', 3.5, 42.5, 0], ['h', 12.2, 40.5, 0], ['m', 3.6, 37.6, 0],
    // server hall: south area
    ['g', 14.5, 31.5, 3.14], ['q', 27.5, 30.5, 4.71], ['q', 33.5, 32.5, 4.71], ['o', 21.5, 31.0, 3.14],
    ['h', 36.5, 33.5, 0], ['b', 26.5, 33.5, 0],
    // server hall: aisles and the open middle
    ['G', 5.0, 24.0, 3.14], ['g', 19.5, 20.5, 3.14], ['G', 24.5, 23.5, 4.71], ['g', 30.5, 26.5, 4.71], ['q', 36.5, 18.0, 3.14],
    ['g', 25.5, 14.0, 3.14], ['q', 36.5, 25.5, 3.14], ['q', 4.5, 15.5, 1.57],
    ['o', 10.5, 26.5, 3.14], ['Q', 31.5, 20.5, 4.71], ['o', 23.5, 21.0, 3.14], ['o', 15.5, 13.5, 3.14], ['Q', 32.5, 13.5, 3.14], ['Q', 10.5, 17.5, 1.57],
    ['w', 18.5, 23.0, 1.57],
    ['b', 4.8, 13.0, 0], ['h', 37.0, 12.6, 0], ['h', 21.0, 22.0, 0], ['b', 16.0, 26.5, 0], ['n', 26.5, 17.5, 0],
    // secret vent alcove, on top of the west rack row
    ['H', 1.5, 27.5, 0], ['N', 1.5, 29.0, 0],
    // UPS room: The Grinder springs the closets
    ['Z', 45.5, 21.0, 0],
    ['G', 44.5, 26.5, 0], ['g', 40.8, 15.0, 1.57], ['q', 50.5, 15.0, 4.71],
    ['o', 47.5, 24.5, 4.71], ['O', 43.5, 15.5, 3.14],
    ['W', 53.5, 16.5, 4.71],
    ['G', 53.5, 25.5, 4.71], ['q', 54.5, 26.2, 4.71],
    ['n', 40.5, 26.5, 0], ['n', 51.0, 20.5, 0], ['h', 40.5, 14.5, 0], ['b', 45.5, 14.5, 0], ['H', 45.5, 27.0, 0],
    // tape library: the blue badge springs two more closets
    ['u', 51.5, 4.5, 0],
    ['o', 44.5, 6.5, 3.14], ['O', 50.5, 7.0, 4.71], ['g', 47.5, 9.5, 4.71],     ['G', 42.5, 2.2, 3.14], ['G', 49.5, 1.5, 3.14],     ['n', 47.5, 4.5, 0], ['h', 40.5, 9.5, 0], ['b', 52.0, 9.8, 0],
    // service corridor and its secret store room
    ['g', 33.5, 6.5, 4.71], ['q', 36.5, 7.0, 4.71],
    ['B', 34.5, 3.5, 0], ['h', 33.5, 3.5, 0], ['n', 35.5, 4.0, 0],
    // network operations centre
    ['o', 16.5, 4.0, 3.14], ['O', 24.5, 4.0, 3.14], ['o', 20.5, 9.5, 4.71],
    ['W', 13.5, 6.5, 1.57], ['g', 17.5, 9.5, 1.57], ['g', 25.5, 3.5, 1.57],     ['M', 15.5, 5.5, 0], ['M', 18.5, 5.5, 0], ['M', 23.5, 5.5, 0], ['M', 26.5, 5.5, 0],
    ['M', 15.5, 8.5, 0], ['M', 18.5, 8.5, 0], ['M', 23.5, 8.5, 0], ['M', 26.5, 8.5, 0],
    ['h', 28.5, 9.5, 0], ['n', 12.5, 3.5, 0], ['b', 28.5, 3.5, 0],
    // exit lobby
    ['g', 6.5, 8.5, 0], ['q', 9.5, 4.5, 3.14], ['h', 5.5, 4.5, 0]
  ],
  // [x, y, z, radius, intensity, colour, fixture]  fixture: tube | beacon | lamp | none
  lights: [
    [6.5, 3.35, 46.0, 4.5, 0.8, 0xdfeaff, 'tube'],
    [7.5, 3.15, 40.0, 7, 0.8, 0xfff2d9, 'tube'], [7.5, 3.15, 43.0, 4, 0.4, 0xfff2d9, 'tube'],
    [9.0, 4.55, 13.5, 8, 0.6, 0xcfe4ff, 'tube'], [20.5, 4.55, 13.5, 8, 0.6, 0xcfe4ff, 'tube'], [32.0, 4.55, 13.5, 8, 0.6, 0xcfe4ff, 'tube'],
    [10.0, 4.55, 17.5, 6, 0.5, 0xcfe4ff, 'tube'], [21.0, 4.55, 17.5, 6, 0.5, 0xcfe4ff, 'tube'], [32.0, 4.55, 17.5, 6, 0.5, 0xcfe4ff, 'tube'],
    [10.0, 4.55, 20.5, 6, 0.5, 0xcfe4ff, 'tube'], [32.0, 4.55, 20.5, 6, 0.5, 0xcfe4ff, 'tube'], [21.0, 4.55, 22.0, 8, 0.7, 0xcfe4ff, 'tube'],
    [10.0, 4.55, 23.5, 6, 0.5, 0xcfe4ff, 'tube'], [32.0, 4.55, 23.5, 6, 0.5, 0xcfe4ff, 'tube'],
    [10.0, 4.55, 26.5, 6, 0.5, 0xcfe4ff, 'tube'], [21.0, 4.55, 26.5, 6, 0.5, 0xcfe4ff, 'tube'], [32.0, 4.55, 26.5, 6, 0.5, 0xcfe4ff, 'tube'],
    [9.0, 4.55, 31.0, 8, 0.6, 0xcfe4ff, 'tube'], [20.5, 4.55, 31.0, 8, 0.6, 0xcfe4ff, 'tube'], [32.0, 4.55, 31.0, 8, 0.6, 0xcfe4ff, 'tube'],
    [15.5, 4.3, 23.5, 6, 0.35, 0x3fd0e4, 'none'], [26.5, 4.3, 17.5, 6, 0.35, 0x3fd0e4, 'none'],
    [37.85, 3.5, 20.5, 6, 0.8, 0xffa020, 'beacon'], [1.5, 3.4, 28.0, 3.5, 0.8, 0x4ccc68, 'lamp'],
    [43.5, 3.35, 17.5, 6, 0.55, 0xfff2d9, 'tube'], [48.0, 3.35, 17.5, 6, 0.55, 0xfff2d9, 'tube'], [43.5, 3.35, 24.0, 6, 0.55, 0xfff2d9, 'tube'], [48.0, 3.35, 24.0, 6, 0.55, 0xfff2d9, 'tube'],
    [45.5, 3.35, 21.0, 4, 0.9, 0xffb040, 'tube'], [51.85, 2.8, 16.5, 5, 0.6, 0xff3020, 'beacon'], [51.85, 2.8, 24.5, 5, 0.6, 0xff3020, 'beacon'],
    [45.5, 2.95, 11.5, 4, 0.6, 0xdfeaff, 'tube'],
    [41.5, 3.95, 9.5, 6, 0.55, 0xdfeaff, 'tube'], [47.5, 3.95, 9.5, 6, 0.55, 0xdfeaff, 'tube'], [44.5, 3.95, 4.5, 6, 0.5, 0xdfeaff, 'tube'], [50.5, 3.95, 4.5, 6, 0.5, 0xdfeaff, 'tube'],
    [52.85, 3.0, 5.5, 4, 0.8, 0xff3020, 'beacon'],
    [34.5, 2.95, 6.5, 5, 0.55, 0xdfeaff, 'tube'], [38.85, 2.6, 6.5, 4, 0.7, 0x3fd0e4, 'beacon'], [34.5, 2.3, 3.5, 3, 0.7, 0x4ccc68, 'lamp'],
    [16.5, 3.35, 6.5, 8, 0.6, 0xfff2d9, 'tube'], [25.0, 3.35, 6.5, 8, 0.6, 0xfff2d9, 'tube'], [20.5, 2.2, 3.2, 9, 0.55, 0x4ccc68, 'none'],
    [7.5, 3.35, 6.5, 6, 0.7, 0xdfeaff, 'tube'], [2.0, 3.35, 6.0, 4, 0.9, 0x4ccc68, 'tube']
  ]
};
