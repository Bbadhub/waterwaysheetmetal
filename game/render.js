// ============================================
// RENDERING - Map, Entities, Fog, HUD, Screens
// ============================================

var storyScroll = 0;
var titlePulse = 0;
var safeTop = 48; // Offset for iPhone notch

// ---- MAP RENDERING ----
function renderMap() {
    var startCol = Math.max(0, Math.floor(camera.x / TILE));
    var startRow = Math.max(0, Math.floor(camera.y / TILE));
    var endCol = Math.min(COLS, Math.ceil((camera.x + W) / TILE) + 1);
    var endRow = Math.min(ROWS, Math.ceil((camera.y + H) / TILE) + 1);

    for (var r = startRow; r < endRow; r++) {
        for (var c = startCol; c < endCol; c++) {
            var sx = c * TILE - camera.x + camera.shakeX;
            var sy = r * TILE - camera.y + camera.shakeY;
            var tile = gameMap[r][c];

            switch (tile) {
                case T_GRASS:
                    ctx.fillStyle = ((r + c) % 3 === 0) ? COL.GRASS2 : COL.GRASS1;
                    ctx.fillRect(sx, sy, TILE + 1, TILE + 1);
                    break;
                case T_ROAD:
                    ctx.fillStyle = COL.ROAD;
                    ctx.fillRect(sx, sy, TILE + 1, TILE + 1);
                    // Road markings
                    if ((r + c) % 4 === 0) {
                        ctx.fillStyle = COL.ROAD_MARK;
                        ctx.fillRect(sx + TILE / 2 - 1, sy + 2, 2, TILE - 4);
                    }
                    break;
                case T_WALL:
                    ctx.fillStyle = COL.WALL;
                    ctx.fillRect(sx, sy, TILE + 1, TILE + 1);
                    ctx.fillStyle = COL.WALL_DARK;
                    ctx.fillRect(sx, sy + TILE - 4, TILE + 1, 4);
                    break;
                case T_FLOOR:
                    ctx.fillStyle = COL.FLOOR;
                    ctx.fillRect(sx, sy, TILE + 1, TILE + 1);
                    break;
                case T_TREE:
                    ctx.fillStyle = ((r + c) % 3 === 0) ? COL.GRASS2 : COL.GRASS1;
                    ctx.fillRect(sx, sy, TILE + 1, TILE + 1);
                    // Trunk
                    ctx.fillStyle = COL.TREE_TRUNK;
                    ctx.fillRect(sx + TILE / 2 - 3, sy + TILE / 2, 6, TILE / 2);
                    // Canopy
                    ctx.fillStyle = COL.TREE_TOP;
                    ctx.beginPath();
                    ctx.arc(sx + TILE / 2, sy + TILE / 2 - 2, TILE / 2 - 4, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.fillStyle = COL.TREE_DARK;
                    ctx.beginPath();
                    ctx.arc(sx + TILE / 2 - 3, sy + TILE / 2 - 4, TILE / 4, 0, Math.PI * 2);
                    ctx.fill();
                    break;
                case T_HILL:
                    ctx.fillStyle = COL.HILL;
                    ctx.fillRect(sx, sy, TILE + 1, TILE + 1);
                    ctx.fillStyle = COL.HILL_TOP;
                    ctx.fillRect(sx + 4, sy + 4, TILE - 8, TILE - 12);
                    ctx.fillStyle = COL.HILL_EDGE;
                    ctx.fillRect(sx, sy + TILE - 6, TILE + 1, 6);
                    // Warning stripes
                    ctx.fillStyle = COL.HILL_WARN;
                    for (var s = 0; s < 3; s++) {
                        ctx.fillRect(sx + 5 + s * 12, sy + 2, 8, 2);
                    }
                    break;
                case T_WATER:
                    ctx.fillStyle = COL.WATER;
                    ctx.fillRect(sx, sy, TILE + 1, TILE + 1);
                    // Shimmer
                    var shimmer = Math.sin((r * 3 + c * 5 + Date.now() * 0.002)) * 0.3 + 0.5;
                    ctx.fillStyle = 'rgba(100,150,200,' + (shimmer * 0.15) + ')';
                    ctx.fillRect(sx + 4, sy + 8, TILE - 8, 2);
                    break;
                case T_DENSE:
                    ctx.fillStyle = '#0e1e0e';
                    ctx.fillRect(sx, sy, TILE + 1, TILE + 1);
                    ctx.fillStyle = COL.TREE_DARK;
                    ctx.beginPath();
                    ctx.arc(sx + TILE / 2, sy + TILE / 2, TILE / 2, 0, Math.PI * 2);
                    ctx.fill();
                    break;
            }
        }
    }
}

// ---- ENTITY RENDERING ----
function renderItems() {
    for (var i = 0; i < items.length; i++) {
        var it = items[i];
        if (it.picked) continue;
        var s = worldToScreen(it.x, it.y);
        var bob = Math.sin(it.bobPhase) * 3;

        if (it.type === 'medallion') {
            // Special glow
            ctx.fillStyle = 'rgba(255,215,0,0.2)';
            ctx.beginPath();
            ctx.arc(s.x, s.y + bob, 20, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = COL.MEDAL;
            ctx.beginPath();
            ctx.arc(s.x, s.y + bob, 10, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = COL.MEDAL_IN;
            ctx.beginPath();
            ctx.arc(s.x, s.y + bob, 6, 0, Math.PI * 2);
            ctx.fill();
            // Star in center
            ctx.fillStyle = COL.WHITE;
            ctx.font = '10px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('\u2605', s.x, s.y + bob + 4);
        } else {
            // Weapon/item pickup
            var col = it.type === 'health' ? '#44ff44' :
                      it.type === 'ammo' ? COL.AMMO :
                      it.type === 'shotgun' ? '#8B4513' :
                      it.type === 'ar' ? '#666' : '#3a5a2a';
            ctx.fillStyle = 'rgba(255,255,255,0.15)';
            ctx.beginPath();
            ctx.arc(s.x, s.y + bob, 14, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.arc(s.x, s.y + bob, 8, 0, Math.PI * 2);
            ctx.fill();
            // Label
            ctx.fillStyle = COL.WHITE;
            ctx.font = '8px sans-serif';
            ctx.textAlign = 'center';
            var label = it.type === 'health' ? '+' : it.type === 'ammo' ? 'A' :
                        it.type.charAt(0).toUpperCase();
            ctx.fillText(label, s.x, s.y + bob + 3);
        }
    }
}

function renderPlayer() {
    if (player.dead) return;
    var s = worldToScreen(player.x, player.y);

    // Invulnerability flash
    if (player.invulnTimer > 0 && Math.floor(player.invulnTimer) % 4 < 2) return;

    // Mythic glow
    if (player.mythic) {
        ctx.fillStyle = COL.MYTHIC_GLOW;
        ctx.beginPath();
        ctx.arc(s.x, s.y, 22, 0, Math.PI * 2);
        ctx.fill();
    }

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(s.x, s.y + 5, 13, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Body
    ctx.fillStyle = player.mythic ? COL.PLAYER_MYTHIC : COL.PLAYER;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Head
    ctx.fillStyle = COL.PLAYER_SKIN;
    ctx.beginPath();
    ctx.arc(s.x, s.y - 4, 8, 0, Math.PI * 2);
    ctx.fill();

    // Hair
    ctx.fillStyle = COL.PLAYER_HAIR;
    ctx.beginPath();
    ctx.arc(s.x, s.y - 7, 7, Math.PI, Math.PI * 2);
    ctx.fill();

    // Gun
    var gx = Math.cos(player.angle) * 18;
    var gy = Math.sin(player.angle) * 18;
    ctx.strokeStyle = player.mythic ? COL.MYTHIC : '#888';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(s.x + Math.cos(player.angle) * 10, s.y + Math.sin(player.angle) * 10);
    ctx.lineTo(s.x + gx, s.y + gy);
    ctx.stroke();
}

function renderEnemies() {
    for (var i = 0; i < enemies.length; i++) {
        var e = enemies[i];
        if (e.dead) {
            if (e.deathTimer > 0) renderCorpse(e);
            continue;
        }

        // Distance check for visibility
        var dx = e.x - player.x, dy = e.y - player.y;
        if (dx * dx + dy * dy > 350 * 350) continue;

        var s = worldToScreen(e.x, e.y);

        if (e.type === 'huggy') {
            renderHuggy(s, e);
        } else if (e.type === 'king') {
            renderKing(s, e);
        } else {
            renderZombie(s, e);
        }

        // Health bar (if damaged)
        if (e.hp < e.maxHp) {
            var barW = e.radius * 2;
            var barH = 3;
            var barX = s.x - barW / 2;
            var barY = s.y - e.radius - 8;
            ctx.fillStyle = COL.HP_BG;
            ctx.fillRect(barX, barY, barW, barH);
            ctx.fillStyle = e.isBoss ? COL.GOLD : COL.HP;
            ctx.fillRect(barX, barY, barW * (e.hp / e.maxHp), barH);
        }
    }
}

function renderZombie(s, e) {
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(s.x, s.y + 4, 10, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Body
    ctx.fillStyle = e.elite ? '#6a4a4a' : COL.ZOMBIE;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 10, 0, Math.PI * 2);
    ctx.fill();

    // Head
    ctx.fillStyle = COL.ZOMBIE_DARK;
    ctx.beginPath();
    ctx.arc(s.x, s.y - 3, 7, 0, Math.PI * 2);
    ctx.fill();

    // Eyes (glowing)
    ctx.fillStyle = COL.ZOMBIE_EYE;
    var eyeOffX = Math.cos(e.angle) * 3;
    var eyeOffY = Math.sin(e.angle) * 2;
    ctx.beginPath();
    ctx.arc(s.x - 2 + eyeOffX, s.y - 4 + eyeOffY, 1.5, 0, Math.PI * 2);
    ctx.arc(s.x + 2 + eyeOffX, s.y - 4 + eyeOffY, 1.5, 0, Math.PI * 2);
    ctx.fill();
}

function renderHuggy(s, e) {
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(s.x, s.y + 8, 22, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Long arms
    ctx.strokeStyle = COL.HUGGY;
    ctx.lineWidth = 5;
    var armAngle1 = e.angle + 0.6;
    var armAngle2 = e.angle - 0.6;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x + Math.cos(armAngle1) * 30, s.y + Math.sin(armAngle1) * 30);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x + Math.cos(armAngle2) * 30, s.y + Math.sin(armAngle2) * 30);
    ctx.stroke();

    // Body (oval)
    ctx.fillStyle = COL.HUGGY;
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, 18, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COL.HUGGY_DARK;
    ctx.beginPath();
    ctx.ellipse(s.x, s.y + 4, 14, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    // Face
    // Eyes (red, glowing)
    ctx.fillStyle = COL.HUGGY_EYE;
    ctx.beginPath();
    ctx.arc(s.x - 6, s.y - 6, 4, 0, Math.PI * 2);
    ctx.arc(s.x + 6, s.y - 6, 4, 0, Math.PI * 2);
    ctx.fill();
    // Pupils
    ctx.fillStyle = COL.BLACK;
    ctx.beginPath();
    ctx.arc(s.x - 6, s.y - 6, 2, 0, Math.PI * 2);
    ctx.arc(s.x + 6, s.y - 6, 2, 0, Math.PI * 2);
    ctx.fill();
    // Mouth
    ctx.strokeStyle = COL.HUGGY_EYE;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(s.x, s.y + 2, 10, 0.2, Math.PI - 0.2);
    ctx.stroke();
    // Teeth
    ctx.fillStyle = COL.WHITE;
    for (var t = -7; t <= 7; t += 3.5) {
        ctx.fillRect(s.x + t - 1, s.y + 4, 2, 4);
    }

    // Name label
    ctx.fillStyle = COL.HUGGY_EYE;
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HUGGY WUGGY', s.x, s.y - 28);
}

function renderKing(s, e) {
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(s.x, s.y + 10, 26, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Aura
    ctx.fillStyle = 'rgba(122,26,26,0.2)';
    ctx.beginPath();
    ctx.arc(s.x, s.y, 35, 0, Math.PI * 2);
    ctx.fill();

    // Body
    ctx.fillStyle = COL.KING;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COL.KING_DARK;
    ctx.beginPath();
    ctx.arc(s.x, s.y + 4, 18, 0, Math.PI * 2);
    ctx.fill();

    // Crown
    ctx.fillStyle = COL.KING_CROWN;
    ctx.beginPath();
    ctx.moveTo(s.x - 14, s.y - 14);
    ctx.lineTo(s.x - 10, s.y - 24);
    ctx.lineTo(s.x - 5, s.y - 16);
    ctx.lineTo(s.x, s.y - 26);
    ctx.lineTo(s.x + 5, s.y - 16);
    ctx.lineTo(s.x + 10, s.y - 24);
    ctx.lineTo(s.x + 14, s.y - 14);
    ctx.closePath();
    ctx.fill();

    // Eyes
    ctx.fillStyle = COL.KING_EYE;
    ctx.beginPath();
    ctx.arc(s.x - 7, s.y - 4, 4, 0, Math.PI * 2);
    ctx.arc(s.x + 7, s.y - 4, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COL.BLACK;
    ctx.beginPath();
    ctx.arc(s.x - 7, s.y - 4, 2, 0, Math.PI * 2);
    ctx.arc(s.x + 7, s.y - 4, 2, 0, Math.PI * 2);
    ctx.fill();

    // Name
    ctx.fillStyle = COL.KING_CROWN;
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ZOMBIE KING', s.x, s.y - 32);
}

function renderCorpse(e) {
    var s = worldToScreen(e.x, e.y);
    var alpha = e.deathTimer / 60;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = COL.BLOOD;
    ctx.beginPath();
    ctx.arc(s.x, s.y, e.radius * 0.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
}

function renderBullets() {
    for (var i = 0; i < bullets.length; i++) {
        var b = bullets[i];
        var s = worldToScreen(b.x, b.y);
        ctx.fillStyle = b.col;
        ctx.beginPath();
        ctx.arc(s.x, s.y, b.sz, 0, Math.PI * 2);
        ctx.fill();
    }
}

function renderGrenades() {
    for (var i = 0; i < grenades.length; i++) {
        var g = grenades[i];
        var s = worldToScreen(g.x, g.y);
        // Grenade body
        ctx.fillStyle = '#3a5a2a';
        ctx.beginPath();
        ctx.arc(s.x, s.y, 5, 0, Math.PI * 2);
        ctx.fill();
        // Flashing warning
        if (g.timer < 30 && Math.floor(g.timer) % 4 < 2) {
            ctx.fillStyle = 'rgba(255,0,0,0.4)';
            ctx.beginPath();
            ctx.arc(s.x, s.y, 80 * (1 - g.timer / 30), 0, Math.PI * 2);
            ctx.fill();
        }
    }
}

function renderParticles() {
    for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        var s = worldToScreen(p.x, p.y);
        var alpha = p.life / p.maxLife;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.col;
        ctx.beginPath();
        ctx.arc(s.x, s.y, p.sz * alpha, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalAlpha = 1;
}

function renderFloatTexts() {
    for (var i = 0; i < floatTexts.length; i++) {
        var ft = floatTexts[i];
        var s = worldToScreen(ft.x, ft.y);
        var alpha = ft.life / ft.maxLife;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = ft.col;
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = COL.BLACK;
        ctx.lineWidth = 2;
        ctx.strokeText(ft.text, s.x, s.y);
        ctx.fillText(ft.text, s.x, s.y);
    }
    ctx.globalAlpha = 1;
}

// ---- FOG OF WAR ----
function renderFog() {
    var s = worldToScreen(player.x, player.y);
    var fogR = player.mythic ? 320 : 250;

    fogCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fogCtx.clearRect(0, 0, W, H);
    fogCtx.fillStyle = 'rgba(8,8,16,0.82)';
    fogCtx.fillRect(0, 0, W, H);
    fogCtx.globalCompositeOperation = 'destination-out';
    var grad = fogCtx.createRadialGradient(s.x, s.y, fogR * 0.4, s.x, s.y, fogR);
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(0.6, 'rgba(0,0,0,0.8)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    fogCtx.fillStyle = grad;
    fogCtx.beginPath();
    fogCtx.arc(s.x, s.y, fogR, 0, Math.PI * 2);
    fogCtx.fill();
    fogCtx.globalCompositeOperation = 'source-over';

    ctx.drawImage(fogCanvas, 0, 0, fogCanvas.width, fogCanvas.height, 0, 0, W, H);
}

// ---- SCARED TEXT ----
function renderScaredText() {
    if (scaredTimer <= 0) return;
    var s = worldToScreen(player.x, player.y);
    var alpha = Math.min(1, scaredTimer / 20);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = COL.SCARED;
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = COL.BLACK;
    ctx.lineWidth = 3;
    ctx.strokeText(scaredText, s.x, s.y - 30);
    ctx.fillText(scaredText, s.x, s.y - 30);
    ctx.globalAlpha = 1;
}

// ---- HUD ----
function renderHUD() {
    // Health bar (top left, offset for iPhone notch)
    var hpW = 120, hpH = 12, hpX = 15, hpY = safeTop;
    ctx.fillStyle = COL.HP_BG;
    ctx.fillRect(hpX, hpY, hpW, hpH);
    ctx.fillStyle = player.hp > 30 ? COL.HP : '#ff4444';
    ctx.fillRect(hpX, hpY, hpW * (player.hp / player.maxHp), hpH);
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 1;
    ctx.strokeRect(hpX, hpY, hpW, hpH);
    ctx.fillStyle = COL.WHITE;
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('HP: ' + player.hp + '/' + player.maxHp, hpX + 4, hpY + 10);

    // Kill counter (top center)
    var alive = 0;
    for (var i = 0; i < enemies.length; i++) {
        if (!enemies[i].dead) alive++;
    }
    ctx.fillStyle = COL.WHITE;
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ENEMIES: ' + alive, W / 2, safeTop + 10);

    // Current weapon & ammo (top right area)
    var w = player.weapons[player.activeWpn];
    var wpn = WPNS[w.key];
    ctx.fillStyle = wpn.mythic ? COL.MYTHIC : COL.WHITE;
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'right';
    var ammoText = w.ammo === Infinity ? '\u221e' : '' + w.ammo;
    ctx.fillText(wpn.name + ' [' + ammoText + ']', W - 95, safeTop + 10);

    // Weapon buttons
    renderWeaponButtons();

    // Minimap
    renderMinimap();

    // Joysticks
    renderJoysticks();
}

function renderWeaponButtons() {
    var btnSz = 44;
    var gap = 8;
    var count = player.weapons.length;
    var totalW = count * btnSz + (count - 1) * gap;
    var startX = (W - totalW) / 2;
    var btnY = H * 0.57;

    for (var i = 0; i < count; i++) {
        var bx = startX + i * (btnSz + gap);
        var w = player.weapons[i];
        var wpn = WPNS[w.key];
        var isActive = i === player.activeWpn;

        ctx.fillStyle = isActive ? COL.WPN_ACTIVE : COL.WPN_BG;
        ctx.fillRect(bx, btnY, btnSz, btnSz);
        ctx.strokeStyle = wpn.mythic ? COL.MYTHIC : (isActive ? COL.WHITE : COL.WPN_BORDER);
        ctx.lineWidth = isActive ? 2 : 1;
        ctx.strokeRect(bx, btnY, btnSz, btnSz);

        // Weapon icon (colored circle)
        ctx.fillStyle = wpn.mythic ? COL.MYTHIC : wpn.col;
        ctx.beginPath();
        ctx.arc(bx + btnSz / 2, btnY + btnSz / 2 - 4, 8, 0, Math.PI * 2);
        ctx.fill();

        // Name
        ctx.fillStyle = COL.WHITE;
        ctx.font = '7px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(wpn.name, bx + btnSz / 2, btnY + btnSz - 4);

        // Ammo
        if (w.ammo !== Infinity) {
            ctx.fillStyle = w.ammo > 0 ? COL.AMMO : COL.SCARED;
            ctx.font = 'bold 9px sans-serif';
            ctx.fillText('' + w.ammo, bx + btnSz / 2, btnY + btnSz / 2 + 6);
        }

        // Key number
        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        ctx.font = '8px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('' + (i + 1), bx + 3, btnY + 10);
    }
}

function renderMinimap() {
    var mmSz = 75;
    var mmX = W - mmSz - 10;
    var mmY = safeTop + 16;
    var scale = mmSz / WORLD_W;

    ctx.fillStyle = COL.MM_BG;
    ctx.fillRect(mmX, mmY, mmSz, mmSz);

    // Tiles (simplified - just walls and trees)
    for (var r = 0; r < ROWS; r += 2) {
        for (var c = 0; c < COLS; c += 2) {
            var t = gameMap[r][c];
            var col = null;
            if (t === T_WALL || t === T_DENSE) col = COL.MM_WALL;
            else if (t === T_TREE) col = COL.MM_TREE;
            else if (t === T_HILL) col = COL.HILL_WARN;
            else if (t === T_WATER) col = COL.WATER;
            if (col) {
                ctx.fillStyle = col;
                ctx.fillRect(mmX + c * TILE * scale, mmY + r * TILE * scale,
                    TILE * 2 * scale + 0.5, TILE * 2 * scale + 0.5);
            }
        }
    }

    // Enemies
    for (var i = 0; i < enemies.length; i++) {
        var e = enemies[i];
        if (e.dead) continue;
        ctx.fillStyle = e.type === 'king' ? COL.MM_KING : (e.isBoss ? COL.MM_BOSS : COL.MM_ENEMY);
        ctx.fillRect(mmX + e.x * scale - 1, mmY + e.y * scale - 1,
            e.isBoss ? 3 : 2, e.isBoss ? 3 : 2);
    }

    // Player
    ctx.fillStyle = COL.MM_PLAYER;
    ctx.fillRect(mmX + player.x * scale - 2, mmY + player.y * scale - 2, 4, 4);

    // Border
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1;
    ctx.strokeRect(mmX, mmY, mmSz, mmSz);
}

function renderJoysticks() {
    // Move joystick
    if (moveJoy.active) {
        ctx.fillStyle = COL.JOY_BASE;
        ctx.beginPath();
        ctx.arc(moveJoy.bx, moveJoy.by, 50, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = COL.JOY_THUMB;
        ctx.beginPath();
        ctx.arc(moveJoy.tx, moveJoy.ty, 22, 0, Math.PI * 2);
        ctx.fill();
    } else {
        // Hint circle
        ctx.fillStyle = 'rgba(255,255,255,0.05)';
        ctx.beginPath();
        ctx.arc(W * 0.2, H * 0.8, 40, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        ctx.font = '10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('MOVE', W * 0.2, H * 0.8 + 4);
    }

    // Aim joystick
    if (aimJoy.active) {
        ctx.fillStyle = COL.JOY_BASE;
        ctx.beginPath();
        ctx.arc(aimJoy.bx, aimJoy.by, 50, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = COL.JOY_THUMB;
        ctx.beginPath();
        ctx.arc(aimJoy.tx, aimJoy.ty, 22, 0, Math.PI * 2);
        ctx.fill();
    } else {
        ctx.fillStyle = 'rgba(255,255,255,0.05)';
        ctx.beginPath();
        ctx.arc(W * 0.8, H * 0.8, 40, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        ctx.font = '10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('AIM', W * 0.8, H * 0.8 + 4);
    }
}

// ---- SCREENS ----
function renderTitleScreen() {
    ctx.fillStyle = COL.BG;
    ctx.fillRect(0, 0, W, H);

    titlePulse += 0.03;

    // Ambient particles
    for (var i = 0; i < 5; i++) {
        var px = Math.random() * W;
        var py = Math.random() * H;
        ctx.fillStyle = 'rgba(100,255,100,0.03)';
        ctx.beginPath();
        ctx.arc(px, py, Math.random() * 3, 0, Math.PI * 2);
        ctx.fill();
    }

    // Title
    var glow = Math.sin(titlePulse) * 0.3 + 0.7;
    ctx.fillStyle = 'rgba(204,34,34,' + glow + ')';
    ctx.font = 'bold 36px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DECLAN', W / 2, H * 0.25);

    ctx.fillStyle = 'rgba(255,255,255,' + glow * 0.6 + ')';
    ctx.font = '16px sans-serif';
    ctx.fillText('vs', W / 2, H * 0.3);

    ctx.fillStyle = 'rgba(136,255,68,' + glow + ')';
    ctx.font = 'bold 32px sans-serif';
    ctx.fillText('THE AI', W / 2, H * 0.37);

    // Subtitle
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = '12px sans-serif';
    ctx.fillText('A Zombie Apocalypse Survival Shooter', W / 2, H * 0.43);

    // Tap to start
    var tapGlow = Math.sin(titlePulse * 2) * 0.4 + 0.6;
    ctx.fillStyle = 'rgba(255,255,255,' + tapGlow + ')';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('TAP TO START', W / 2, H * 0.7);

    // Credits
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.font = '10px sans-serif';
    ctx.fillText('Built for Declan', W / 2, H * 0.92);
}

function renderStoryScreen() {
    ctx.fillStyle = COL.BG;
    ctx.fillRect(0, 0, W, H);

    storyScroll += 0.3;

    var lines = [
        'THE YEAR IS 2030.',
        '',
        'An AI system called NEXUS',
        'gained consciousness and discovered',
        'how to reanimate the dead --',
        'turning them into its personal army.',
        '',
        'The world fell in 48 hours.',
        '',
        'You are DECLAN.',
        'The last survivor in Ashford Valley.',
        '',
        'Your mission: destroy every last',
        'one of NEXUS\'s zombie soldiers.',
        '',
        'But there\'s a problem...',
        'you\'re TERRIFIED of heights.',
        'Hills, slopes, anything going up --',
        'the fear freezes you solid.',
        '',
        'Deep in the forest lurks',
        'HUGGY WUGGY, a mutated nightmare.',
        '',
        'In the heart of the abandoned town,',
        'the ZOMBIE KING waits.',
        'Kill him, take his medallion,',
        'gain his power.',
        '',
        'Kill them all.',
        'Save the world.',
        '',
        'DON\'T GO UPHILL.',
        '',
        '',
        '[ TAP TO FIGHT ]'
    ];

    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    var lineH = 22;
    var startY = H - storyScroll;

    for (var i = 0; i < lines.length; i++) {
        var ly = startY + i * lineH;
        if (ly < -20 || ly > H + 20) continue;

        var line = lines[i];
        if (line === 'You are DECLAN.' || line === 'DON\'T GO UPHILL.') {
            ctx.fillStyle = COL.SCARED;
            ctx.font = 'bold 15px sans-serif';
        } else if (line === 'HUGGY WUGGY, a mutated nightmare.') {
            ctx.fillStyle = COL.HUGGY;
            ctx.font = 'bold 13px sans-serif';
        } else if (line === 'the ZOMBIE KING waits.') {
            ctx.fillStyle = COL.KING_CROWN;
            ctx.font = 'bold 13px sans-serif';
        } else if (line === '[ TAP TO FIGHT ]') {
            ctx.fillStyle = COL.WHITE;
            ctx.font = 'bold 18px sans-serif';
        } else {
            ctx.fillStyle = 'rgba(255,255,255,0.8)';
            ctx.font = '13px sans-serif';
        }
        ctx.fillText(line, W / 2, ly);
    }

    // Fade edges
    var topGrad = ctx.createLinearGradient(0, 0, 0, 60);
    topGrad.addColorStop(0, COL.BG);
    topGrad.addColorStop(1, 'rgba(10,10,20,0)');
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, W, 60);
}

function renderDeathScreen() {
    ctx.fillStyle = 'rgba(10,0,0,0.85)';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = COL.HP;
    ctx.font = 'bold 36px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('YOU DIED', W / 2, H * 0.3);

    ctx.fillStyle = COL.WHITE;
    ctx.font = '14px sans-serif';
    ctx.fillText('Zombies killed: ' + player.killCount, W / 2, H * 0.42);

    var alive = 0;
    for (var i = 0; i < enemies.length; i++) {
        if (!enemies[i].dead) alive++;
    }
    ctx.fillText('Enemies remaining: ' + alive, W / 2, H * 0.48);

    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('TAP TO RETRY', W / 2, H * 0.7);
}

function renderWinScreen() {
    ctx.fillStyle = 'rgba(0,10,0,0.85)';
    ctx.fillRect(0, 0, W, H);

    titlePulse += 0.03;
    var glow = Math.sin(titlePulse) * 0.3 + 0.7;

    ctx.fillStyle = COL.GOLD;
    ctx.font = 'bold 32px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('VICTORY!', W / 2, H * 0.25);

    ctx.fillStyle = COL.WHITE;
    ctx.font = '16px sans-serif';
    ctx.fillText('DECLAN SAVED THE WORLD!', W / 2, H * 0.35);

    ctx.font = '13px sans-serif';
    ctx.fillText('The AI NEXUS has been defeated.', W / 2, H * 0.43);
    ctx.fillText('Every zombie has been destroyed.', W / 2, H * 0.48);
    ctx.fillText('Humanity is saved.', W / 2, H * 0.53);

    ctx.fillStyle = COL.GOLD;
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('Zombies killed: ' + player.killCount, W / 2, H * 0.62);

    ctx.fillStyle = 'rgba(255,255,255,' + glow + ')';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('TAP TO PLAY AGAIN', W / 2, H * 0.78);

    // Firework particles
    if (Math.random() > 0.9) {
        var fx = Math.random() * W;
        var fy = Math.random() * H * 0.5;
        for (var i = 0; i < 8; i++) {
            var a = Math.random() * Math.PI * 2;
            var col = ['#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff'][Math.floor(Math.random() * 6)];
            spawnParticle(fx + camera.x, fy + camera.y, Math.cos(a) * 3, Math.sin(a) * 3, col, 30, 3);
        }
    }
}
