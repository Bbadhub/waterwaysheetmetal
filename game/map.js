// ============================================
// MAP GENERATION
// ============================================

var gameMap = [];
var spawnPoints = { zombies: [], items: [], huggy: null, king: null, player: null };

function noise(x, y) {
    var n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
    return n - Math.floor(n);
}

function generateMap() {
    gameMap = [];
    for (var r = 0; r < ROWS; r++) {
        gameMap[r] = [];
        for (var c = 0; c < COLS; c++) {
            gameMap[r][c] = T_GRASS;
        }
    }

    // --- BORDERS (dense trees) ---
    for (var r = 0; r < ROWS; r++) {
        for (var c = 0; c < COLS; c++) {
            if (r < 2 || r >= ROWS - 2 || c < 2 || c >= COLS - 2) {
                gameMap[r][c] = T_DENSE;
            }
        }
    }

    // --- ROADS (town area, rows 25-45) ---
    var roadCols = [10, 18, 25, 32, 40];
    var roadRows = [28, 33, 38, 43];
    for (var i = 0; i < roadCols.length; i++) {
        for (var r = 25; r < 46; r++) {
            if (gameMap[r][roadCols[i]] === T_GRASS) gameMap[r][roadCols[i]] = T_ROAD;
            if (roadCols[i] + 1 < COLS && gameMap[r][roadCols[i]+1] === T_GRASS) gameMap[r][roadCols[i]+1] = T_ROAD;
        }
    }
    for (var i = 0; i < roadRows.length; i++) {
        for (var c = 8; c < 43; c++) {
            if (gameMap[roadRows[i]][c] === T_GRASS) gameMap[roadRows[i]][c] = T_ROAD;
            if (roadRows[i] + 1 < ROWS && gameMap[roadRows[i]+1][c] === T_GRASS) gameMap[roadRows[i]+1][c] = T_ROAD;
        }
    }

    // --- BUILDINGS ---
    var buildings = [
        // [col, row, width, height, doorSide]
        [12, 29, 4, 3, 'bottom'], [20, 29, 5, 3, 'bottom'],
        [34, 29, 4, 3, 'bottom'], [42, 30, 3, 3, 'left'],
        [12, 35, 3, 3, 'top'], [20, 35, 4, 2, 'top'],
        [34, 35, 5, 3, 'top'], [42, 35, 4, 3, 'left'],
        [12, 40, 4, 2, 'top'], [27, 39, 3, 3, 'bottom'],
        [34, 40, 3, 3, 'top'], [42, 40, 4, 2, 'left'],
        [20, 44, 4, 2, 'top'], [34, 44, 3, 2, 'top'],
        // Zombie King's lair (center)
        [23, 31, 6, 4, 'bottom']
    ];

    for (var b = 0; b < buildings.length; b++) {
        var bd = buildings[b];
        var bc = bd[0], br = bd[1], bw = bd[2], bh = bd[3], door = bd[4];
        for (var r = br; r < br + bh; r++) {
            for (var c = bc; c < bc + bw; c++) {
                if (r >= 0 && r < ROWS && c >= 0 && c < COLS) {
                    if (r === br || r === br + bh - 1 || c === bc || c === bc + bw - 1) {
                        gameMap[r][c] = T_WALL;
                    } else {
                        gameMap[r][c] = T_FLOOR;
                    }
                }
            }
        }
        // Door
        var dc, dr;
        if (door === 'bottom') { dc = bc + Math.floor(bw / 2); dr = br + bh - 1; }
        else if (door === 'top') { dc = bc + Math.floor(bw / 2); dr = br; }
        else if (door === 'left') { dc = bc; dr = br + Math.floor(bh / 2); }
        else { dc = bc + bw - 1; dr = br + Math.floor(bh / 2); }
        if (dr >= 0 && dr < ROWS && dc >= 0 && dc < COLS) gameMap[dr][dc] = T_FLOOR;
    }

    // --- FOREST (rows 3-20) ---
    for (var r = 3; r < 21; r++) {
        for (var c = 3; c < COLS - 3; c++) {
            if (gameMap[r][c] !== T_GRASS) continue;
            var n = noise(c * 0.3, r * 0.3);
            var density = r < 8 ? 0.40 : (r < 14 ? 0.32 : 0.22);
            if (n > (1 - density)) {
                gameMap[r][c] = T_TREE;
            }
        }
    }

    // Guaranteed paths through the forest (2-tile wide corridors)
    var paths = [
        // Main path from town (col 25) straight up to Huggy at row 8
        { col: 24, rowStart: 3, rowEnd: 21 },
        { col: 25, rowStart: 3, rowEnd: 21 },
        { col: 26, rowStart: 3, rowEnd: 21 },
        // Side path left
        { col: 14, rowStart: 5, rowEnd: 18 },
        { col: 15, rowStart: 5, rowEnd: 18 },
        // Side path right
        { col: 35, rowStart: 5, rowEnd: 18 },
        { col: 36, rowStart: 5, rowEnd: 18 },
        // Horizontal connector at row 10
        { row: 10, colStart: 10, colEnd: 42 },
        { row: 11, colStart: 10, colEnd: 42 },
        // Horizontal connector at row 16
        { row: 16, colStart: 8, colEnd: 44 },
        { row: 17, colStart: 8, colEnd: 44 }
    ];
    for (var pi = 0; pi < paths.length; pi++) {
        var p = paths[pi];
        if (p.col !== undefined) {
            for (var r = p.rowStart; r <= p.rowEnd; r++) {
                if (r >= 0 && r < ROWS && p.col >= 0 && p.col < COLS) {
                    if (gameMap[r][p.col] === T_TREE) gameMap[r][p.col] = T_GRASS;
                }
            }
        } else {
            for (var c = p.colStart; c <= p.colEnd; c++) {
                if (p.row >= 0 && p.row < ROWS && c >= 0 && c < COLS) {
                    if (gameMap[p.row][c] === T_TREE) gameMap[p.row][c] = T_GRASS;
                }
            }
        }
    }

    // Forest clearings (larger for better navigation)
    var clearings = [[15, 8, 4], [35, 10, 4], [25, 6, 5], [10, 12, 3], [40, 7, 3], [25, 14, 3]];
    for (var i = 0; i < clearings.length; i++) {
        var cl = clearings[i];
        for (var r = cl[1] - cl[2]; r <= cl[1] + cl[2]; r++) {
            for (var c = cl[0] - cl[2]; c <= cl[0] + cl[2]; c++) {
                if (r >= 0 && r < ROWS && c >= 0 && c < COLS) {
                    var dist = Math.sqrt((c - cl[0]) * (c - cl[0]) + (r - cl[1]) * (r - cl[1]));
                    if (dist <= cl[2]) gameMap[r][c] = T_GRASS;
                }
            }
        }
    }

    // --- HILLS (transition zone rows 15-23) ---
    var hills = [
        [12, 18], [13, 18], [14, 18],
        [30, 17], [31, 17], [32, 17],
        [38, 20], [38, 21],
        [8, 22], [9, 22],
        [22, 15], [23, 15], [24, 15],
        [44, 18], [44, 19],
        [17, 21], [18, 21],
        [35, 22], [36, 22], [37, 22],
        [5, 16], [6, 16],
        [28, 20], [29, 20]
    ];
    for (var i = 0; i < hills.length; i++) {
        var h = hills[i];
        if (h[1] >= 0 && h[1] < ROWS && h[0] >= 0 && h[0] < COLS) {
            gameMap[h[1]][h[0]] = T_HILL;
        }
    }

    // --- SCATTERED TREES in town area ---
    var townTrees = [[15, 27], [22, 27], [37, 27], [43, 27], [9, 36], [15, 42], [30, 45], [45, 42], [8, 30], [45, 30]];
    for (var i = 0; i < townTrees.length; i++) {
        var t = townTrees[i];
        if (t[1] >= 0 && t[1] < ROWS && t[0] >= 0 && t[0] < COLS && gameMap[t[1]][t[0]] === T_GRASS) {
            gameMap[t[1]][t[0]] = T_TREE;
        }
    }

    // --- SMALL WATER PONDS ---
    var ponds = [[20, 14, 2], [40, 13, 1]];
    for (var i = 0; i < ponds.length; i++) {
        var p = ponds[i];
        for (var r = p[1] - p[2]; r <= p[1] + p[2]; r++) {
            for (var c = p[0] - p[2]; c <= p[0] + p[2]; c++) {
                if (r >= 0 && r < ROWS && c >= 0 && c < COLS) {
                    var dist = Math.abs(c - p[0]) + Math.abs(r - p[1]);
                    if (dist <= p[2]) gameMap[r][c] = T_WATER;
                }
            }
        }
    }

    // --- SPAWN POINTS ---
    spawnPoints.player = { x: 25 * TILE + TILE / 2, y: 46 * TILE + TILE / 2 };
    spawnPoints.huggy = { x: 25 * TILE + TILE / 2, y: 8 * TILE + TILE / 2 };
    spawnPoints.king = { x: 25 * TILE + TILE / 2, y: 32 * TILE + TILE / 2 };

    // Zombie spawn positions (spread across map)
    spawnPoints.zombies = [];
    var zombiePositions = [
        // Town zombies
        [14, 30], [16, 34], [19, 37], [28, 36], [35, 38], [37, 34],
        [42, 31], [11, 39], [19, 40], [30, 41], [36, 39], [43, 44],
        [14, 44], [28, 29], [40, 37],
        // Transition zone
        [10, 23], [20, 22], [33, 23], [40, 24], [15, 19],
        // Forest zombies
        [12, 10], [18, 7], [30, 9], [38, 11], [8, 14],
        // Extra near king
        [22, 35], [19, 29], [26, 36], [30, 38]
    ];
    for (var i = 0; i < zombiePositions.length; i++) {
        var zp = zombiePositions[i];
        spawnPoints.zombies.push({ x: zp[0] * TILE + TILE / 2, y: zp[1] * TILE + TILE / 2 });
    }

    // Item spawn positions
    spawnPoints.items = [
        { x: 20 * TILE, y: 42 * TILE, type: 'shotgun' },
        { x: 35 * TILE, y: 30 * TILE, type: 'ar' },
        { x: 25 * TILE, y: 18 * TILE, type: 'grenade' },
        { x: 35 * TILE, y: 10 * TILE, type: 'ar' },
        { x: 40 * TILE, y: 7 * TILE, type: 'shotgun' },
        { x: 10 * TILE, y: 12 * TILE, type: 'grenade' },
        // Health pickups
        { x: 18 * TILE, y: 36 * TILE, type: 'health' },
        { x: 30 * TILE, y: 30 * TILE, type: 'health' },
        { x: 42 * TILE, y: 38 * TILE, type: 'health' },
        { x: 15 * TILE, y: 8 * TILE, type: 'health' },
        { x: 25 * TILE, y: 6 * TILE, type: 'health' },
        { x: 12 * TILE, y: 44 * TILE, type: 'health' },
        { x: 38 * TILE, y: 44 * TILE, type: 'health' },
        { x: 25 * TILE, y: 22 * TILE, type: 'health' },
        // Ammo
        { x: 28 * TILE, y: 40 * TILE, type: 'ammo' },
        { x: 14 * TILE, y: 32 * TILE, type: 'ammo' },
        { x: 38 * TILE, y: 32 * TILE, type: 'ammo' },
        { x: 25 * TILE, y: 16 * TILE, type: 'ammo' }
    ];
}

function tileAt(x, y) {
    var c = Math.floor(x / TILE);
    var r = Math.floor(y / TILE);
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return T_DENSE;
    return gameMap[r][c];
}

function isSolid(x, y, isPlayer) {
    var t = tileAt(x, y);
    if (t === T_WALL || t === T_DENSE || t === T_WATER) return true;
    if (isPlayer && (t === T_HILL || t === T_TREE)) return true;
    return false;
}

function canMoveTo(x, y, radius, isPlayer) {
    // Check 8 points around circle + center
    for (var a = 0; a < Math.PI * 2; a += Math.PI / 4) {
        if (isSolid(x + Math.cos(a) * radius, y + Math.sin(a) * radius, isPlayer)) return false;
    }
    if (isSolid(x, y, isPlayer)) return false;
    return true;
}

function isHillNearby(x, y, radius) {
    for (var a = 0; a < Math.PI * 2; a += Math.PI / 4) {
        var t = tileAt(x + Math.cos(a) * radius, y + Math.sin(a) * radius);
        if (t === T_HILL) return true;
    }
    return false;
}

function moveEntity(ent, dx, dy, radius, isPlayer) {
    if (canMoveTo(ent.x + dx, ent.y + dy, radius, isPlayer)) {
        ent.x += dx; ent.y += dy; return true;
    }
    if (dx !== 0 && canMoveTo(ent.x + dx, ent.y, radius, isPlayer)) {
        ent.x += dx; return true;
    }
    if (dy !== 0 && canMoveTo(ent.x, ent.y + dy, radius, isPlayer)) {
        ent.y += dy; return true;
    }
    return false;
}
