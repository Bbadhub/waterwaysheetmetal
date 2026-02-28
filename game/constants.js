// ============================================
// DECLAN vs THE AI - Constants & Configuration
// ============================================

var TILE = 40;
var COLS = 50;
var ROWS = 50;
var WORLD_W = COLS * TILE;
var WORLD_H = ROWS * TILE;

// Tile types
var T_GRASS = 0;
var T_ROAD = 1;
var T_WALL = 2;
var T_FLOOR = 3;
var T_TREE = 4;
var T_HILL = 5;
var T_WATER = 6;
var T_DENSE = 7;

// Game states
var S_TITLE = 0;
var S_STORY = 1;
var S_PLAYING = 2;
var S_DEAD = 3;
var S_WON = 4;

// Colors (Dark/Gritty)
var COL = {
    BG: '#0a0a14',
    GRASS1: '#1e3320', GRASS2: '#243a26',
    DIRT: '#3a2e1e',
    ROAD: '#2a2a2e', ROAD_MARK: '#3e3e38',
    WALL: '#4e4e52', WALL_DARK: '#38383c',
    FLOOR: '#3a3636',
    TREE_TRUNK: '#2e1e0e', TREE_TOP: '#1a3818', TREE_DARK: '#0e2e0e',
    HILL: '#5a4a2e', HILL_EDGE: '#7a6a3e', HILL_TOP: '#6a5a3a',
    WATER: '#1a2a4a', WATER2: '#1e3050',
    PLAYER: '#5a8a5a', PLAYER_SKIN: '#d4a574', PLAYER_HAIR: '#4a3020',
    PLAYER_MYTHIC: '#aa44ff', MYTHIC_GLOW: 'rgba(170,68,255,0.4)',
    ZOMBIE: '#5a6a4a', ZOMBIE_DARK: '#4a5a3a', ZOMBIE_EYE: '#88ff44',
    HUGGY: '#3a2a6a', HUGGY_DARK: '#2a1a5a', HUGGY_EYE: '#ff0000',
    KING: '#7a1a1a', KING_DARK: '#5a0a0a', KING_CROWN: '#ffd700', KING_EYE: '#ff4444',
    HP: '#cc2222', HP_BG: '#4a1111',
    AMMO: '#ccaa22', GOLD: '#ffd700', MYTHIC: '#cc44ff',
    WHITE: '#fff', BLACK: '#000',
    MUZZLE: '#ffaa44', BLOOD: '#880000', BLOOD_B: '#cc0000',
    EXPLOSION: '#ff6600', EXPLOSION_IN: '#ffcc00',
    JOY_BASE: 'rgba(255,255,255,0.15)', JOY_THUMB: 'rgba(255,255,255,0.35)',
    WPN_BG: 'rgba(0,0,0,0.6)', WPN_ACTIVE: 'rgba(255,255,255,0.3)',
    WPN_BORDER: 'rgba(255,255,255,0.4)',
    SCARED: '#ff4444', HILL_WARN: '#ffaa00',
    MM_BG: 'rgba(0,0,0,0.6)', MM_WALL: '#666', MM_TREE: '#1a4a1a',
    MM_PLAYER: '#44ff44', MM_ENEMY: '#ff4444', MM_BOSS: '#ff44ff', MM_KING: '#ffd700',
    MEDAL: '#ffd700', MEDAL_IN: '#ffaa00'
};

// Weapon definitions
var WPNS = {
    pistol: { name:'Pistol', dmg:15, rate:250, range:280, spread:0.05, pellets:1, spd:9, ammo:1/0, max:1/0, col:'#aaa', bsz:3 },
    shotgun: { name:'Shotgun', dmg:9, rate:700, range:160, spread:0.35, pellets:6, spd:8, ammo:20, max:20, col:'#8B4513', bsz:2 },
    ar: { name:'AR', dmg:11, rate:120, range:320, spread:0.08, pellets:1, spd:10, ammo:60, max:60, col:'#2e2e2e', bsz:3 },
    grenade: { name:'Grenades', dmg:80, rate:1000, range:200, spread:0, pellets:1, spd:5, ammo:3, max:5, col:'#3a5a2a', bsz:6, isGrenade:true },
    mythic_ar: { name:'Mythic AR', dmg:24, rate:100, range:360, spread:0.06, pellets:1, spd:12, ammo:120, max:120, col:'#cc44ff', bsz:4, mythic:true },
    mythic_sg: { name:'M.Shotgun', dmg:14, rate:500, range:200, spread:0.3, pellets:8, spd:9, ammo:30, max:30, col:'#ff44cc', bsz:3, mythic:true }
};
