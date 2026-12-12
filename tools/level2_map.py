# Lays out Level 2 (Server Hall) as a character grid. 1 cell = 1 m.
# Route: arrival lift -> lobby -> server hall (raised floor, rack rows) -> UPS room (The Grinder)
#        -> tape library (blue badge) -> blue door -> NOC -> exit lift.
W, H = 58, 50
g = [['#'] * W for _ in range(H)]
def fill(x0, z0, x1, z1, ch):
    for z in range(z0, z1 + 1):
        for x in range(x0, x1 + 1): g[z][x] = ch
def ring(x0, z0, x1, z1, ch):            # wall material around a room (only over plain walls)
    for z in range(z0 - 1, z1 + 2):
        for x in range(x0 - 1, x1 + 2):
            if 0 <= x < W and 0 <= z < H and g[z][x] in '#': g[z][x] = ch
# wall materials first
ring(3, 37, 12, 43, 'P')                  # lobby: data-hall panels
ring(4, 12, 37, 34, 'P')                  # server hall
ring(40, 14, 51, 27, 'P')                 # UPS room
ring(40, 4, 52, 10, 'Y')                  # tape library: tape shelving on every wall
ring(31, 6, 38, 7, 'B')                   # service corridor: concrete
ring(33, 3, 35, 4, 'B')
ring(12, 3, 29, 10, 'P')                  # NOC
ring(5, 4, 10, 9, 'P')                    # exit lobby
for x in range(13, 29): g[2][x] = 'V'     #   the NOC's wall display
# A: arrival lift (start) and lobby
fill(5, 45, 7, 47, 'L')
fill(5, 44, 7, 44, 'D')
fill(3, 37, 12, 43, 'v')
fill(9, 39, 11, 39, 'f')                  #   security desk
fill(6, 36, 8, 36, 'D')                   #   lobby -> hall
fill(6, 35, 8, 35, 'e')                   #   step up to the raised floor
# B: server hall, raised floor at 0.6 m; rack rows 2.2 m tall with aisles between
fill(4, 12, 37, 34, 'h')
for z in (16, 19, 22, 25, 28):
    for x0, x1 in ((6, 14), (17, 25), (28, 35)):
        if z == 22 and x0 == 17: continue  #   open floor in the middle of the hall
        fill(x0, z, x1, z, 'K')
fill(4, 28, 5, 28, 'K')                   #   the west row runs to the wall...
g[31][5] = '4'; g[30][5] = '5'; g[29][5] = '6'   # ...with server boxes stacked up to its top
fill(1, 27, 2, 29, '$')                   # H: secret vent alcove, level with the rack tops
g[28][3] = '$'
# C: UPS room, down a step from the hall
fill(38, 20, 38, 21, 'D')
fill(39, 20, 39, 21, 'e')
fill(40, 14, 51, 27, 'u')
for z0, z1 in ((16, 19), (22, 25)):
    fill(42, z0, 42, z1, 'c'); fill(49, z0, 49, z1, 'c')   # battery cabinets
fill(53, 15, 54, 18, 'k'); fill(52, 16, 52, 17, 'A')       # ambush closets behind the east wall
fill(53, 23, 54, 26, 'k'); fill(52, 24, 52, 25, 'A')
# D: tape library (blue badge)
fill(45, 13, 46, 13, 'D')
fill(45, 11, 46, 12, '.')
fill(40, 4, 52, 10, 't')
for x in (43, 46, 49): fill(x, 5, x, 8, 'Y')              # shelving rows
fill(41, 1, 42, 2, 'k'); fill(41, 3, 42, 3, 'a')           # closets that open when the badge is taken
fill(49, 1, 50, 2, 'k'); fill(49, 3, 50, 3, 'a')
# E: service corridor behind the blue door, with a secret store room
fill(39, 6, 39, 7, 'U')
fill(31, 6, 38, 7, '.')
g[5][34] = 'S'
fill(33, 3, 35, 4, '%')
# F: network operations centre
fill(30, 6, 30, 7, 'D')
fill(12, 3, 29, 10, 'n')
for z in (5, 8):
    fill(14, z, 19, z, 'd'); fill(22, z, 27, z, 'd')       # desk rows facing the display
# G: exit lobby and lift
fill(11, 6, 11, 7, 'D')
fill(5, 4, 10, 9, 'x')
fill(4, 5, 4, 7, 'D')
fill(1, 5, 3, 7, 'l')
for z in range(5, 8): g[z][0] = 'E'
print('\n'.join(''.join(r) for r in g))
