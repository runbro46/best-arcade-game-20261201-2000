// ORBITGUARD entry point: the game loop, input wiring, and the deterministic
// screenshot scenes (?shot=start|play|end). Written for this entry.

import { W, H, createGame, startRun, update, STATE } from './game.js';
import { render } from './render.js';
import { input, bindInput } from './input.js';
import { ensureAudio } from './audio.js';
import { spawnEnemy } from './enemies.js';
import { CX, CY } from './game.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W;
canvas.height = H;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 1337);

const g = createGame(seed);

if (shot) {
  setupShot(shot);
  render(ctx, g);
} else {
  bindInput(canvas, onPress);
  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(1 / 30, Math.max(0, (now - last) / 1000));
    last = now;
    if (!g.paused) update(g, dt, input);
    render(ctx, g);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

/** Key / click presses: start, restart, pause. */
function onPress(key) {
  ensureAudio();
  if (key === 'p' && (g.state === STATE.PLAYING || g.state === STATE.CLEAR)) {
    g.paused = !g.paused;
    return;
  }
  if (g.state === 'title' && (key === ' ' || key === 'mouse' || key === 'enter')) {
    startRun(g);
    return;
  }
  if (g.state === 'over' && (key === 'r' || key === 'mouse' || key === ' ')) {
    startRun(g);
  }
}

/**
 * A canned, deterministic scene for screenshots. Each renders exactly one
 * frame from a fixed seed, so the screenshots are real renders of the game.
 */
function setupShot(kind) {
  if (kind === 'start') {
    g.state = STATE.TITLE;
    // A few ambient drifters for a lively title background.
    for (let i = 0; i < 4; i++) {
      const e = spawnEnemy(1, g.rng, W, H, CX, CY);
      const d = 260 + i * 55;
      const a = (i / 4) * Math.PI * 2 + 0.4;
      e.x = CX + Math.cos(a) * d;
      e.y = CY + Math.sin(a) * d;
      g.ambient.push(e);
    }
    return;
  }
  if (kind === 'play') {
    // Mid-game, wave 3, with a busy field: seeded enemies, bullets in flight,
    // a combo running and a close-call kill just scored.
    startRun(g);
    g.wave = 3;
    g.score = 2350;
    g.combo = 2;
    g.comboTimer = 2.0;
    g.bestCombo = 3;
    g.integrity = 3;
    g.spawnQueue = 9;
    g.aimAngle = -0.5;
    const spots = [
      [0.5, 210, 'drifter'],
      [-1.1, 300, 'darter'],
      [2.2, 260, 'drifter'],
      [2.9, 340, 'bulwark'],
      [-2.4, 230, 'darter'],
      [1.5, 380, 'drifter'],
      [-0.2, 420, 'drifter'],
      [0.9, 300, 'darter'],
    ];
    for (const [a, d, kindName] of spots) {
      const e = spawnEnemy(3, g.rng, W, H, CX, CY);
      e.kind = kindName;
      e.x = CX + Math.cos(a) * d;
      e.y = CY + Math.sin(a) * d;
      const dx = CX - e.x;
      const dy = CY - e.y;
      const len = Math.hypot(dx, dy) || 1;
      e.vx = (dx / len) * 55;
      e.vy = (dy / len) * 55;
      g.enemies.push(e);
    }
    // Three bullets already in flight toward the pack.
    for (let i = 0; i < 3; i++) {
      const a = -0.5 - i * 0.22;
      g.bullets.push({
        x: CX + Math.cos(a) * (150 + i * 55),
        y: CY + Math.sin(a) * (150 + i * 55),
        vx: Math.cos(a) * 540,
        vy: Math.sin(a) * 540,
        life: 1.0,
      });
    }
    // A fresh explosion and a floating score label.
    const boom = g.enemies[1];
    if (boom) {
      for (let i = 0; i < 12; i++) {
        const a = g.rng.angle();
        g.particles.push({ x: boom.x, y: boom.y, vx: Math.cos(a) * 160, vy: Math.sin(a) * 160, life: 0.45, maxLife: 0.6, r: 2.5, color: '#ffb347' });
      }
      g.floats.push({ x: boom.x, y: boom.y - 12, text: '+300 CLOSE!', color: '#ffd166', life: 0.9 });
    }
    g.banner = 0;
    return;
  }
  if (kind === 'end') {
    // Game over: a finished run's final screen.
    startRun(g);
    g.state = STATE.OVER;
    g.score = 12450;
    g.wave = 7;
    g.kills = 86;
    g.bestCombo = 4;
    g.integrity = 0;
    g.spawnQueue = 0;
    g.banner = 0;
    g.enemies = [];
    for (let i = 0; i < 3; i++) {
      const e = spawnEnemy(1, g.rng, W, H, CX, CY);
      const a = (i / 3) * Math.PI * 2 + 0.8;
      e.x = CX + Math.cos(a) * 300;
      e.y = CY + Math.sin(a) * 300;
      g.ambient.push(e);
    }
  }
}
