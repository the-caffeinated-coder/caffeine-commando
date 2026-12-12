# Lays out Level 3 (Cooling Plant) as a character grid. 1 cell = 1 m.
# Route: arrival lift -> locker room (French Press) -> chiller hall (stairs up to a catwalk)
#        -> pump room (The Grinder, a channel of hot coolant) -> cooling-tower yard (outdoors)
#        -> water treatment (yellow badge) -> stairwell that drops onto the catwalk (one way)
#        -> yellow door -> control room (windows over the hall) -> pipe gallery -> exit lift.
W, H = 64, 56
g = [['#'] * W for _ in range(H)]
def fill(x0, z0, x1, z1, ch):
    for z in range(z0, z1 + 1):
        for x in range(x0, x1 + 1): g[z][x] = ch
def ring(x0, z0, x1, z1, ch):            # wall material around a room (only over plain walls)
    for z in range(z0 - 1, z1 + 2):
        for x in range(x0 - 1, x1 + 2):
            if 0 <= x < W and 0 <= z < H and g[z][x] == '#': g[z][x] = ch
# wall materials first
ring(51, 40, 62, 48, 'P')                 # locker room
for z in range(40, 49): g[z][63] = 'K'    #   lockers along the east wall
ring(22, 31, 49, 50, 'P')                 # chiller hall
ring(3, 31, 17, 50, 'P')                  # pump room
ring(3, 3, 28, 26, 'F')                   # cooling-tower yard: the plant's outside walls
ring(30, 3, 45, 12, 'T')                  # water treatment: white tile
ring(31, 14, 32, 29, 'B')                 # stairwell
ring(37, 21, 47, 29, 'P')                 # control room
for x in (38, 39, 40, 43, 44, 45, 46): g[20][x] = 'V'   # wall displays
ring(41, 15, 56, 16, 'I'); ring(41, 17, 42, 19, 'I')    # pipe gallery
ring(52, 6, 61, 13, 'P')                  # exit lobby
# A: arrival lift and locker room (French Press on the bench)
fill(56, 50, 58, 52, 'L')
fill(56, 49, 58, 49, 'D')
fill(51, 40, 62, 48, 'v')
fill(58, 44, 61, 44, 'f')                 #   bench
fill(57, 39, 57, 39, 'S')                 #   secret: a cracked wall behind the bench
fill(56, 36, 58, 38, '&')
# B: chiller hall, 7 m tall; a catwalk at 2.8 m along the north and east walls
fill(50, 46, 50, 47, 'D')                 #   locker room -> hall
fill(22, 31, 49, 50, 'h')
fill(22, 31, 49, 32, 'w')                 #   north catwalk
fill(48, 33, 49, 37, 'w')                 #   east catwalk
for i, z in enumerate(range(38, 45)):     #   stairs down to the floor, 0.35 m a step
    fill(48, z, 49, z, str(7 - i))
for z0 in (33, 41):                       #   four chillers, 2.6 m tall; the north row meets the catwalk
    fill(26, z0, 32, z0 + 2, 'C'); fill(37, z0, 43, z0 + 2, 'C')
fill(23, 50, 47, 50, 'H')                 #   pipe headers along the south wall
fill(23, 30, 23, 30, 'S')                 #   secret: cracked wall at the west end of the catwalk
fill(22, 28, 25, 29, '%')
# C: pump room; a 4 m channel of hot coolant with one bridge and The Grinder on a plinth in it
fill(21, 46, 21, 47, 'D')
fill(18, 46, 20, 47, '.')
fill(3, 31, 17, 50, 'p')
fill(3, 39, 17, 42, 'g')
fill(14, 39, 15, 42, 'G')                 #   grated bridge
fill(6, 40, 7, 41, 'k')                   #   plinth
for x0 in (5, 10):
    for z0 in (44, 48): fill(x0, z0, x0 + 1, z0 + 1, 'm')   # pumps, south bank
for x0 in (4, 13):
    for z0 in (33, 36): fill(x0, z0, x0 + 1, z0 + 1, 'm')   # pumps, north bank
fill(4, 52, 6, 53, 'q'); fill(4, 51, 6, 51, 'A')            # closets that open when The Grinder is taken
fill(13, 52, 15, 53, 'q'); fill(13, 51, 15, 51, 'A')
# D: cooling-tower yard, under the sky
fill(9, 27, 10, 27, 'D'); fill(9, 28, 10, 29, '.'); fill(9, 30, 10, 30, 'D')
fill(3, 3, 28, 26, 'y')
fill(4, 3, 10, 9, 't'); fill(15, 3, 21, 9, 't')             # two cooling towers, 5.5 m tall
fill(4, 10, 21, 13, 'b')                                    # their cold-water basin, 0.4 m deep
for x0, x1 in ((4, 7), (12, 24)): fill(x0, 19, x1, 20, 'r')  # pipe rack, 1.1 m: cover
fill(1, 3, 2, 5, '$')                     #   secret: the slot behind the west tower
# E: water treatment (yellow badge)
fill(29, 7, 29, 8, 'D')
fill(30, 3, 45, 12, 'n')
fill(32, 4, 34, 6, 'u'); fill(37, 4, 39, 6, 'u'); fill(32, 9, 33, 10, 'u')   # tanks
fill(47, 4, 48, 6, 'q'); fill(46, 4, 46, 6, 'a')             # closets that open when the badge is taken
fill(47, 9, 48, 11, 'q'); fill(46, 9, 46, 11, 'a')
# F: stairwell up to 3.5 m, then a 0.7 m drop onto the catwalk (no way back up)
fill(31, 13, 32, 13, 'D')
fill(31, 14, 32, 14, '.')
for i, z in enumerate(range(15, 24)): fill(31, z, 32, z, str(i + 1))
fill(31, 24, 32, 30, 'j')
# G: control room on the catwalk level, behind the yellow door, windows over the hall
fill(45, 30, 46, 30, 'Y')
fill(37, 21, 47, 29, 'o')
fill(38, 30, 43, 30, 'z')                 #   windows: 1.1 m sill, 1.1 m opening (kept off the door: a door takes its
                                          #   height from its highest neighbour)
fill(39, 27, 44, 27, 'd'); fill(39, 23, 44, 23, 'd')        # console rows
# H: pipe gallery and the exit
fill(41, 20, 42, 20, 'D')
fill(41, 17, 42, 19, 'i'); fill(41, 15, 56, 16, 'i')
fill(55, 14, 56, 14, 'D')
fill(52, 6, 61, 13, 'x')
fill(55, 5, 57, 5, 'D')
fill(55, 2, 57, 4, 'l')
for x in range(55, 58): g[1][x] = 'E'
print('\n'.join(''.join(r) for r in g))
