// ============================================
// ENTITIES - Player, Enemies, Bosses
// ============================================

var player = null;
var enemies = [];
var totalEnemies = 0;
var killedEnemies = 0;
var scaredTimer = 0;
var scaredText = '';
var medalDropped = false;

// ---- PLAYER ----
function createPlayer() {
    player = {
        x: spawnPoints.player.x,
        y: spawnPoints.player.y,
        hp: 100,
        maxHp: 100,
        angle: -Math.PI / 2,
        speed: 3,
        radius: 12,
        weapons: [{ key: 'pistol', ammo: Infinity }],
        activeWpn: 0,
        lastShot: 0,
        mythic: false,
        dead: false,
        invulnTimer: 0,
        killCount: 0
    };
}

function updatePlayer(dt, now) {
    if (player.dead) return;

    // Invulnerability timer
    if (player.invulnTimer > 0) player.invulnTimer -= dt;

    // Keyboard input for desktop testing
    var keys = window._keys || {};
    var kx = 0, ky = 0;
    if (keys['w'] || keys['W'] || keys['ArrowUp']) ky -= 1;
    if (keys['s'] || keys['S'] || keys['ArrowDown']) ky += 1;
    if (keys['a'] || keys['A'] || keys['ArrowLeft']) kx -= 1;
    if (keys['d'] || keys['D'] || keys['ArrowRight']) kx += 1;
    // Weapon switch with number keys
    if (keys['1'] && player.weapons.length > 0) player.activeWpn = 0;
    if (keys['2'] && player.weapons.length > 1) player.activeWpn = 1;
    if (keys['3'] && player.weapons.length > 2) player.activeWpn = 2;
    if (keys['4'] && player.weapons.length > 3) player.activeWpn = 3;

    // Movement (combine touch + keyboard)
    var spd = player.speed * dt;
    var mdx = moveJoy.dx || kx;
    var mdy = moveJoy.dy || ky;
    // Normalize diagonal
    var mlen = Math.sqrt(mdx * mdx + mdy * mdy);
    if (mlen > 1) { mdx /= mlen; mdy /= mlen; }
    var dx = mdx * spd;
    var dy = mdy * spd;

    if (dx !== 0 || dy !== 0) {
        var moved = moveEntity(player, dx, dy, player.radius, true);
        if (!moved && isHillNearby(player.x + dx, player.y + dy, player.radius + 4)) {
            if (scaredTimer <= 0) {
                scaredTimer = 50;
                scaredText = 'TOO SCARY!';
                shake(3);
                playSound('scared');
            }
        }
    }

    // Scared timer
    if (scaredTimer > 0) scaredTimer -= dt;

    // Aim direction
    if (aimJoy.active && (Math.abs(aimJoy.dx) > 0.1 || Math.abs(aimJoy.dy) > 0.1)) {
        player.angle = Math.atan2(aimJoy.dy, aimJoy.dx);

        // Auto-fire when aiming
        var w = player.weapons[player.activeWpn];
        var wpn = WPNS[w.key];
        if (now - player.lastShot >= wpn.rate) {
            if (w.ammo > 0) {
                if (wpn.isGrenade) {
                    throwGrenade(player.x + Math.cos(player.angle) * 16,
                                 player.y + Math.sin(player.angle) * 16, player.angle);
                } else {
                    fireBullet(player.x + Math.cos(player.angle) * 16,
                               player.y + Math.sin(player.angle) * 16, player.angle, w.key, true);
                }
                if (w.ammo !== Infinity) w.ammo--;
                player.lastShot = now;
            }
        }
    }
}

function damagePlayer(dmg) {
    if (player.invulnTimer > 0 || player.dead) return;
    player.hp -= dmg;
    player.invulnTimer = 15; // Brief invulnerability
    spawnBlood(player.x, player.y, 5);
    spawnFloatText(player.x, player.y - 20, '-' + dmg, COL.HP);
    shake(4);
    playSound('hit');
    if (player.hp <= 0) {
        player.hp = 0;
        player.dead = true;
        playSound('death');
    }
}

function transformPlayer() {
    player.mythic = true;
    player.hp = 100;
    player.maxHp = 150;
    player.hp = 150;
    player.speed = 3.8;
    // Give mythic weapons
    player.weapons = [
        { key: 'pistol', ammo: Infinity },
        { key: 'mythic_ar', ammo: WPNS.mythic_ar.max },
        { key: 'mythic_sg', ammo: WPNS.mythic_sg.max }
    ];
    player.activeWpn = 1;
    shake(15);
    playSound('medallion');
    spawnFloatText(player.x, player.y - 30, 'MEDALLION POWER!', COL.MYTHIC);
    // Big particle burst
    for (var i = 0; i < 40; i++) {
        var a = Math.random() * Math.PI * 2;
        var s = Math.random() * 4 + 2;
        spawnParticle(player.x, player.y, Math.cos(a) * s, Math.sin(a) * s,
            Math.random() > 0.5 ? COL.GOLD : COL.MYTHIC, 40 + Math.random() * 20, 3 + Math.random() * 3);
    }
}

// ---- ENEMIES ----
function createEnemies() {
    enemies = [];
    killedEnemies = 0;

    // Regular zombies
    for (var i = 0; i < spawnPoints.zombies.length; i++) {
        var sp = spawnPoints.zombies[i];
        enemies.push(createZombie(sp.x, sp.y, false));
    }

    // Huggy Wuggy
    enemies.push(createHuggy(spawnPoints.huggy.x, spawnPoints.huggy.y));

    // Zombie King
    enemies.push(createKing(spawnPoints.king.x, spawnPoints.king.y));

    totalEnemies = enemies.length;
}

function createZombie(x, y, elite) {
    return {
        x: x, y: y,
        hp: elite ? 60 : 30,
        maxHp: elite ? 60 : 30,
        speed: elite ? 1.8 : 1.4,
        radius: 10,
        dmg: elite ? 12 : 8,
        detectRange: elite ? 220 : 180,
        attackRange: 22,
        type: 'zombie',
        elite: elite || false,
        state: 'idle', // idle, patrol, chase, attack
        stateTimer: 0,
        patrolAngle: Math.random() * Math.PI * 2,
        lastAttack: 0,
        dead: false,
        deathTimer: 0,
        angle: 0,
        isBoss: false
    };
}

function createHuggy(x, y) {
    return {
        x: x, y: y,
        hp: 200,
        maxHp: 200,
        speed: 2.2,
        radius: 20,
        dmg: 18,
        detectRange: 250,
        attackRange: 28,
        type: 'huggy',
        state: 'patrol',
        stateTimer: 0,
        patrolAngle: Math.random() * Math.PI * 2,
        lastAttack: 0,
        dead: false,
        deathTimer: 0,
        angle: 0,
        isBoss: true,
        roamCenter: { x: x, y: y },
        roamRadius: 200
    };
}

function createKing(x, y) {
    return {
        x: x, y: y,
        hp: 400,
        maxHp: 400,
        speed: 0, // Doesn't move
        radius: 22,
        dmg: 15,
        detectRange: 150,
        attackRange: 30,
        type: 'king',
        state: 'idle',
        stateTimer: 0,
        patrolAngle: 0,
        lastAttack: 0,
        lastSummon: 0,
        dead: false,
        deathTimer: 0,
        angle: 0,
        isBoss: true
    };
}

function updateEnemies(dt, now) {
    for (var i = 0; i < enemies.length; i++) {
        var e = enemies[i];
        if (e.dead) {
            e.deathTimer -= dt;
            continue;
        }

        var dx = player.x - e.x;
        var dy = player.y - e.y;
        var dist = Math.sqrt(dx * dx + dy * dy);

        if (e.type === 'king') {
            updateKing(e, dist, dx, dy, dt, now, i);
        } else if (e.type === 'huggy') {
            updateHuggy(e, dist, dx, dy, dt, now);
        } else {
            updateZombie(e, dist, dx, dy, dt, now);
        }

        e.angle = Math.atan2(dy, dx);
    }
}

function updateZombie(e, dist, dx, dy, dt, now) {
    e.stateTimer -= dt;

    switch (e.state) {
        case 'idle':
            if (dist < e.detectRange) {
                e.state = 'chase';
            } else if (e.stateTimer <= 0) {
                e.state = 'patrol';
                e.patrolAngle = Math.random() * Math.PI * 2;
                e.stateTimer = 60 + Math.random() * 120;
            }
            break;

        case 'patrol':
            var mx = Math.cos(e.patrolAngle) * e.speed * 0.5 * dt;
            var my = Math.sin(e.patrolAngle) * e.speed * 0.5 * dt;
            if (!moveEntity(e, mx, my, e.radius, false)) {
                e.patrolAngle = Math.random() * Math.PI * 2;
            }
            if (dist < e.detectRange) e.state = 'chase';
            if (e.stateTimer <= 0) {
                e.state = 'idle';
                e.stateTimer = 30 + Math.random() * 60;
            }
            break;

        case 'chase':
            if (dist > e.detectRange * 1.5) {
                e.state = 'idle';
                e.stateTimer = 60;
                break;
            }
            if (dist > e.attackRange) {
                var spd = e.speed * dt;
                var ndx = (dx / dist) * spd;
                var ndy = (dy / dist) * spd;
                moveEntity(e, ndx, ndy, e.radius, false);
            }
            if (dist < e.attackRange && now - e.lastAttack > 800) {
                e.state = 'attack';
                e.lastAttack = now;
            }
            break;

        case 'attack':
            if (dist < e.attackRange + 10) {
                damagePlayer(e.dmg);
            }
            e.state = 'chase';
            break;
    }
}

function updateHuggy(e, dist, dx, dy, dt, now) {
    e.stateTimer -= dt;

    if (dist < e.detectRange) {
        // Chase player
        e.state = 'chase';
        if (dist > e.attackRange) {
            var spd = e.speed * dt;
            moveEntity(e, (dx / dist) * spd, (dy / dist) * spd, e.radius, false);
        } else if (now - e.lastAttack > 600) {
            damagePlayer(e.dmg);
            e.lastAttack = now;
            shake(6);
        }
    } else {
        // Roam around spawn
        e.state = 'patrol';
        if (e.stateTimer <= 0) {
            e.patrolAngle = Math.random() * Math.PI * 2;
            e.stateTimer = 60 + Math.random() * 90;
        }
        var mx = Math.cos(e.patrolAngle) * e.speed * 0.4 * dt;
        var my = Math.sin(e.patrolAngle) * e.speed * 0.4 * dt;
        moveEntity(e, mx, my, e.radius, false);
        // Stay near roam center
        var rcx = e.x - e.roamCenter.x;
        var rcy = e.y - e.roamCenter.y;
        var rcd = Math.sqrt(rcx * rcx + rcy * rcy);
        if (rcd > e.roamRadius) {
            e.patrolAngle = Math.atan2(-rcy, -rcx) + (Math.random() - 0.5) * 1;
        }
    }
}

function updateKing(e, dist, dx, dy, dt, now, idx) {
    // King stands still but attacks when close
    if (dist < e.attackRange + 10 && now - e.lastAttack > 1000) {
        damagePlayer(e.dmg);
        e.lastAttack = now;
        shake(8);
        spawnFloatText(e.x, e.y - 30, 'SLAM!', COL.KING_CROWN);
    }

    // Summon reinforcements periodically
    if (dist < e.detectRange && now - e.lastSummon > 8000) {
        e.lastSummon = now;
        spawnFloatText(e.x, e.y - 40, 'SUMMONING!', COL.SCARED);
        playSound('boss_roar');
        // Spawn 2 elite zombies at valid positions near king's door
        for (var s = 0; s < 2; s++) {
            // Spawn outside the building (below the door at row 34)
            var sx = e.x + (s === 0 ? -30 : 30);
            var sy = e.y + 100 + Math.random() * 40;
            // Make sure spawn position is valid
            if (!canMoveTo(sx, sy, 10, false)) {
                sx = e.x;
                sy = e.y + 120;
            }
            var zombie = createZombie(sx, sy, true);
            zombie.state = 'chase';
            enemies.push(zombie);
            totalEnemies++;
        }
    }
}

function checkBulletHitEnemies(bullet) {
    for (var i = 0; i < enemies.length; i++) {
        var e = enemies[i];
        if (e.dead) continue;
        var dx = bullet.x - e.x;
        var dy = bullet.y - e.y;
        if (dx * dx + dy * dy < e.radius * e.radius) {
            damageEnemy(i, bullet.dmg);
            return true;
        }
    }
    return false;
}

function damageEnemy(idx, dmg) {
    var e = enemies[idx];
    e.hp -= dmg;
    spawnBlood(e.x, e.y, 3);
    spawnFloatText(e.x, e.y - e.radius - 5, '' + dmg, COL.WHITE);
    playSound('enemy_hit');

    if (e.state === 'idle' || e.state === 'patrol') {
        e.state = 'chase';
    }

    if (e.hp <= 0) {
        e.dead = true;
        e.deathTimer = 60;
        killedEnemies++;
        player.killCount++;
        playSound('zombie_die');
        spawnBlood(e.x, e.y, 8);

        // Boss drops
        if (e.type === 'king' && !medalDropped) {
            medalDropped = true;
            items.push({
                x: e.x, y: e.y,
                type: 'medallion',
                picked: false,
                bobPhase: 0
            });
            spawnFloatText(e.x, e.y - 30, 'MEDALLION DROPPED!', COL.GOLD);
            shake(20);
        }
        if (e.type === 'huggy') {
            // Drop good weapons
            items.push({ x: e.x - 15, y: e.y, type: 'shotgun', picked: false, bobPhase: 0 });
            items.push({ x: e.x + 15, y: e.y, type: 'ar', picked: false, bobPhase: 0 });
            spawnFloatText(e.x, e.y - 30, 'BOSS DEFEATED!', COL.GOLD);
            shake(15);
        }

        // Check win condition
        checkWinCondition();
    }
}

function checkWinCondition() {
    for (var i = 0; i < enemies.length; i++) {
        if (!enemies[i].dead) return;
    }
    // All enemies dead!
    gameState = S_WON;
    playSound('victory');
}
