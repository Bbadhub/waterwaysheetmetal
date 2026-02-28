// ============================================
// ENGINE - Canvas, Camera, Input, Particles, Projectiles, Items
// ============================================

var canvas, ctx, fogCanvas, fogCtx;
var W = 0, H = 0, dpr = 1;
var camera = { x: 0, y: 0, shakeX: 0, shakeY: 0, shakeMag: 0 };

// Input state
var moveJoy = { active: false, id: -1, bx: 0, by: 0, tx: 0, ty: 0, dx: 0, dy: 0 };
var aimJoy = { active: false, id: -1, bx: 0, by: 0, tx: 0, ty: 0, dx: 0, dy: 0 };
var touchIds = {};

// Game collections
var bullets = [];
var particles = [];
var items = [];
var floatTexts = [];
var grenades = [];

// ---- CANVAS SETUP ----
function setupCanvas() {
    canvas = document.getElementById('gc');
    ctx = canvas.getContext('2d');
    dpr = window.devicePixelRatio || 1;
    resizeCanvas();

    fogCanvas = document.createElement('canvas');
    fogCtx = fogCanvas.getContext('2d');
    fogCanvas.width = W * dpr;
    fogCanvas.height = H * dpr;

    window.addEventListener('resize', resizeCanvas);
}

function resizeCanvas() {
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (fogCanvas) {
        fogCanvas.width = W * dpr;
        fogCanvas.height = H * dpr;
    }
}

// ---- CAMERA ----
function updateCamera(targetX, targetY, dt) {
    var lerp = 0.08 * dt;
    camera.x += (targetX - W / 2 - camera.x) * lerp;
    camera.y += (targetY - H / 2 - camera.y) * lerp;

    // Clamp to map bounds
    camera.x = Math.max(0, Math.min(WORLD_W - W, camera.x));
    camera.y = Math.max(0, Math.min(WORLD_H - H, camera.y));

    // Shake decay
    if (camera.shakeMag > 0.1) {
        camera.shakeX = (Math.random() - 0.5) * camera.shakeMag;
        camera.shakeY = (Math.random() - 0.5) * camera.shakeMag;
        camera.shakeMag *= 0.85;
    } else {
        camera.shakeX = 0;
        camera.shakeY = 0;
        camera.shakeMag = 0;
    }
}

function shake(mag) {
    camera.shakeMag = Math.max(camera.shakeMag, mag);
}

function worldToScreen(wx, wy) {
    return {
        x: wx - camera.x + camera.shakeX,
        y: wy - camera.y + camera.shakeY
    };
}

// ---- INPUT ----
function setupInput() {
    canvas.addEventListener('touchstart', onTouchStart, { passive: false });
    canvas.addEventListener('touchmove', onTouchMove, { passive: false });
    canvas.addEventListener('touchend', onTouchEnd, { passive: false });
    canvas.addEventListener('touchcancel', onTouchEnd, { passive: false });
    // Prevent iOS scroll/zoom/bounce
    document.addEventListener('gesturestart', function(e) { e.preventDefault(); }, { passive: false });
    document.addEventListener('gesturechange', function(e) { e.preventDefault(); }, { passive: false });
    document.addEventListener('touchmove', function(e) { e.preventDefault(); }, { passive: false });

    // Keyboard input for desktop testing
    var keys = {};
    document.addEventListener('keydown', function(e) { keys[e.key] = true; });
    document.addEventListener('keyup', function(e) { keys[e.key] = false; });
    // Mouse aim for desktop
    canvas.addEventListener('mousedown', function(e) {
        if (gameState !== S_PLAYING) { handleScreenTap(e.clientX, e.clientY); return; }
        aimJoy.active = true;
        aimJoy.bx = W / 2; aimJoy.by = H / 2;
        aimJoy.tx = e.clientX; aimJoy.ty = e.clientY;
        updateJoystick(aimJoy, e.clientX, e.clientY);
    });
    canvas.addEventListener('mousemove', function(e) {
        if (aimJoy.active) updateJoystick(aimJoy, e.clientX, e.clientY);
    });
    canvas.addEventListener('mouseup', function() {
        aimJoy.active = false; aimJoy.dx = 0; aimJoy.dy = 0;
    });
    // Keyboard movement polling (called from update)
    window._keys = keys;
}

function onTouchStart(e) {
    e.preventDefault();
    for (var i = 0; i < e.changedTouches.length; i++) {
        var t = e.changedTouches[i];
        var x = t.clientX, y = t.clientY;

        // Handle non-playing states
        if (gameState !== S_PLAYING) {
            handleScreenTap(x, y);
            return;
        }

        // Weapon buttons zone (check first)
        if (y > H * 0.56 && y < H * 0.66) {
            var wpnIdx = getWeaponButtonAt(x, y);
            if (wpnIdx >= 0) {
                player.activeWpn = wpnIdx;
                continue;
            }
        }

        // Joystick zones (bottom 40%)
        if (y > H * 0.6) {
            if (x < W / 2) {
                // Move joystick
                moveJoy.active = true;
                moveJoy.id = t.identifier;
                moveJoy.bx = x;
                moveJoy.by = y;
                moveJoy.tx = x;
                moveJoy.ty = y;
                moveJoy.dx = 0;
                moveJoy.dy = 0;
            } else {
                // Aim joystick
                aimJoy.active = true;
                aimJoy.id = t.identifier;
                aimJoy.bx = x;
                aimJoy.by = y;
                aimJoy.tx = x;
                aimJoy.ty = y;
                aimJoy.dx = 0;
                aimJoy.dy = 0;
            }
        }
        touchIds[t.identifier] = true;
    }
}

function onTouchMove(e) {
    e.preventDefault();
    for (var i = 0; i < e.changedTouches.length; i++) {
        var t = e.changedTouches[i];
        if (t.identifier === moveJoy.id && moveJoy.active) {
            updateJoystick(moveJoy, t.clientX, t.clientY);
        }
        if (t.identifier === aimJoy.id && aimJoy.active) {
            updateJoystick(aimJoy, t.clientX, t.clientY);
        }
    }
}

function onTouchEnd(e) {
    e.preventDefault();
    for (var i = 0; i < e.changedTouches.length; i++) {
        var t = e.changedTouches[i];
        if (t.identifier === moveJoy.id) {
            moveJoy.active = false;
            moveJoy.id = -1;
            moveJoy.dx = 0;
            moveJoy.dy = 0;
        }
        if (t.identifier === aimJoy.id) {
            aimJoy.active = false;
            aimJoy.id = -1;
            aimJoy.dx = 0;
            aimJoy.dy = 0;
        }
        delete touchIds[t.identifier];
    }
}

function updateJoystick(joy, tx, ty) {
    joy.tx = tx;
    joy.ty = ty;
    var dx = tx - joy.bx;
    var dy = ty - joy.by;
    var dist = Math.sqrt(dx * dx + dy * dy);
    var maxR = 50;
    if (dist > maxR) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
        joy.tx = joy.bx + dx;
        joy.ty = joy.by + dy;
    }
    var dead = 8;
    if (dist < dead) {
        joy.dx = 0;
        joy.dy = 0;
    } else {
        joy.dx = dx / maxR;
        joy.dy = dy / maxR;
    }
}

function getWeaponButtonAt(x, y) {
    if (!player || !player.weapons) return -1;
    var btnSz = 44;
    var gap = 8;
    var count = player.weapons.length;
    var totalW = count * btnSz + (count - 1) * gap;
    var startX = (W - totalW) / 2;
    var btnY = H * 0.57;
    for (var i = 0; i < count; i++) {
        var bx = startX + i * (btnSz + gap);
        if (x > bx && x < bx + btnSz && y > btnY && y < btnY + btnSz) {
            return i;
        }
    }
    return -1;
}

// ---- PARTICLES ----
function spawnParticle(x, y, vx, vy, color, life, size) {
    if (particles.length > 150) return;
    particles.push({ x: x, y: y, vx: vx, vy: vy, col: color, life: life, maxLife: life, sz: size || 3 });
}

function spawnBlood(x, y, count) {
    for (var i = 0; i < count; i++) {
        var a = Math.random() * Math.PI * 2;
        var s = Math.random() * 3 + 1;
        spawnParticle(x, y, Math.cos(a) * s, Math.sin(a) * s,
            Math.random() > 0.5 ? COL.BLOOD : COL.BLOOD_B, 20 + Math.random() * 15, 2 + Math.random() * 2);
    }
}

function spawnExplosion(x, y) {
    for (var i = 0; i < 30; i++) {
        var a = Math.random() * Math.PI * 2;
        var s = Math.random() * 5 + 2;
        var col = Math.random() > 0.4 ? COL.EXPLOSION : COL.EXPLOSION_IN;
        spawnParticle(x, y, Math.cos(a) * s, Math.sin(a) * s, col, 25 + Math.random() * 20, 3 + Math.random() * 4);
    }
    shake(12);
    playSound('explosion');
}

function spawnMuzzleFlash(x, y, angle) {
    for (var i = 0; i < 4; i++) {
        var a = angle + (Math.random() - 0.5) * 0.5;
        var s = Math.random() * 3 + 2;
        spawnParticle(x, y, Math.cos(a) * s, Math.sin(a) * s, COL.MUZZLE, 6 + Math.random() * 4, 2 + Math.random() * 2);
    }
}

function updateParticles(dt) {
    for (var i = particles.length - 1; i >= 0; i--) {
        var p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.95;
        p.vy *= 0.95;
        p.life -= dt;
        if (p.life <= 0) particles.splice(i, 1);
    }
}

// ---- FLOATING TEXT ----
function spawnFloatText(x, y, text, color) {
    floatTexts.push({ x: x, y: y, text: text, col: color || COL.WHITE, life: 40, maxLife: 40 });
}

function updateFloatTexts(dt) {
    for (var i = floatTexts.length - 1; i >= 0; i--) {
        floatTexts[i].y -= 0.8 * dt;
        floatTexts[i].life -= dt;
        if (floatTexts[i].life <= 0) floatTexts.splice(i, 1);
    }
}

// ---- PROJECTILES (BULLETS) ----
function fireBullet(x, y, angle, wpn, isPlayer) {
    var w = WPNS[wpn];
    if (!w) return;
    for (var i = 0; i < w.pellets; i++) {
        var a = angle + (Math.random() - 0.5) * w.spread * 2;
        bullets.push({
            x: x, y: y,
            vx: Math.cos(a) * w.spd,
            vy: Math.sin(a) * w.spd,
            dmg: w.dmg,
            range: w.range,
            dist: 0,
            col: w.mythic ? COL.MYTHIC : COL.MUZZLE,
            sz: w.bsz,
            isPlayer: isPlayer
        });
    }
    spawnMuzzleFlash(x + Math.cos(angle) * 16, y + Math.sin(angle) * 16, angle);
    shake(w.pellets > 1 ? 4 : 2);
    playSound(w.pellets > 1 ? 'shotgun' : (w.rate < 150 ? 'ar' : 'pistol'));
}

function throwGrenade(x, y, angle) {
    grenades.push({
        x: x, y: y,
        vx: Math.cos(angle) * 5,
        vy: Math.sin(angle) * 5,
        timer: 90, // frames until explode
        col: COL.EXPLOSION
    });
    playSound('grenade_throw');
}

function updateBullets(dt) {
    for (var i = bullets.length - 1; i >= 0; i--) {
        var b = bullets[i];
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.dist += Math.sqrt(b.vx * b.vx + b.vy * b.vy) * dt;

        // Wall collision
        var t = tileAt(b.x, b.y);
        if (t === T_WALL || t === T_DENSE) {
            spawnParticle(b.x, b.y, 0, 0, '#888', 10, 2);
            bullets.splice(i, 1);
            continue;
        }

        // Range limit
        if (b.dist > b.range) {
            bullets.splice(i, 1);
            continue;
        }

        // Hit detection
        if (b.isPlayer) {
            // Check enemy hits
            var hit = checkBulletHitEnemies(b);
            if (hit) { bullets.splice(i, 1); continue; }
        } else {
            // Check player hit
            var dx = b.x - player.x;
            var dy = b.y - player.y;
            if (dx * dx + dy * dy < 14 * 14) {
                damagePlayer(b.dmg);
                bullets.splice(i, 1);
                continue;
            }
        }
    }
}

function updateGrenades(dt) {
    for (var i = grenades.length - 1; i >= 0; i--) {
        var g = grenades[i];
        g.x += g.vx * dt;
        g.y += g.vy * dt;
        g.vx *= 0.96;
        g.vy *= 0.96;
        g.timer -= dt;

        if (g.timer <= 0) {
            // Explode
            spawnExplosion(g.x, g.y);
            // Damage everything in radius
            var radius = 80;
            for (var j = 0; j < enemies.length; j++) {
                var e = enemies[j];
                if (e.dead) continue;
                var dx = e.x - g.x, dy = e.y - g.y;
                if (dx * dx + dy * dy < radius * radius) {
                    damageEnemy(j, 80);
                }
            }
            // Damage player too
            var pdx = player.x - g.x, pdy = player.y - g.y;
            if (pdx * pdx + pdy * pdy < radius * radius) {
                damagePlayer(40); // Self-damage is reduced
            }
            grenades.splice(i, 1);
        }
    }
}

// ---- ITEMS ----
function spawnItems() {
    items = [];
    for (var i = 0; i < spawnPoints.items.length; i++) {
        var si = spawnPoints.items[i];
        items.push({
            x: si.x + TILE / 2,
            y: si.y + TILE / 2,
            type: si.type,
            picked: false,
            bobPhase: Math.random() * Math.PI * 2
        });
    }
}

function updateItems(dt) {
    for (var i = 0; i < items.length; i++) {
        var it = items[i];
        if (it.picked) continue;
        it.bobPhase += 0.05 * dt;
        // Check player pickup
        var dx = player.x - it.x, dy = player.y - it.y;
        if (dx * dx + dy * dy < 24 * 24) {
            pickupItem(it);
            it.picked = true;
        }
    }
}

function pickupItem(it) {
    playSound('pickup');
    if (it.type === 'health') {
        player.hp = Math.min(player.maxHp, player.hp + 25);
        spawnFloatText(player.x, player.y - 20, '+25 HP', '#44ff44');
    } else if (it.type === 'ammo') {
        // Refill first non-pistol weapon with ammo
        var refilled = false;
        for (var wi = 0; wi < player.weapons.length; wi++) {
            var pw = player.weapons[wi];
            if (pw.key !== 'pistol') {
                var wpnDef = WPNS[pw.key];
                pw.ammo = Math.min(wpnDef.max, pw.ammo + Math.floor(wpnDef.max / 2));
                refilled = true;
            }
        }
        if (refilled) {
            spawnFloatText(player.x, player.y - 20, '+AMMO', COL.AMMO);
        } else {
            spawnFloatText(player.x, player.y - 20, 'NO WEAPON', '#888');
        }
    } else if (it.type === 'shotgun') {
        addWeapon('shotgun');
        spawnFloatText(player.x, player.y - 20, 'SHOTGUN!', COL.GOLD);
    } else if (it.type === 'ar') {
        addWeapon('ar');
        spawnFloatText(player.x, player.y - 20, 'ASSAULT RIFLE!', COL.GOLD);
    } else if (it.type === 'grenade') {
        addWeapon('grenade');
        spawnFloatText(player.x, player.y - 20, 'GRENADES!', COL.GOLD);
    } else if (it.type === 'medallion') {
        transformPlayer();
    }
}

function addWeapon(key) {
    // Check if player already has it
    for (var i = 0; i < player.weapons.length; i++) {
        if (player.weapons[i].key === key) {
            // Refill ammo
            player.weapons[i].ammo = WPNS[key].max;
            return;
        }
    }
    player.weapons.push({ key: key, ammo: WPNS[key].ammo });
    player.activeWpn = player.weapons.length - 1;
}
