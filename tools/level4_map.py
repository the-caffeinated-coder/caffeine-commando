# Lays out Level 4 (Network Core) as a character grid. 1 cell = 1 m.
# A star network: the core atrium is the hub, with a wing off each side.
# Route: arrival lift -> meet-me room (French Press in an open cage) -> core atrium
#        -> west: patch room (The Grinder) -> a cycling firewall -> cable vault (blue badge)
#        -> back through the atrium -> blue door -> switch hall (Dark Roast) -> ops room (red badge,
#        a router pad back to the atrium) -> red door -> uplink hall, stairs to the mezzanine -> exit lift.
# Secrets: a cracked wall in the patch room hides a router pad that sends you to a dead drop (two areas);
#          boxes climb onto a switch stack and into a cable chase in the hall's south wall.
W, H = 64, 62
g = [['#'] * W for _ in range(H)]
def fill(x0, z0, x1, z1, ch):
    for z in range(z0, z1 + 1):
        for x in range(x0, x1 + 1): g[z][x] = ch
def ring(x0, z0, x1, z1, ch):            # wall material around a room (only over plain walls)
    for z in range(z0 - 1, z1 + 2):
        for x in range(x0 - 1, x1 + 2):
            if 0 <= x < W and 0 <= z < H and g[z][x] == '#': g[z][x] = ch
# wall materials first
ring(22, 46, 41, 55, 'P')                 # meet-me room
ring(21, 21, 42, 42, 'P')                 # core atrium
ring(4, 23, 16, 40, 'W')                  # patch room: patch panels on the walls
ring(4, 6, 16, 16, 'F')                   # cable vault: fibre trays on the walls
ring(47, 21, 61, 42, 'P')                 # switch hall
ring(47, 6, 61, 15, 'P')                  # ops room
for x in range(50, 59): g[5][x] = 'V'     #   wall displays along its north wall
ring(22, 6, 41, 15, 'P')                  # uplink hall
# A: arrival lift and meet-me room (carrier cages; the French Press in the one left open)
fill(30, 57, 32, 59, 'L'); fill(30, 56, 32, 56, 'D')
fill(22, 46, 41, 55, 'v')
fill(22, 46, 24, 55, 'C'); fill(39, 46, 41, 55, 'C')        # cage rows along both walls
fill(22, 50, 23, 52, 'c'); fill(24, 51, 24, 51, 'c')        #   the open cage, its gate at (24, 51)
fill(39, 47, 40, 48, 'c')                                    #   a second open cage on the east side
# B: core atrium, 9 m tall; a dais around the core column; four pillars
fill(31, 43, 32, 43, 'D'); fill(31, 44, 32, 45, '.')
fill(21, 21, 42, 42, 'h')
fill(27, 27, 36, 36, 'k')                                   # the dais, 0.4 m
fill(30, 30, 33, 33, 'Q')                                   # the core column
for x0, z0 in ((23, 23), (39, 23), (23, 39), (39, 39)): fill(x0, z0, x0 + 1, z0 + 1, 'P')
fill(20, 31, 20, 32, 'D')                                   # west door: plain
fill(43, 31, 43, 32, 'U')                                   # east door: blue badge
fill(31, 20, 32, 20, 'R')                                   # north door: red badge
# C: west corridor and patch room (The Grinder springs two closets in the south wall)
fill(17, 31, 19, 32, '.')
fill(4, 23, 16, 40, 'p')
for z in (26, 30, 34):                                      # patch frames, 2.2 m tall
    fill(6, z, 14, z, 'f')
fill(6, 41, 8, 41, 'A'); fill(6, 42, 8, 43, 'q')
fill(12, 41, 14, 41, 'A'); fill(12, 42, 14, 43, 'q')
fill(3, 28, 3, 28, 'S')                                     # secret: a cracked wall on the west side
fill(1, 26, 2, 30, '&'); fill(1, 26, 2, 27, 't')            #   a closet with a router pad in it
# D: the firewall corridor north to the cable vault (it cycles on and off)
fill(9, 17, 11, 22, '.')
fill(9, 18, 11, 20, 'z')
# E: cable vault (blue badge on a pedestal; two closets in the west wall)
fill(4, 6, 16, 16, 'n')
fill(6, 10, 9, 11, 'r'); fill(12, 10, 15, 11, 'r')          # cable trays, 1 m: cover
fill(6, 14, 8, 14, 'r'); fill(13, 14, 15, 14, 'r')
fill(9, 6, 11, 7, 'e')                                      # the pedestal
fill(3, 8, 3, 9, 'a'); fill(1, 8, 2, 9, 'q')
fill(3, 13, 3, 14, 'a'); fill(1, 13, 2, 14, 'q')
# F: the dead drop, reached only by the router pad (secret); its own pad sends you back
fill(5, 1, 12, 3, '$'); fill(5, 1, 5, 3, 'T')
# G: east corridor and switch hall (Dark Roast on a plinth springs the north closets)
fill(44, 31, 46, 32, '.')
fill(47, 21, 61, 42, 's')
for x0 in (49, 53, 57):                                     # switch stacks, 2.4 m, back to back
    fill(x0, 30, x0 + 1, 34, 'w'); fill(x0, 37, x0 + 1, 42, 'w')
fill(53, 23, 55, 25, 'm')                                   # the plinth, 0.3 m
for i, z in enumerate(range(42, 37, -1)):                   # a stack of boxes up onto the east stack
    fill(59, z, 59, z, str(i + 1))
fill(57, 43, 58, 45, '%')                                   # secret: a cable chase at stack-top height
fill(48, 20, 50, 20, 'b'); fill(48, 18, 50, 19, 'q')
fill(58, 20, 60, 20, 'b'); fill(58, 18, 60, 19, 'q')
# H: ops room (red badge; a router pad back to the atrium)
fill(53, 20, 54, 20, 'D'); fill(53, 16, 54, 19, '.')
fill(47, 6, 61, 15, 'o')
fill(50, 9, 58, 9, 'd'); fill(50, 12, 58, 12, 'd')          # desk rows
fill(48, 13, 49, 14, 'g')                                   # router pad
# I: uplink hall: stairs to a mezzanine along the north wall, and the exit lift off it
fill(31, 16, 32, 19, '.')
fill(22, 6, 41, 15, 'x')
fill(22, 6, 41, 8, 'y')                                     # mezzanine, 2.1 m
for i, z in enumerate(range(13, 8, -1)): fill(30, z, 33, z, '67890'[i])   # stairs, 0.35 m a step
fill(24, 11, 25, 14, 'j'); fill(38, 11, 39, 14, 'j')        # uplink racks: cover
fill(30, 5, 32, 5, 'D'); fill(30, 2, 32, 4, 'l')
for x in range(30, 33): g[1][x] = 'E'
print('\n'.join(''.join(r) for r in g))
