// All drawing: background, core, turret, enemies, bullets, HUD, banners and
// the title / game-over screens. The HUD is drawn in the canvas so the
// screenshots show it. ORBITGUARD's own code, written for this entry.

import { W, H, CX, CY, CORE_R, ORBIT_R, MAX_INTEGRITY, STATE, foesLeft, turretPos } from './game.js';
import { TYPES } from './enemies.js';

const GOLD = '#ffd166';
const INK = '#eaf6ff';
const DIM = '#8fa3c8';

/** Draw everything for game `g` onto `ctx`. */
export function render(ctx, g) {
  ctx.save();
  // Screen shake while the core is hit.
  if (g.shake > 0.2) {
    ctx.translate((Math.random() - 0.5) * g.shake, (Math.random() - 0.5) * g.shake);
  }
  drawBackground(ctx, g);
  drawOrbitRing(ctx, g);
  drawCore(ctx, g);
  drawEnemies(ctx, g.state === 'title' ? g.ambient : g.enemies, g.time);
  if (g.state !== 'title') {
    drawTurret(ctx, g);
    drawBullets(ctx, g);
  }
  drawParticles(ctx, g);
  drawFloats(ctx, g);
  ctx.restore();

  if (g.state === 'title') drawTitle(ctx, g);
  else drawHud(ctx, g);
  if (g.banner > 0 && (g.state === 'playing' || g.state === 'clear')) drawBanner(ctx, g);
  if (g.state === 'over') drawGameOver(ctx, g);
  if (g.paused && g.state === 'playing') drawPaused(ctx);

  // Red flash when the core is hit.
  if (g.flash > 0) {
    ctx.fillStyle = `rgba(255,60,60,${(g.flash * 0.28).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
  }
}

function drawBackground(ctx, g) {
  const grad = ctx.createRadialGradient(CX, CY, 60, CX, CY, Math.hypot(W, H) / 2);
  grad.addColorStop(0, '#141a33');
  grad.addColorStop(0.55, '#0d1124');
  grad.addColorStop(1, '#070912');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  // Stars, twinkling.
  for (const s of g.stars) {
    const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(g.time * s.sp + s.tw));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#cfe4ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawOrbitRing(ctx, g) {
  ctx.strokeStyle = 'rgba(125,243,255,0.16)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(CX, CY, ORBIT_R, 0, Math.PI * 2);
  ctx.stroke();
  // Tick marks around the ring.
  ctx.fillStyle = 'rgba(125,243,255,0.25)';
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const x = CX + Math.cos(a) * ORBIT_R;
    const y = CY + Math.sin(a) * ORBIT_R;
    ctx.beginPath();
    ctx.arc(x, y, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCore(ctx, g) {
  const pulse = 1 + 0.05 * Math.sin(g.time * 2.2);
  const r = CORE_R * pulse;
  // Glow.
  const glow = ctx.createRadialGradient(CX, CY, 4, CX, CY, r + 42);
  glow.addColorStop(0, 'rgba(55,230,255,0.5)');
  glow.addColorStop(0.5, 'rgba(55,230,255,0.12)');
  glow.addColorStop(1, 'rgba(55,230,255,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(CX, CY, r + 42, 0, Math.PI * 2);
  ctx.fill();
  // Body.
  const body = ctx.createRadialGradient(CX - 10, CY - 12, 4, CX, CY, r);
  body.addColorStop(0, '#d9fbff');
  body.addColorStop(0.45, '#37e6ff');
  body.addColorStop(1, '#0e7ea8');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(CX, CY, r, 0, Math.PI * 2);
  ctx.fill();
  // Rotating shield arcs.
  ctx.strokeStyle = 'rgba(234,246,255,0.7)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 3; i++) {
    const a0 = g.time * 0.7 + (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.arc(CX, CY, r + 9, a0, a0 + 0.9);
    ctx.stroke();
  }
  ctx.fillStyle = '#06222e';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('CORE', CX, CY);
}

function drawTurret(ctx, g) {
  const t = turretPos(g);
  const a = g.aimAngle;
  // Muzzle glow.
  ctx.save();
  ctx.translate(t.x, t.y);
  ctx.rotate(a);
  ctx.fillStyle = 'rgba(125,243,255,0.35)';
  ctx.beginPath();
  ctx.arc(16, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  // Barrel.
  ctx.fillStyle = '#9be9ff';
  ctx.fillRect(4, -3, 18, 6);
  // Hull: a small arrow-ship.
  ctx.fillStyle = '#eaf6ff';
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-10, -11);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, 11);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#37e6ff';
  ctx.beginPath();
  ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEnemies(ctx, enemies, time) {
  for (const e of enemies) {
    const def = TYPES[e.kind];
    ctx.save();
    ctx.translate(e.x, e.y);
    // Glow.
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, e.r + 12);
    glow.addColorStop(0, def.glow);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, e.r + 12, 0, Math.PI * 2);
    ctx.fill();
    const fill = e.flash > 0 ? '#ffffff' : def.color;
    if (e.kind === 'drifter') {
      // Spiked orb.
      ctx.rotate(e.spin * 0.4);
      ctx.fillStyle = fill;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const rr = i % 2 === 0 ? e.r + 4 : e.r - 2;
        ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#2b0a1a';
      ctx.beginPath();
      ctx.arc(0, 0, e.r * 0.38, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.kind === 'darter') {
      // Fast dart, pointing at the core.
      const a = Math.atan2(CY - e.y, CX - e.x);
      ctx.rotate(a);
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(e.r + 5, 0);
      ctx.lineTo(-e.r, -e.r * 0.8);
      ctx.lineTo(-e.r * 0.4, 0);
      ctx.lineTo(-e.r, e.r * 0.8);
      ctx.closePath();
      ctx.fill();
    } else {
      // Bulwark: hexagon with hit-point pips.
      ctx.rotate(e.spin * 0.25);
      ctx.fillStyle = fill;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.lineTo(Math.cos(a) * e.r, Math.sin(a) * e.r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#241040';
      for (let i = 0; i < e.maxHp; i++) {
        ctx.beginPath();
        ctx.arc(-8 + i * 8, 0, 2.6, 0, Math.PI * 2);
        ctx.fillStyle = i < e.hp ? '#ffffff' : 'rgba(255,255,255,0.25)';
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

function drawBullets(ctx, g) {
  for (const b of g.bullets) {
    ctx.fillStyle = '#aef4ff';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(125,243,255,0.35)';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawParticles(ctx, g) {
  for (const p of g.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloats(ctx, g) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 15px system-ui, sans-serif';
  for (const f of g.floats) {
    ctx.globalAlpha = Math.max(0, f.life);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

/** The top HUD: lives (left), score (centre), wave + foes (right). */
function drawHud(ctx, g) {
  ctx.textBaseline = 'alphabetic';
  // Top bar.
  ctx.fillStyle = 'rgba(6,10,22,0.72)';
  ctx.fillRect(0, 0, W, 64);
  ctx.fillStyle = 'rgba(125,243,255,0.25)';
  ctx.fillRect(0, 64, W, 1);

  // Left: core integrity pips.
  ctx.textAlign = 'left';
  ctx.fillStyle = DIM;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText('CORE', 20, 26);
  for (let i = 0; i < MAX_INTEGRITY; i++) {
    const x = 78 + i * 30;
    const y = 20;
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, Math.PI * 2);
    if (i < g.integrity) {
      ctx.fillStyle = '#37e6ff';
      ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(143,163,200,0.6)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  ctx.fillStyle = DIM;
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(g.integrity === 1 ? 'critical' : 'integrity', 20, 48);

  // Centre: score + combo.
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(String(g.score).padStart(6, '0'), CX, 36);
  ctx.fillStyle = DIM;
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillText('SCORE', CX, 54);
  if (g.combo > 1) {
    ctx.fillStyle = '#ff9ecf';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(`COMBO x${g.combo}`, CX, 84);
  }

  // Right: wave + foes left.
  ctx.textAlign = 'right';
  ctx.fillStyle = INK;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`WAVE ${Math.max(1, g.wave)}`, W - 20, 30);
  ctx.fillStyle = DIM;
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(`foes left: ${foesLeft(g)}`, W - 20, 50);
}

function drawBanner(ctx, g) {
  const a = Math.min(1, g.banner);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText(g.bannerText, CX, CY - 120);
  ctx.fillStyle = INK;
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText(g.bannerSub, CX, CY - 88);
  ctx.restore();
}

function drawTitle(ctx, g) {
  ctx.fillStyle = 'rgba(6,10,22,0.45)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#37e6ff';
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText('ORBITGUARD', CX, 250);
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('defend the core — one turret, every direction', CX, 292);
  ctx.fillStyle = INK;
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('Move the mouse to swing the turret  •  Click or hold Space to fire', CX, 360);
  ctx.fillText('Arrow keys rotate  •  Drifters 100  •  Darters 150  •  Bulwarks 300', CX, 388);
  ctx.fillText('Kills in a row build a combo up to x5  •  Kills near the core pay +50%', CX, 416);
  ctx.fillText('An enemy that reaches the core costs 1 integrity  •  3 hits and the core falls', CX, 444);
  const blink = 0.55 + 0.45 * Math.sin(g.time * 3);
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('CLICK OR PRESS SPACE TO START', CX, 520);
  ctx.globalAlpha = 1;
  ctx.fillStyle = DIM;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('P pauses  •  R restarts after game over', CX, 560);
}

function drawGameOver(ctx, g) {
  ctx.fillStyle = 'rgba(5,8,18,0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5d5d';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('CORE BREACHED', CX, 260);
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText(`FINAL SCORE  ${g.score.toLocaleString('en-US')}`, CX, 330);
  ctx.fillStyle = INK;
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(`reached wave ${g.wave}  •  ${g.kills} kills  •  best combo x${Math.max(1, g.bestCombo)}`, CX, 372);
  const blink = 0.55 + 0.45 * Math.sin(g.time * 3);
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('PRESS R OR CLICK TO RESTART', CX, 440);
  ctx.globalAlpha = 1;
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(5,8,18,0.6)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText('PAUSED', CX, CY);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('press P to resume', CX, CY + 36);
}
