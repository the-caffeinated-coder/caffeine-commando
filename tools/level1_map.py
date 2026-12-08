# Lays out Level 1 (Loading Dock) as a character grid. 1 cell = 1 m.
W, H = 52, 43
g = [['#'] * W for _ in range(H)]
def fill(x0, z0, x1, z1, ch):
    for z in range(z0, z1 + 1):
        for x in range(x0, x1 + 1): g[z][x] = ch
def ring(x0, z0, x1, z1, ch):            # wall material around a room (only over plain walls)
    for z in range(z0 - 1, z1 + 2):
        for x in range(x0 - 1, x1 + 2):
            if 0 <= x < W and 0 <= z < H and g[z][x] in '#BO': g[z][x] = ch
# wall materials first
ring(4, 8, 41, 25, 'B')                   # loading dock hall: concrete
ring(43, 14, 50, 21, 'O')                 # office
# rooms
fill(4, 36, 9, 41, '.')                   # A: security checkpoint (start)
fill(5, 26, 7, 34, '.')                   # B: corridor
fill(5, 35, 7, 35, 'D')                   #    door A->B
fill(4, 8, 41, 25, ',')                   # C: loading dock hall
fill(4, 8, 41, 12, '=')                   #    raised dock platform (1.2 m)
for x0 in (20, 36):                       #    two stairways down from the platform
    fill(x0, 13, x0 + 3, 13, '1'); fill(x0, 14, x0 + 3, 14, '2'); fill(x0, 15, x0 + 3, 15, '3')
fill(9, 13, 11, 20, 'T')                  #    parked trailer against the dock
fill(15, 18, 16, 19, 'C'); fill(17, 19, 17, 19, 'c')       # crate stacks
fill(27, 21, 28, 22, 'c')
fill(31, 16, 32, 17, 'C'); fill(33, 17, 33, 17, 'c')
fill(13, 9, 14, 10, 'p')                  #    crates up on the platform
fill(42, 17, 42, 18, 'D')                 #    door hall -> office
fill(43, 14, 50, 21, 'o')                 # D: office
fill(45, 11, 48, 12, 'k')                 #    ambush closet behind the office wall
fill(46, 13, 47, 13, 'A')                 #    ambush door (opens when the French Press is taken)
fill(30, 7, 32, 7, 'R')                   # red badge door on the platform's back wall
fill(30, 2, 32, 6, 'f')                   # F: freight corridor
fill(33, 2, 33, 4, 'f')
fill(34, 1, 45, 6, 'x')                   # G: exit lobby
for x in range(34, 46): g[0][x] = 'K'     #    server racks along the lobby's back wall
fill(46, 2, 46, 4, 'D')                   #    lift door
fill(47, 2, 49, 4, 'l')                   #    lift (exit)
for z in range(1, 6): g[z][50] = 'E'      #    EXIT sign wall
fill(1, 17, 2, 21, '$')                   # H: secret alcove
g[19][3] = 'S'                            #    secret door in the hall's west wall
print('\n'.join(''.join(r) for r in g))
