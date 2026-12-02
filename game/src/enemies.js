// Enemy types, spawning and movement. Enemies drift in from the edge of the
// screen toward the core; reaching it costs the core one integrity.
// ORBITGUARD's own code, written for this entry.

/** The three enemy kinds. Speed is px/s, score is the base points for a kill. */
export const TYPES = {
  drifter: { speed: 55, r: 14, hp: 1, score: 100, color: '#ff4d8d', glow: 'rgba(255,77,141,0.55)' },
  darter: { speed: 112, r: 11, hp: 1, score: 150, color: '#ffb347', glow: 'rgba(255,179,71,0.55)' },
  bulwark: { speed: 38, r: 22, hp: 3, score: 300, color: '#b388ff', glow: 'rgba(179,136,255,0.55)' },
};

/**
 * Which kind a wave spawns. Wave 1 is drifters only; darters join from wave 2,
 * bulwarks from wave 3. Weights shift toward the tougher kinds as waves rise.
 */
export function pickType(wave, rng) {
  const roll = rng.next();
  if (wave >= 3 && roll < 0.15) return 'bulwark';
  if (wave >= 2 && roll < 0.15 + 0.25) return 'darter';
  return 'drifter';
}

/**
 * One enemy at the screen edge, heading for the core. `cx, cy` is the core.
 * Spawn distance is just outside the canvas diagonal so nothing pops in.
 */
export function spawnEnemy(wave, rng, W, H, cx, cy) {
  const kind = pickType(wave, rng);
  const def = TYPES[kind];
  const a = rng.angle();
  const d = Math.hypot(W, H) / 2 + 30;
  const x = cx + Math.cos(a) * d;
  const y = cy + Math.sin(a) * d;
  const dx = cx - x;
  const dy = cy - y;
  const len = Math.hypot(dx, dy) || 1;
  const speed = def.speed * rng.range(0.9, 1.15);
  return {
    kind,
    x,
    y,
    vx: (dx / len) * speed,
    vy: (dy / len) * speed,
    r: def.r,
    hp: def.hp,
    maxHp: def.hp,
    score: def.score,
    color: def.color,
    glow: def.glow,
    // A slow sideways wobble so paths are not perfectly straight.
    wobble: rng.range(0, Math.PI * 2),
    wobbleSpeed: rng.range(0.6, 1.4),
    wobbleAmp: kind === 'darter' ? 26 : 14,
    // White flash timer after a hit (seconds left).
    flash: 0,
    // Spin for the drawn shape.
    spin: rng.range(0, Math.PI * 2),
    spinSpeed: rng.range(-1.2, 1.2),
  };
}

/**
 * Move every enemy toward the core. Returns the enemies that reached the core
 * this tick (the caller destroys them and charges the core one integrity).
 */
export function updateEnemies(enemies, dt, cx, cy, coreR, time) {
  const reached = [];
  for (const e of enemies) {
    e.flash = Math.max(0, e.flash - dt);
    e.spin += e.spinSpeed * dt;
    // Sideways wobble, perpendicular to the heading.
    const px = -e.vy;
    const py = e.vx;
    const pl = Math.hypot(px, py) || 1;
    const wob = Math.sin(time * e.wobbleSpeed + e.wobble) * e.wobbleAmp;
    e.x += (e.vx + (px / pl) * wob * 0.35) * dt;
    e.y += (e.vy + (py / pl) * wob * 0.35) * dt;
    const dx = cx - e.x;
    const dy = cy - e.y;
    if (Math.hypot(dx, dy) < coreR + e.r * 0.6) reached.push(e);
  }
  return reached;
}

/** Remove `dead` (a Set of enemies) from the array, in place. */
export function removeEnemies(enemies, dead) {
  for (let i = enemies.length - 1; i >= 0; i--) {
    if (dead.has(enemies[i])) enemies.splice(i, 1);
  }
}
