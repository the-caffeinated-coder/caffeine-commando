# Lays out Level 5 (Cold Storage) as a character grid. 1 cell = 1 m.
# The boss level: a lift ride down that gets darker floor by floor, a short slaughterhouse run, then one arena.
# Route: descent lift (its gate opens at the bottom) -> receiving bay (French Press)
#        -> kill floor: server racks on meat hooks, a red gutter, steel tables (The Grinder springs the west closets)
#        -> east into the cold room (Dark Roast; the red badge springs the north closets)
#        -> red door -> the chute, stairs down -> the gate (it drops shut behind you) -> the arena and the Code Breaker
#        -> when he's down, the exit lift behind his dais opens.
# Secrets: a cracked tile wall in the receiving bay hides the butchers' break room;
#          a cracked frost wall at the cold room's east end hides a freezer of forgotten backups.
W, H = 58, 62
g = [['#'] * W for _ in range(H)]
def fill(x0, z0, x1, z1, ch):
    for z in range(z0, z1 + 1):
        for x in range(x0, x1 + 1): g[z][x] = ch
def ring(x0, z0, x1, z1, ch):            # wall material around a room (only over plain walls)
    for z in range(z0 - 1, z1 + 2):
        for x in range(x0 - 1, x1 + 2):
            if 0 <= x < W and 0 <= z < H and g[z][x] == '#': g[z][x] = ch
# wall materials first
ring(20, 57, 22, 59, 'H')                 # the descent lift's shaft
ring(15, 48, 31, 55, 'T')                 # receiving bay: abattoir tile
for x in (16, 17, 24, 25): g[47][x] = 'N' #   COLD STORAGE signs either side of the door
ring(6, 31, 36, 46, 'T')                  # kill floor
ring(3, 33, 4, 36, 'T'); ring(3, 41, 4, 44, 'T')
ring(40, 33, 53, 46, 'F')                 # cold room: insulated frost panels
ring(43, 30, 51, 31, 'F')
ring(8, 5, 34, 23, 'C')                   # the arena: stone and steel
ring(20, 1, 22, 3, 'H')                   # the exit lift's shaft
ring(20, 25, 22, 29, 'C')                 # the chute
ring(10, 50, 13, 54, 'T')                 # the break room (secret)
ring(55, 38, 56, 42, 'F')                 # the backup freezer (secret)
# A: the descent lift; its gate opens when it reaches the bottom
fill(20, 57, 22, 59, 'L'); fill(20, 56, 22, 56, 'X')
# B: receiving bay (the French Press), and a cracked tile wall to the break room (secret)
fill(15, 48, 31, 55, '.')
fill(27, 49, 29, 49, 'v'); fill(18, 54, 19, 55, 'v')         # steel tables
fill(14, 52, 14, 52, 'S'); fill(10, 50, 13, 54, '&')
fill(20, 47, 22, 47, 'D')
# C: the kill floor: a red gutter across the middle, steel tables, closets in the west wall
fill(6, 31, 36, 46, 'k')
fill(7, 38, 35, 38, '~')                                      # the gutter, 0.25 m down
fill(9, 44, 11, 45, 't'); fill(31, 31, 33, 32, 't')
fill(5, 34, 5, 35, 'A'); fill(3, 33, 4, 36, 'q')
fill(5, 42, 5, 43, 'A'); fill(3, 41, 4, 44, 'q')
# D: east to the cold room (Dark Roast; the red badge springs the north closets), and its secret freezer
fill(37, 40, 38, 41, '-'); fill(39, 40, 39, 41, 'D')
fill(40, 33, 53, 46, 'f')
fill(43, 32, 45, 32, 'a'); fill(43, 30, 45, 31, 'q')
fill(49, 32, 51, 32, 'a'); fill(49, 30, 51, 31, 'q')
fill(54, 40, 54, 40, 'S'); fill(55, 38, 56, 42, '$')
# E: the red door and the chute: stairs down into the arena, and the gate (open until you're in)
fill(20, 30, 22, 30, 'R')
fill(20, 29, 22, 29, '0')
for i, z in enumerate(range(28, 24, -1)): fill(20, z, 22, z, '1234'[i])
fill(20, 24, 22, 24, 'G')
# F: the arena: 10 m tall, six heavy pillars, the Code Breaker's dais at the north end
fill(8, 5, 34, 23, 'x')
fill(8, 22, 34, 23, 'y')                                      # just inside the gate: no trigger yet
for x0 in (12, 29):
    for z0 in (9, 14, 19): fill(x0, z0, x0 + 1, z0 + 1, 'P')
fill(17, 5, 25, 8, 'd')
# G: the exit lift behind the dais (its door opens when he's down)
fill(20, 4, 22, 4, 'b'); fill(20, 1, 22, 3, 'l')
print('\n'.join(''.join(r) for r in g))
