// ORBITGUARD's state: waves, scoring, combo, bullets, particles, and the
// state machine (title -> playing -> wave clear -> ... -> game over).
// Written for this entry; imports only the game's own modules.

import { TYPES, pickType, spawnEnemy, updateEnemies, removeEnemies } from './enemies.js';
import { makeRng } from './rng.js';
import { sfx } from './audio.js';

export const W = 1120;
export const H = 700;
export const CX = W / 2;
export const CY = H / 2 + 10;
export const CORE_R = 34;
export const ORBIT_R = 96;
export const BULLET_SPEED = 540;
export const FIRE_INTERVAL = 1 / 7;
export const MAX_INTEGRITY = 3;
export const COMBO_WINDOW = 2.5;
export const COMBO_MAX = 5;
/** A kill within this many px of the core centre pays a close-call bonus. */
export const CLOSE_DIST = 150;

export const STATE = { TITLE: 'title', PLAYING: 'playing', CLEAR: 'clear', OVER: 'over' };

/** A fresh game. `seed` drives the decorative background and wave layouts. */
export function createGame(seed = 20261201) {
  const rng = makeRng(seed);
  // Decorative stars for the background, fixed per game.
  const stars = [];
  for (let i = 0; i < 130; i++) {
    stars.push({ x: rng.range(0, W), y: rng.range(0, H), r: rng.range(0.6, 1.9), tw: rng.range(0, Math.PI * 2), sp: rng.range(0.4, 1.6) });
  }
  return {
    state: STATE.TITLE,
    paused: false,
    time: 0,
    score: 0,
    wave: 0,
    integrity: MAX_INTEGRITY,
    combo: 0,
    comboTimer: 0,
    bestCombo: 0,
    kills: 0,
    aimAngle: -Math.PI / 2,
    fireCooldown: 0,
    enemies: [],
    bullets: [],
    particles: [],
    floats: [],
    spawnQueue: 0,
    spawnTimer: 0,
    spawnInterval: 1,
    banner: 0,
    bannerText: '',
    bannerSub: '',
    shake: 0,
    flash: 0,
    seed,
    rng,
    stars,
    // A few decorative drifters for the title screen.
    ambient: [],
  };
}

/** Start (or restart) a run from the title screen. */
export function startRun(g) {
  g.state = STATE.PLAYING;
  g.score = 0;
  g.wave = 0;
  g.integrity = MAX_INTEGRITY;
  g.combo = 0;
  g.comboTimer = 0;
  g.bestCombo = 0;
  g.kills = 0;
  g.enemies = [];
  g.bullets = [];
  g.particles = [];
  g.floats = [];
  g.shake = 0;
  g.flash = 0;
  g.banner = 0;
  beginWave(g, 1);
}

/** Set up wave `n`: how many enemies, how fast they arrive. */
export function beginWave(g, n) {
  g.wave = n;
  g.spawnQueue = 5 + 3 * n;
  g.spawnInterval = Math.max(0.35, 1.1 - 0.07 * n);
  g.spawnTimer = 0.6;
  g.banner = 1.6;
  g.bannerText = `WAVE ${n}`;
  g.bannerSub = n === 1 ? 'defend the core' : n === 2 ? 'darters incoming' : n === 3 ? 'bulwarks incoming' : 'they keep coming';
}

/** Fire one bullet from the turret along the aim angle. */
function fire(g) {
  const a = g.aimAngle;
  const tx = CX + Math.cos(a) * ORBIT_R;
  const ty = CY + Math.sin(a) * ORBIT_R;
  g.bullets.push({
    x: tx + Math.cos(a) * 18,
    y: ty + Math.sin(a) * 18,
    vx: Math.cos(a) * BULLET_SPEED,
    vy: Math.sin(a) * BULLET_SPEED,
    life: 1.4,
  });
  g.fireCooldown = FIRE_INTERVAL;
  burst(g, tx + Math.cos(a) * 20, ty + Math.sin(a) * 20, 3, '#7df3ff', 90);
  sfx.shoot();
}

/** A spray of particles (explosions, muzzle flashes). */
export function burst(g, x, y, n, color, speed) {
  for (let i = 0; i < n; i++) {
    const a = g.rng.angle();
    const s = g.rng.range(speed * 0.3, speed);
    g.particles.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: g.rng.range(0.25, 0.6),
      maxLife: 0.6,
      r: g.rng.range(1.5, 3.5),
      color,
    });
  }
}

/** A floating score label that rises and fades. */
export function floatText(g, x, y, text, color) {
  g.floats.push({ x, y, text, color, life: 1.0 });
}

/** Score for a kill: base x combo multiplier, plus a close-call bonus. */
function killScore(g, e) {
  const mult = Math.max(1, g.combo);
  const d = Math.hypot(e.x - CX, e.y - CY);
  const close = d < CLOSE_DIST;
  const pts = Math.round(e.score * mult * (close ? 1.5 : 1));
  return { pts, close };
}

/** Destroy enemy `e`: particles, score, combo, sound. */
function killEnemy(g, e) {
  const { pts, close } = killScore(g, e);
  g.score += pts;
  g.kills++;
  g.combo = Math.min(COMBO_MAX, g.combo + 1);
  g.comboTimer = COMBO_WINDOW;
  if (g.combo > g.bestCombo) g.bestCombo = g.combo;
  burst(g, e.x, e.y, e.kind === 'bulwark' ? 26 : 14, e.color, 200);
  floatText(g, e.x, e.y - 10, `+${pts}${close ? ' CLOSE!' : ''}`, close ? '#ffd166' : '#eaf6ff');
  sfx.kill();
}

/** An enemy reached the core: lose one integrity, shake, flash, combo lost. */
function coreHit(g, e) {
  g.integrity--;
  g.combo = 0;
  g.comboTimer = 0;
  g.shake = 14;
  g.flash = 0.55;
  burst(g, e.x, e.y, 22, '#ff5d5d', 240);
  sfx.coreHit();
  if (g.integrity <= 0) {
    g.integrity = 0;
    g.state = STATE.OVER;
    burst(g, CX, CY, 60, '#37e6ff', 320);
    sfx.gameOver();
  }
}

/** Advance the simulation by `dt` seconds. Input is read through `ctl`. */
export function update(g, dt, ctl) {
  g.time += dt;
  g.shake = Math.max(0, g.shake - dt * 26);
  g.flash = Math.max(0, g.flash - dt * 1.6);
  if (g.banner > 0) g.banner -= dt;

  // Particles and floating texts always animate.
  for (let i = g.particles.length - 1; i >= 0; i--) {
    const p = g.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.98;
    p.vy *= 0.98;
    if (p.life <= 0) g.particles.splice(i, 1);
  }
  for (let i = g.floats.length - 1; i >= 0; i--) {
    const f = g.floats[i];
    f.life -= dt * 0.9;
    f.y -= 34 * dt;
    if (f.life <= 0) g.floats.splice(i, 1);
  }

  if (g.state === STATE.TITLE) {
    // Ambient drifters wander the title screen.
    if (g.ambient.length < 5 && g.rng.next() < dt * 0.8) {
      g.ambient.push(spawnEnemy(1, g.rng, W, H, CX, CY));
    }
    updateEnemies(g.ambient, dt, CX, CY, CORE_R + 200, g.time);
    g.ambient = g.ambient.filter((e) => Math.hypot(e.x - CX, e.y - CY) < Math.hypot(W, H));
    return;
  }
  if (g.paused || g.state === STATE.OVER) return;

  // Aim: the mouse sets the turret angle; arrow keys rotate it.
  if (ctl.mouseX !== null && ctl.mouseY !== null) {
    const dx = ctl.mouseX - CX;
    const dy = ctl.mouseY - CY;
    if (Math.hypot(dx, dy) > 12) g.aimAngle = Math.atan2(dy, dx);
  }
  if (ctl.left) g.aimAngle -= 2.8 * dt;
  if (ctl.right) g.aimAngle += 2.8 * dt;

  // Firing (mouse held or Space), on a fixed cadence.
  g.fireCooldown -= dt;
  if (ctl.fire && g.fireCooldown <= 0 && g.state === STATE.PLAYING) fire(g);

  // Combo decay.
  if (g.comboTimer > 0) {
    g.comboTimer -= dt;
    if (g.comboTimer <= 0) g.combo = 0;
  }

  if (g.state === STATE.CLEAR) {
    if (g.banner <= 0) beginWave(g, g.wave + 1);
    return;
  }

  // Spawning.
  if (g.spawnQueue > 0) {
    g.spawnTimer -= dt;
    if (g.spawnTimer <= 0) {
      g.enemies.push(spawnEnemy(g.wave, g.rng, W, H, CX, CY));
      g.spawnQueue--;
      g.spawnTimer = g.spawnInterval * g.rng.range(0.7, 1.3);
    }
  }

  // Enemies move; any that reach the core cost one integrity.
  const reached = updateEnemies(g.enemies, dt, CX, CY, CORE_R, g.time);
  if (reached.length > 0) {
    const dead = new Set(reached);
    for (const e of reached) coreHit(g, e);
    removeEnemies(g.enemies, dead);
    if (g.state === STATE.OVER) return;
  }

  // Bullets move and hit enemies.
  const deadBullets = new Set();
  const deadEnemies = new Set();
  for (const b of g.bullets) {
    b.life -= dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.life <= 0 || b.x < -20 || b.x > W + 20 || b.y < -20 || b.y > H + 20) {
      deadBullets.add(b);
      continue;
    }
    for (const e of g.enemies) {
      if (deadEnemies.has(e)) continue;
      const dx = e.x - b.x;
      const dy = e.y - b.y;
      if (dx * dx + dy * dy < (e.r + 5) * (e.r + 5)) {
        deadBullets.add(b);
        e.hp -= 1;
        e.flash = 0.12;
        burst(g, b.x, b.y, 3, '#bdf6ff', 120);
        if (e.hp <= 0) {
          deadEnemies.add(e);
          killEnemy(g, e);
        }
        break;
      }
    }
  }
  removeEnemies(g.enemies, deadEnemies);
  g.bullets = g.bullets.filter((b) => !deadBullets.has(b));

  // Wave cleared: bonus, a banner, and every third wave restores one integrity.
  if (g.spawnQueue === 0 && g.enemies.length === 0 && g.state === STATE.PLAYING) {
    const bonus = 500 + 100 * g.wave;
    g.score += bonus;
    if (g.wave % 3 === 0 && g.integrity < MAX_INTEGRITY) g.integrity++;
    g.state = STATE.CLEAR;
    g.banner = 2.2;
    g.bannerText = `WAVE ${g.wave} CLEARED`;
    g.bannerSub = `+${bonus} bonus${g.wave % 3 === 0 ? '  •  +1 core integrity' : ''}`;
    sfx.waveClear();
  }
}

/** How many foes are left this wave (alive + still to spawn). */
export function foesLeft(g) {
  return g.enemies.length + g.spawnQueue;
}

/** The turret's position on its orbit ring. */
export function turretPos(g) {
  return { x: CX + Math.cos(g.aimAngle) * ORBIT_R, y: CY + Math.sin(g.aimAngle) * ORBIT_R };
}
