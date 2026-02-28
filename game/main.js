// ============================================
// MAIN - Game Loop, State Management, Init
// ============================================

var gameState = S_TITLE;
var lastTime = 0;
var gameTime = 0;

function handleScreenTap(x, y) {
    switch (gameState) {
        case S_TITLE:
            // Init audio on first tap (iOS requirement)
            if (!audioReady) initAudio();
            gameState = S_STORY;
            storyScroll = 0;
            break;
        case S_STORY:
            gameState = S_PLAYING;
            startGame();
            break;
        case S_DEAD:
            gameState = S_PLAYING;
            startGame();
            break;
        case S_WON:
            gameState = S_PLAYING;
            startGame();
            break;
    }
}

function startGame() {
    generateMap();
    createPlayer();
    createEnemies();
    spawnItems();
    bullets = [];
    particles = [];
    floatTexts = [];
    grenades = [];
    medalDropped = false;
    scaredTimer = 0;
    camera.x = player.x - W / 2;
    camera.y = player.y - H / 2;
    camera.shakeMag = 0;
    gameTime = 0;
}

function update(dt) {
    if (gameState !== S_PLAYING) return;

    gameTime += dt;
    var now = gameTime * 16.67; // Convert to approx ms

    updatePlayer(dt, now);

    if (player.dead) {
        // Delay before showing death screen
        player.invulnTimer -= dt;
        if (player.invulnTimer < -30) {
            gameState = S_DEAD;
        }
        return;
    }

    updateEnemies(dt, now);
    updateBullets(dt);
    updateGrenades(dt);
    updateItems(dt);
    updateParticles(dt);
    updateFloatTexts(dt);
    updateCamera(player.x, player.y, dt);
}

function render() {
    // Clear
    ctx.fillStyle = COL.BG;
    ctx.fillRect(0, 0, W, H);

    switch (gameState) {
        case S_TITLE:
            renderTitleScreen();
            break;

        case S_STORY:
            renderStoryScreen();
            break;

        case S_PLAYING:
            // Game world
            renderMap();
            renderItems();
            renderGrenades();
            renderEnemies();
            renderPlayer();
            renderBullets();
            renderParticles();
            renderFloatTexts();
            renderFog();
            renderScaredText();
            renderHUD();
            break;

        case S_DEAD:
            // Show last game frame dimmed
            renderMap();
            renderItems();
            renderEnemies();
            renderBullets();
            renderParticles();
            renderFog();
            renderDeathScreen();
            break;

        case S_WON:
            renderMap();
            renderItems();
            renderEnemies();
            renderPlayer();
            renderParticles();
            renderFog();
            renderWinScreen();
            renderParticles();
            break;
    }
}

function gameLoop(timestamp) {
    var dt = Math.min((timestamp - lastTime) / 16.67, 3);
    lastTime = timestamp;

    update(dt);
    render();

    requestAnimationFrame(gameLoop);
}

// ---- INIT ----
function init() {
    setupCanvas();
    setupInput();
    requestAnimationFrame(function(ts) {
        lastTime = ts;
        gameLoop(ts);
    });
}

// Start when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
