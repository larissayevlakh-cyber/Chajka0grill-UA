import { SPHERES, RACES, ALL_SPARKS } from './config.js';
import { state, viewport } from './state.js';
import { LEVELS_META } from './levels.js';

function drawBackground(ctx, meta) {
  const W = viewport.width;
  const H = viewport.height;

  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, meta.skyTop);
  grad.addColorStop(1, meta.skyBot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Twinkling Stars (Parallax)
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 65; i++) {
    const sx = ((i * 197) % W - state.player.x * 0.06 + W * 4) % W;
    const sy = ((i * 131) % H - state.player.y * 0.06 + H * 4) % H;
    const alpha = 0.25 + 0.55 * Math.sin(state.time * 2 + i);
    ctx.globalAlpha = Math.max(0.1, alpha);
    ctx.beginPath();
    ctx.arc(sx, sy, (i % 3 === 0 ? 1.8 : 1.1), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Northern Lights (Aurora ribbons)
  for (let a = 0; a < 2; a++) {
    ctx.beginPath();
    ctx.moveTo(0, H * (0.18 + a * 0.08));
    for (let x = 0; x <= W; x += 60) {
      const y = H * (0.18 + a * 0.08) + Math.sin(x * 0.006 + state.time * 0.8 + a * 2) * 28;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, 0);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fillStyle = a === 0 ? meta.aurora1 : meta.aurora2;
    ctx.fill();
  }

  // Shooting Star
  if (state.shootingStar) {
    const s = state.shootingStar;
    const tailGrad = ctx.createLinearGradient(s.x, s.y, s.x - 95, s.y - 35);
    tailGrad.addColorStop(0, '#fef08a');
    tailGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.strokeStyle = tailGrad;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x - 95, s.y - 35);
    ctx.stroke();

    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawIsland3D(ctx, isl, meta) {
  // 3D Rocky Underbelly & Stalactites
  ctx.fillStyle = meta.rockColor;
  ctx.beginPath();
  ctx.moveTo(isl.x - isl.rx + 10, isl.y + 8);
  ctx.lineTo(isl.x - isl.rx * 0.55, isl.y + isl.ry + 68);
  ctx.lineTo(isl.x, isl.y + isl.ry + 92);
  ctx.lineTo(isl.x + isl.rx * 0.55, isl.y + isl.ry + 65);
  ctx.lineTo(isl.x + isl.rx - 10, isl.y + 8);
  ctx.closePath();
  ctx.fill();

  // Glowing Ether Veins on the rock base
  ctx.strokeStyle = meta.islandRim;
  ctx.globalAlpha = 0.35 + 0.2 * Math.sin(state.time * 2.5);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(isl.x - isl.rx * 0.35, isl.y + isl.ry * 0.65);
  ctx.lineTo(isl.x - 18, isl.y + isl.ry + 55);
  ctx.lineTo(isl.x + 25, isl.y + isl.ry + 32);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Island Top Surface
  const surfGrad = ctx.createRadialGradient(isl.x, isl.y - 20, 20, isl.x, isl.y, isl.rx);
  surfGrad.addColorStop(0, meta.islandTop);
  surfGrad.addColorStop(1, '#0b192c');
  ctx.fillStyle = surfGrad;
  ctx.beginPath();
  ctx.ellipse(isl.x, isl.y, isl.rx, isl.ry, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = meta.islandRim;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Island Name Label
  ctx.fillStyle = 'rgba(226, 232, 240, 0.5)';
  ctx.font = '600 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(isl.name, isl.x, isl.y + isl.ry - 16);
}

function drawRadar(ctx) {
  const d = state.levelData;
  if (!d) return;
  const W = viewport.width;
  const size = W < 440 ? 78 : 96;
  const rx = W - size - 12;
  const ry = 12;

  ctx.save();
  ctx.fillStyle = 'rgba(10, 16, 36, 0.76)';
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.38)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(rx, ry, size, size, 16);
  ctx.fill();
  ctx.stroke();

  const cx = rx + size / 2;
  const cy = ry + size / 2;
  const scale = 0.036;

  // Islands on radar
  d.islands.forEach(isl => {
    ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.beginPath();
    ctx.ellipse(
      cx + (isl.x - state.player.x) * scale,
      cy + (isl.y - state.player.y) * scale,
      isl.rx * scale,
      isl.ry * scale,
      0, 0, Math.PI * 2
    );
    ctx.fill();
  });

  // Monoliths / Boss / Portal dots
  d.monoliths.forEach(m => {
    ctx.fillStyle = m.active ? '#34d399' : '#38bdf8';
    ctx.fillRect(cx + (m.x - state.player.x) * scale - 2, cy + (m.y - state.player.y) * scale - 2, 4, 4);
  });
  if (d.boss && !d.boss.defeated) {
    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.arc(cx + (d.boss.x - state.player.x) * scale, cy + (d.boss.y - state.player.y) * scale, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (d.portal.active) {
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(cx + (d.portal.x - state.player.x) * scale, cy + (d.portal.y - state.player.y) * scale, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Player dot in center
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx, cy, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function render(ctx) {
  const W = viewport.width;
  const H = viewport.height;
  const meta = LEVELS_META[state.levelIdx];
  drawBackground(ctx, meta);

  const d = state.levelData;
  if (!d) return;

  ctx.save();
  ctx.translate(W / 2 - state.player.x, H / 2 - state.player.y);

  // 1. Starlight Bridges
  d.bridges.forEach(br => {
    const a = d.islands[br.from];
    const b = d.islands[br.to];
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    if (br.open) {
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.45)';
      ctx.lineWidth = 42;
      ctx.stroke();
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 8]);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 10]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  });

  // 2. 3D Floating Islands
  d.islands.forEach(isl => drawIsland3D(ctx, isl, meta));

  // 3. Decorative swaying grass, flowers & crystals
  d.decor.forEach(dec => {
    const sway = Math.sin(state.time * 2.4 + dec.phase) * 3;
    if (dec.kind === 'grass') {
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(dec.x, dec.y);
      ctx.lineTo(dec.x + sway, dec.y - 10);
      ctx.stroke();
    } else if (dec.kind === 'flower') {
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.arc(dec.x + sway * 0.5, dec.y - 5, 3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(192, 132, 252, 0.65)';
      ctx.beginPath();
      ctx.moveTo(dec.x, dec.y - 12);
      ctx.lineTo(dec.x + 5, dec.y);
      ctx.lineTo(dec.x - 5, dec.y);
      ctx.closePath();
      ctx.fill();
    }
  });

  // 4. Star Portal
  if (d.portal) {
    const pt = d.portal;
    ctx.save();
    ctx.translate(pt.x, pt.y);
    ctx.rotate(state.time * 1.5);
    ctx.strokeStyle = pt.active ? '#fde047' : 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = pt.active ? 4 : 2;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.stroke();
    if (pt.active) {
      ctx.fillStyle = 'rgba(253, 224, 71, 0.25)';
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = pt.active ? '#fef08a' : '#94a3b8';
    ctx.font = '700 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(pt.active ? '🌀 ПОРТАЛ ДАЛІ' : '🔒 Портал', pt.x, pt.y - 34);
  }

  // 5. Monoliths
  d.monoliths.forEach(m => {
    ctx.fillStyle = m.active ? '#38bdf8' : '#334155';
    ctx.strokeStyle = m.active ? '#e0f2fe' : '#64748b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(m.x - 14, m.y - 34, 28, 44, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(m.active ? '✨' : '🎵', m.x, m.y - 8);
  });

  // 6. Resonance Crystals (Level 2)
  d.crystals.forEach(cr => {
    ctx.fillStyle = cr.cooldown > 0 ? '#a855f7' : '#e879f9';
    ctx.beginPath();
    ctx.moveTo(cr.x, cr.y - 22);
    ctx.lineTo(cr.x + 14, cr.y);
    ctx.lineTo(cr.x, cr.y + 14);
    ctx.lineTo(cr.x - 14, cr.y);
    ctx.closePath();
    ctx.fill();
  });

  // 7. Melodic Totems (Level 2)
  if (d.totems) {
    d.totems.stones.forEach(st => {
      ctx.fillStyle = d.totems.solved ? '#34d399' : (st.lit > 0 ? '#fde047' : '#4c1d95');
      ctx.strokeStyle = '#c4b5fd';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(st.x, st.y, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = '700 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(st.label, st.x, st.y + 5);
    });
  }

  // 8. Chrono-Bells (Level 3)
  if (d.bells) {
    d.bells.items.forEach(b => {
      ctx.fillStyle = (d.bells.solved || b.rung) ? '#2dd4bf' : '#1e293b';
      ctx.strokeStyle = '#5eead4';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = '15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🔔', b.x, b.y + 5);
    });
    if (d.bells.timer > 0 && !d.bells.solved) {
      ctx.fillStyle = '#fde047';
      ctx.font = '800 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`⏳ ${d.bells.timer.toFixed(1)}с`, 480, -145);
    }
  }

  // 9. Shadow Wanderers (Level 3)
  d.shadows.forEach(sh => {
    if (sh.stunned > 0) return;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sh.x, sh.y, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(sh.x - 6, sh.y - 3, 4, 4);
    ctx.fillRect(sh.x + 2, sh.y - 3, 4, 4);
  });

  // 10. Timbre Altars & Prisms (Level 4)
  d.altars.forEach(alt => {
    const sp = SPHERES[alt.reqSphere];
    ctx.fillStyle = alt.active ? sp.color : 'rgba(15, 23, 42, 0.85)';
    ctx.strokeStyle = sp.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(alt.x, alt.y, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.font = '15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(sp.orb, alt.x, alt.y + 5);
  });

  if (d.prisms) {
    const pr = d.prisms;
    ctx.strokeStyle = pr.solved ? '#fde047' : 'rgba(253, 224, 71, 0.45)';
    ctx.lineWidth = pr.solved ? 5 : 2.5;
    ctx.beginPath();
    ctx.moveTo(pr.source.x, pr.source.y);
    pr.mirrors.forEach(m => ctx.lineTo(m.x, m.y));
    if (pr.solved) ctx.lineTo(pr.target.x, pr.target.y);
    ctx.stroke();

    pr.mirrors.forEach(m => {
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate((m.dir * Math.PI) / 2);
      ctx.fillStyle = m.dir === m.targetDir ? '#fde047' : '#38bdf8';
      ctx.fillRect(-13, -13, 26, 26);
      ctx.fillStyle = '#0f172a';
      ctx.font = '800 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('→', 0, 5);
      ctx.restore();
    });
  }

  // 11. Sleeping Cosmic Cats
  d.cats.forEach(cat => {
    ctx.font = '22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🐱', cat.x, cat.y);
    ctx.fillStyle = '#fbcfe8';
    ctx.font = '10px sans-serif';
    ctx.fillText(cat.purred ? '💕' : 'zZz', cat.x + 14, cat.y - 12);
  });

  // 12. Wild Sparks
  d.sparks.forEach(sk => {
    if (state.tamedSparks.has(sk.id)) return;
    const info = ALL_SPARKS[sk.id];
    const bob = Math.sin(state.time * 4 + sk.id) * 6;
    ctx.fillStyle = info.color;
    ctx.beginPath();
    ctx.arc(sk.x, sk.y + bob, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`✨ ${info.name}`, sk.x, sk.y - 18 + bob);
  });

  // 13. BOSS: Great Resonance (Level 5)
  if (d.boss && !d.boss.defeated) {
    const boss = d.boss;
    const sp = SPHERES[boss.reqSphere];

    // Shockwaves
    boss.shockwaves.forEach(sw => {
      ctx.strokeStyle = 'rgba(244, 114, 182, 0.78)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(boss.x, boss.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Boss Core
    const coreGrad = ctx.createRadialGradient(boss.x, boss.y, 10, boss.x, boss.y, 58);
    coreGrad.addColorStop(0, boss.hitFlash > 0 ? '#ffffff' : '#f472b6');
    coreGrad.addColorStop(1, '#4c1d95');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(boss.x, boss.y, 54 + Math.sin(state.time * 4) * 3, 0, Math.PI * 2);
    ctx.fill();

    // Shield Ring
    if (boss.shieldActive) {
      ctx.strokeStyle = sp.color;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(boss.x, boss.y, 76, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Orbiting Note-Spheres
    boss.noteOrbs.forEach(orb => {
      if (!orb.alive) return;
      const ox = boss.x + Math.cos(orb.angle) * 125;
      const oy = boss.y + Math.sin(orb.angle) * 125;
      ctx.fillStyle = sp.color;
      ctx.beginPath();
      ctx.arc(ox, oy, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.font = '800 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(orb.symbol, ox, oy + 6);
    });
  }

  // 14. Chord Waves & Particles
  state.waves.forEach(w => {
    ctx.strokeStyle = w.color;
    ctx.globalAlpha = w.alpha;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.globalAlpha = 1;

  state.particles.forEach(pt => {
    ctx.fillStyle = pt.color;
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;

  // 15. Tamed Sparks orbiting the Player
  let orbitIdx = 0;
  state.tamedSparks.forEach(id => {
    const info = ALL_SPARKS[id];
    const ang = state.time * 2.5 + orbitIdx * 1.1;
    const sx = state.player.x + Math.cos(ang) * 34;
    const sy = state.player.y + Math.sin(ang) * 26 - 8;
    ctx.fillStyle = info.color;
    ctx.beginPath();
    ctx.arc(sx, sy, 6.5, 0, Math.PI * 2);
    ctx.fill();
    orbitIdx++;
  });

  // 16. Player Character
  const p = state.player;
  const race = RACES[state.raceIdx];
  const sp = SPHERES[state.sphereIdx];

  // Active Sphere Aura around Player
  ctx.strokeStyle = sp.color;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Cloak & Body
  ctx.fillStyle = race.cloak;
  ctx.beginPath();
  ctx.arc(p.x, p.y + 3, 14, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = race.body;
  ctx.beginPath();
  ctx.arc(p.x, p.y - 4, 10, 0, Math.PI * 2);
  ctx.fill();

  // Ether Guitar icon beside character
  ctx.font = '14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🎸', p.x + 12, p.y + 4);

  ctx.restore();

  // Top-right Live Mini-Radar
  drawRadar(ctx);
}
