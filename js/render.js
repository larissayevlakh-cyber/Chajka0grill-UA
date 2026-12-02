import { NEUTRAL_SPHERE, SPHERES, RACES, ALL_SPARKS, FRET_NOTES } from './config.js';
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

  // Multi-layered Twinkling Stars (Parallax)
  for (let i = 0; i < 85; i++) {
    const sx = ((i * 197 + (i % 5) * 31) % W - state.player.x * (0.04 + (i % 3) * 0.02) + W * 6) % W;
    const sy = ((i * 131 + (i % 7) * 23) % H - state.player.y * (0.04 + (i % 3) * 0.02) + H * 6) % H;
    const pulse = 0.3 + 0.6 * Math.sin(state.time * 1.8 + i * 0.9);
    const r = i % 9 === 0 ? 2.4 : (i % 3 === 0 ? 1.6 : 1.0);
    ctx.globalAlpha = Math.max(0.14, pulse);
    ctx.fillStyle = i % 7 === 0 ? '#bae6fd' : '#ffffff';
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Soft Northern Lights (Aurora ribbons)
  for (let a = 0; a < 2; a++) {
    ctx.beginPath();
    ctx.moveTo(0, H * (0.16 + a * 0.09));
    for (let x = 0; x <= W; x += 60) {
      const y = H * (0.16 + a * 0.09) + Math.sin(x * 0.006 + state.time * 0.7 + a * 2) * 24;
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
  // 1. Curved 3D Rocky Underbelly meeting exact left/right ellipse rim
  ctx.fillStyle = meta.rockColor;
  ctx.beginPath();
  ctx.moveTo(isl.x - isl.rx, isl.y);
  ctx.bezierCurveTo(
    isl.x - isl.rx, isl.y + isl.ry * 1.18,
    isl.x + isl.rx, isl.y + isl.ry * 1.18,
    isl.x + isl.rx, isl.y
  );
  ctx.closePath();
  ctx.fill();

  // 2. Hanging Dark Triangular Stalactite Spikes along the bottom rim
  const spikeCount = 13;
  ctx.fillStyle = '#07151b';
  for (let i = 1; i < spikeCount; i++) {
    const angle = (i / spikeCount) * Math.PI; // 0..PI along bottom arc
    const bx = isl.x + Math.cos(angle) * isl.rx * 0.94;
    const by = isl.y + 24 + Math.sin(angle) * isl.ry * 0.89;
    const spikeH = 14 + ((i * 19) % 22);
    const spikeW = 6.5 + (i % 3) * 2;
    ctx.beginPath();
    ctx.moveTo(bx - spikeW, by - 4);
    ctx.lineTo(bx + spikeW, by - 4);
    ctx.lineTo(bx + ((i % 2 === 0) ? 1 : -1), by + spikeH);
    ctx.closePath();
    ctx.fill();
  }

  // Subtle glowing Ether Veins cleanly inside the underbelly
  ctx.strokeStyle = meta.islandRim;
  ctx.globalAlpha = 0.22 + 0.12 * Math.sin(state.time * 2.2);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(isl.x - isl.rx * 0.35, isl.y + isl.ry * 0.85);
  ctx.lineTo(isl.x - 20, isl.y + isl.ry + 12);
  ctx.lineTo(isl.x + 18, isl.y + isl.ry + 5);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // 3. Island Top Surface
  const surfGrad = ctx.createRadialGradient(isl.x, isl.y - 16, 20, isl.x, isl.y, isl.rx);
  surfGrad.addColorStop(0, meta.islandTop);
  surfGrad.addColorStop(1, meta.rockColor);
  ctx.fillStyle = surfGrad;
  ctx.beginPath();
  ctx.ellipse(isl.x, isl.y, isl.rx, isl.ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // Outer glowing rim
  ctx.strokeStyle = meta.islandRim;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Inner concentric thin golden/accent ring
  ctx.save();
  ctx.strokeStyle = meta.islandRim;
  ctx.globalAlpha = 0.38;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(isl.x, isl.y, isl.rx - 10, isl.ry - 8, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Subtle Island Name Label near bottom edge
  ctx.fillStyle = 'rgba(226, 232, 240, 0.42)';
  ctx.font = '600 10.5px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(isl.name, isl.x, isl.y + isl.ry - 16);
}

function drawDecor(ctx, dec) {
  const sway = Math.sin(state.time * 2.2 + dec.phase) * 2.2;
  if (dec.kind === 'diamond') {
    const pulse = 0.78 + 0.22 * Math.sin(state.time * 3 + dec.phase);
    // Soft radial aura
    const glow = ctx.createRadialGradient(dec.x, dec.y, 1, dec.x, dec.y, 18);
    glow.addColorStop(0, `rgba(250, 234, 120, ${0.42 * pulse})`);
    glow.addColorStop(1, 'rgba(250, 234, 120, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(dec.x, dec.y, 18, 0, Math.PI * 2);
    ctx.fill();

    // Bright diamond crystal
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.moveTo(dec.x, dec.y - 7);
    ctx.lineTo(dec.x + 5, dec.y);
    ctx.lineTo(dec.x, dec.y + 7);
    ctx.lineTo(dec.x - 5, dec.y);
    ctx.closePath();
    ctx.fill();
  } else if (dec.kind === 'tree') {
    ctx.strokeStyle = 'rgba(130, 148, 72, 0.7)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(dec.x, dec.y + 4);
    ctx.lineTo(dec.x + sway * 0.4, dec.y - 8);
    ctx.stroke();

    ctx.fillStyle = 'rgba(130, 148, 72, 0.65)';
    ctx.beginPath();
    ctx.arc(dec.x + sway * 0.4, dec.y - 10, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (dec.kind === 'square') {
    ctx.strokeStyle = 'rgba(148, 165, 80, 0.52)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(dec.x - 4.5, dec.y - 4.5, 9, 9);
  } else if (dec.kind === 'shard') {
    ctx.fillStyle = 'rgba(163, 152, 68, 0.55)';
    ctx.beginPath();
    ctx.moveTo(dec.x, dec.y - 13);
    ctx.lineTo(dec.x + 5.5, dec.y);
    ctx.lineTo(dec.x, dec.y + 6);
    ctx.lineTo(dec.x - 5.5, dec.y);
    ctx.closePath();
    ctx.fill();
  } else {
    // Golden grass blade
    ctx.strokeStyle = 'rgba(163, 174, 86, 0.68)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(dec.x, dec.y + 4);
    ctx.lineTo(dec.x + sway + 2, dec.y - 7);
    ctx.stroke();
  }
}

function drawRadar(ctx) {
  const d = state.levelData;
  if (!d || d.islands.length === 0) return;
  const W = viewport.width;
  const size = W < 440 ? 90 : 108;
  const rx = W - size - 12;
  const ry = 56; // Positioned neatly right below the audio toggle button

  ctx.save();
  ctx.fillStyle = 'rgba(10, 18, 36, 0.86)';
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.3)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(rx, ry, size, size, 16);
  ctx.fill();
  ctx.stroke();

  // Compute bounding box of all islands to fit the whole archipelago neatly
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  d.islands.forEach(isl => {
    minX = Math.min(minX, isl.x - isl.rx);
    maxX = Math.max(maxX, isl.x + isl.rx);
    minY = Math.min(minY, isl.y - isl.ry);
    maxY = Math.max(maxY, isl.y + isl.ry);
  });

  const pad = 10;
  const labelH = 16;
  const mapW = size - pad * 2;
  const mapH = size - pad * 2 - labelH;
  const spanX = Math.max(200, maxX - minX);
  const spanY = Math.max(200, maxY - minY);
  const scale = Math.min(mapW / spanX, mapH / spanY);
  const midX = (minX + maxX) / 2;
  const midY = (minY + maxY) / 2;
  const cx = rx + size / 2;
  const cy = ry + pad + mapH / 2;

  const toRadarX = (wx) => cx + (wx - midX) * scale;
  const toRadarY = (wy) => cy + (wy - midY) * scale;

  // Bridges on radar
  d.bridges.forEach(br => {
    const a = d.islands[br.from];
    const b = d.islands[br.to];
    ctx.strokeStyle = br.open ? 'rgba(125, 211, 252, 0.78)' : 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = br.open ? 1.8 : 1;
    ctx.beginPath();
    ctx.moveTo(toRadarX(a.x), toRadarY(a.y));
    ctx.lineTo(toRadarX(b.x), toRadarY(b.y));
    ctx.stroke();
  });

  // Islands on radar
  d.islands.forEach(isl => {
    ctx.fillStyle = 'rgba(42, 108, 92, 0.55)';
    ctx.strokeStyle = 'rgba(148, 186, 120, 0.65)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(
      toRadarX(isl.x),
      toRadarY(isl.y),
      Math.max(4, isl.rx * scale),
      Math.max(3, isl.ry * scale),
      0, 0, Math.PI * 2
    );
    ctx.fill();
    ctx.stroke();
  });

  // Monoliths / Boss / Portal dots
  d.monoliths.forEach(m => {
    ctx.fillStyle = m.active ? '#34d399' : '#fef08a';
    ctx.beginPath();
    ctx.arc(toRadarX(m.x), toRadarY(m.y), 2, 0, Math.PI * 2);
    ctx.fill();
  });
  if (d.bosses) {
    d.bosses.forEach(boss => {
      if (boss.defeated) return;
      ctx.fillStyle = boss.color1 || '#f472b6';
      ctx.beginPath();
      ctx.arc(toRadarX(boss.x), toRadarY(boss.y), 4, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  if (d.portal.active) {
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(toRadarX(d.portal.x), toRadarY(d.portal.y), 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Player glowing dot
  const px = toRadarX(state.player.x);
  const py = toRadarY(state.player.y);
  const pGlow = ctx.createRadialGradient(px, py, 1, px, py, 7);
  pGlow.addColorStop(0, 'rgba(186, 230, 253, 0.9)');
  pGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = pGlow;
  ctx.beginPath();
  ctx.arc(px, py, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(px, py, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // "РАДАР" label at bottom of radar card
  ctx.fillStyle = 'rgba(203, 213, 225, 0.85)';
  ctx.font = '700 9px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('РАДАР', rx + size / 2, ry + size - 7);
  ctx.restore();
}

function drawPlayerInstrument(ctx, instrument, p, ang) {
  ctx.save();
  ctx.translate(p.x + Math.cos(ang + 0.85) * 12.5, p.y - 1 + Math.sin(ang + 0.85) * 10);
  ctx.rotate(ang - Math.PI / 2);

  if (instrument === 'violin') {
    // Classic figure-8 amber violin body + dark neck + diagonal bow
    ctx.fillStyle = '#d97706';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(0, -1, 3.8, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 5.2, 5.0, 4.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Dark fingerboard & bridge
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(0, 3);
    ctx.lineTo(0, -10.5);
    ctx.stroke();

    // Tiny scroll tip
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(0, -11, 1.4, 0, Math.PI * 2);
    ctx.fill();

    // Diagonal violin bow across strings
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-7.5, 4.5);
    ctx.lineTo(8.5, -1.5);
    ctx.stroke();
  } else if (instrument === 'harp') {
    // Graceful celestial golden harp with curved neck & glowing strings
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2.1;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-5, 7);
    ctx.lineTo(-5, -8);
    ctx.bezierCurveTo(-1, -11, 3, -5, 6, -6);
    ctx.lineTo(1, 7);
    ctx.closePath();
    ctx.stroke();

    // 4 vertical harp strings
    ctx.strokeStyle = '#a7f3d0';
    ctx.lineWidth = 0.9;
    [-2.5, -0.5, 1.5, 3.5].forEach((sx, idx) => {
      ctx.beginPath();
      ctx.moveTo(sx, -7.5 + idx * 0.6);
      ctx.lineTo(sx * 0.4, 6.2);
      ctx.stroke();
    });
  } else if (instrument === 'guitar') {
    // Sleek crystal ether guitar with cutaway body, fretted neck & angled headstock
    ctx.fillStyle = '#a855f7';
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -2);
    ctx.lineTo(4.5, 1);
    ctx.lineTo(5.8, 7.5);
    ctx.quadraticCurveTo(0, 10.5, -5.8, 7.5);
    ctx.lineTo(-4.5, 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Soundhole / crystal core
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(0, 4.5, 1.6, 0, Math.PI * 2);
    ctx.fill();

    // Long neck & angled headstock
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(0, 1);
    ctx.lineTo(0, -11.5);
    ctx.lineTo(2.2, -13.5);
    ctx.stroke();
  } else if (instrument === 'flute') {
    // Transverse silver-gold flute with key rings
    ctx.rotate(Math.PI / 2 - 0.25);
    ctx.strokeStyle = '#f1f5f9';
    ctx.lineWidth = 3.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(11, 0);
    ctx.stroke();

    // Golden lip plate & tone keys
    ctx.fillStyle = '#fde047';
    [-6.5, -1.5, 2.0, 5.5, 8.5].forEach((kx, idx) => {
      ctx.beginPath();
      ctx.arc(kx, 0, idx === 0 ? 1.8 : 1.15, 0, Math.PI * 2);
      ctx.fill();
    });
  }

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
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.35)';
      ctx.lineWidth = 42;
      ctx.stroke();
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2.5;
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

  // 3. Decorative trees, grass, squares, shards
  d.decor.forEach(dec => drawDecor(ctx, dec));

  // 3b. Collectible Currency Diamonds (olive circle aura + bright golden diamond)
  if (d.gems) {
    d.gems.forEach(gem => {
      if (gem.collected) return;
      const bob = Math.sin(state.time * 2.8 + gem.phase) * 2.5;
      const pulse = 0.88 + 0.12 * Math.sin(state.time * 3.4 + gem.phase);
      const gx = gem.x;
      const gy = gem.y + bob;

      // Soft outer glow
      const glow = ctx.createRadialGradient(gx, gy, 4, gx, gy, 24);
      glow.addColorStop(0, `rgba(163, 174, 86, ${0.32 * pulse})`);
      glow.addColorStop(1, 'rgba(163, 174, 86, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(gx, gy, 24, 0, Math.PI * 2);
      ctx.fill();

      // Solid olive circular badge background matching reference
      ctx.fillStyle = 'rgba(116, 130, 58, 0.72)';
      ctx.beginPath();
      ctx.arc(gx, gy, 15, 0, Math.PI * 2);
      ctx.fill();

      // Bright yellow-gold diamond inside
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.moveTo(gx, gy - 8);
      ctx.lineTo(gx + 5.6, gy);
      ctx.lineTo(gx, gy + 8);
      ctx.lineTo(gx - 5.6, gy);
      ctx.closePath();
      ctx.fill();
    });
  }

  // 3c. Collectible Musical Notes (unlock keys on the Bard Fretboard)
  if (d.notes) {
    d.notes.forEach(note => {
      if (state.unlockedNotes.has(note.num)) return;
      const fn = FRET_NOTES.find(f => f.num === note.num);
      const bob = Math.sin(state.time * 3.2 + (note.phase || 0)) * 3.5;
      const nx = note.x;
      const ny = note.y + bob;

      const glow = ctx.createRadialGradient(nx, ny, 3, nx, ny, 24);
      glow.addColorStop(0, 'rgba(167, 139, 250, 0.45)');
      glow.addColorStop(1, 'rgba(167, 139, 250, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(nx, ny, 24, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(49, 27, 94, 0.85)';
      ctx.strokeStyle = '#c4b5fd';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(nx, ny, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f5f3ff';
      ctx.font = '800 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('♪', nx, ny + 5);

      if (fn) {
        ctx.fillStyle = '#ddd6fe';
        ctx.font = '700 10px sans-serif';
        ctx.fillText(`${fn.num} ${fn.note}`, nx, ny - 18);
      }
    });
  }

  // 3d. Collectible Ether Spheres (radiant white core + smooth colored glow halo)
  if (d.ethers) {
    d.ethers.forEach(eth => {
      if (state.unlockedSpheres.has(eth.id)) return;
      const sp = SPHERES[eth.id] || SPHERES[0];
      const bob = Math.sin(state.time * 3.2 + eth.phase) * 4;
      const ex = eth.x;
      const ey = eth.y + bob;

      const glow = ctx.createRadialGradient(ex, ey, 2, ex, ey, 26);
      glow.addColorStop(0, '#ffffff');
      glow.addColorStop(0.28, sp.color);
      glow.addColorStop(0.65, sp.glow);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(ex, ey, 26, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex, ey, 7.2, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // 4. Shrine / Star Portal Ring
  if (d.portal) {
    const pt = d.portal;
    ctx.save();
    ctx.translate(pt.x, pt.y);

    // Outer mossy/gold ring
    ctx.fillStyle = pt.active ? 'rgba(253, 224, 71, 0.18)' : 'rgba(20, 38, 36, 0.45)';
    ctx.strokeStyle = pt.active ? '#fde047' : meta.islandRim;
    ctx.lineWidth = pt.active ? 3.5 : 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner thin ring
    ctx.strokeStyle = pt.active ? '#fef08a' : 'rgba(148, 165, 80, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.stroke();

    // 3 Resonance socket dots inside the shrine ring
    const totalBridges = Math.max(1, d.bridges.length);
    const openBridges = d.bridges.filter(b => b.open).length;
    for (let s = 0; s < 3; s++) {
      const ang = -Math.PI / 2 + (s * Math.PI * 2) / 3;
      const sx = Math.cos(ang) * 18;
      const sy = Math.sin(ang) * 18;
      const lit = pt.active || (openBridges / totalBridges) >= (s + 1) / 3;
      ctx.fillStyle = lit ? '#fde047' : 'rgba(15, 28, 36, 0.78)';
      ctx.beginPath();
      ctx.arc(sx, sy, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }

    if (pt.active) {
      ctx.rotate(state.time * 1.5);
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, 41, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();

    ctx.fillStyle = pt.active ? '#fef08a' : 'rgba(203, 213, 225, 0.7)';
    ctx.font = '700 10.5px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(pt.active ? '🌀 ПОРТАЛ ДАЛІ' : '🔒 Портал', pt.x, pt.y - 44);
  }

  // 5. Monoliths (Obelisk Towers with base ring, light beam & diamond core)
  d.monoliths.forEach(m => {
    const accent = m.active ? '#67e8f9' : '#72e8b5';
    const pulse = 0.85 + 0.15 * Math.sin(state.time * 3);

    // Soft vertical light column rising from the tower
    const beamGrad = ctx.createLinearGradient(m.x, m.y - 30, m.x, m.y - 150);
    beamGrad.addColorStop(0, m.active ? `rgba(103, 232, 249, ${0.34 * pulse})` : 'rgba(114, 232, 181, 0.14)');
    beamGrad.addColorStop(1, 'rgba(114, 232, 181, 0)');
    ctx.fillStyle = beamGrad;
    ctx.fillRect(m.x - 13, m.y - 150, 26, 125);

    // Glowing radial aura around tower core when active
    if (m.active) {
      const aura = ctx.createRadialGradient(m.x, m.y - 24, 3, m.x, m.y - 24, 42);
      aura.addColorStop(0, 'rgba(103, 232, 249, 0.45)');
      aura.addColorStop(1, 'rgba(103, 232, 249, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(m.x, m.y - 24, 42, 0, Math.PI * 2);
      ctx.fill();
    }

    // Base glowing circular ring (drawn behind the tower body)
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(m.x, m.y + 4, 30, 0, Math.PI * 2);
    ctx.stroke();

    // Dark-navy tapered obelisk tower with pointed spire
    ctx.fillStyle = m.active ? '#1b2d45' : '#172334';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.6;
    ctx.lineJoin = 'miter';
    ctx.beginPath();
    ctx.moveTo(m.x - 11, m.y + 8);
    ctx.lineTo(m.x - 14, m.y - 30);
    ctx.lineTo(m.x, m.y - 54);
    ctx.lineTo(m.x + 14, m.y - 30);
    ctx.lineTo(m.x + 11, m.y + 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing diamond crystal embedded in the tower
    ctx.fillStyle = m.active ? '#fef08a' : accent;
    ctx.beginPath();
    ctx.moveTo(m.x, m.y - 37);
    ctx.lineTo(m.x + 6.5, m.y - 25);
    ctx.lineTo(m.x, m.y - 13);
    ctx.lineTo(m.x - 6.5, m.y - 25);
    ctx.closePath();
    ctx.fill();
  });

  // Helper for crisp white-outlined pentagon gem inside a translucent circular aura (+ optional charge pips)
  function drawPentagonGem(x, y, r, fill, auraColor, hits = 0, maxHits = 0) {
    ctx.save();
    ctx.fillStyle = auraColor;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.65, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = fill;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r * 0.95, y - r * 0.25);
    ctx.lineTo(x + r * 0.58, y + r * 0.88);
    ctx.lineTo(x - r * 0.58, y + r * 0.88);
    ctx.lineTo(x - r * 0.95, y - r * 0.25);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (maxHits > 1) {
      const span = (maxHits - 1) * 9;
      for (let i = 0; i < maxHits; i++) {
        const px = x - span / 2 + i * 9;
        const py = y + r + 8;
        ctx.fillStyle = i < hits ? (hits >= maxHits ? '#4ade80' : '#fde047') : 'rgba(255, 255, 255, 0.26)';
        ctx.beginPath();
        ctx.arc(px, py, 2.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // 6. Resonance Crystals (Level 2 — glowing pentagon gemstone in aura, charges 0..3)
  d.crystals.forEach(cr => {
    const hits = cr.hits || 0;
    const maxH = cr.maxHits || 3;
    const charged = hits >= maxH;
    const fill = charged ? '#4ade80' : hits > 0 ? '#e879f9' : '#c084fc';
    const aura = charged ? 'rgba(74, 222, 128, 0.28)' : hits > 0 ? 'rgba(232, 121, 249, 0.34)' : 'rgba(192, 132, 252, 0.24)';
    drawPentagonGem(cr.x, cr.y, 15, fill, aura, hits, maxH);
  });

  // 7. Melodic Totems (Level 2 — connected harmonic stones)
  if (d.totems) {
    ctx.save();
    ctx.strokeStyle = d.totems.solved ? 'rgba(52, 211, 153, 0.45)' : 'rgba(196, 181, 253, 0.28)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    d.totems.stones.forEach((st, idx) => {
      if (idx === 0) ctx.moveTo(st.x, st.y);
      else ctx.lineTo(st.x, st.y);
    });
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    d.totems.stones.forEach(st => {
      ctx.fillStyle = d.totems.solved ? '#10b981' : (st.lit > 0 ? '#fde047' : '#31105c');
      ctx.strokeStyle = d.totems.solved ? '#a7f3d0' : '#ffffff';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(st.x, st.y, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = st.lit > 0 && !d.totems.solved ? '#0f172a' : '#fff';
      ctx.font = '800 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(st.label, st.x, st.y + 4.5);
    });
  }

  // 8. Chrono-Bells (Level 3 — dashed circuit lines + crisp white-outlined golden bells)
  if (d.bells) {
    ctx.save();
    ctx.strokeStyle = d.bells.solved ? 'rgba(94, 234, 212, 0.5)' : 'rgba(148, 163, 184, 0.34)';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([7, 9]);
    ctx.beginPath();
    d.bells.items.forEach((b, idx) => {
      if (idx === 0) ctx.moveTo(b.x, b.y);
      else ctx.lineTo(b.x, b.y);
    });
    ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    d.bells.items.forEach(b => {
      const lit = d.bells.solved || b.rung;
      ctx.save();
      ctx.translate(b.x, b.y);

      if (lit) {
        const bGlow = ctx.createRadialGradient(0, 0, 3, 0, 0, 28);
        bGlow.addColorStop(0, 'rgba(250, 204, 21, 0.45)');
        bGlow.addColorStop(1, 'rgba(250, 204, 21, 0)');
        ctx.fillStyle = bGlow;
        ctx.beginPath();
        ctx.arc(0, 0, 28, 0, Math.PI * 2);
        ctx.fill();
      }

      // Spherical orange/amber clapper under the bell
      ctx.fillStyle = '#ea580c';
      ctx.beginPath();
      ctx.arc(0, 11.5, 4.0, 0, Math.PI * 2);
      ctx.fill();

      // Golden bell dome silhouette with bold white outline
      ctx.fillStyle = lit ? '#fde047' : '#facc15';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.2;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.bezierCurveTo(-10, -14, -12, -2, -13, 6);
      ctx.lineTo(-16, 10.5);
      ctx.lineTo(16, 10.5);
      ctx.lineTo(13, 6);
      ctx.bezierCurveTo(12, -2, 10, -14, 0, -14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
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

  // 10. Timbre Altars & Light Prisms (Level 4)
  d.altars.forEach(alt => {
    const sp = SPHERES[alt.reqSphere] || SPHERES[0];
    const hits = alt.active ? (alt.maxHits || 3) : (alt.hits || 0);
    const maxH = alt.maxHits || 3;
    const fill = alt.active ? '#4ade80' : (alt.reqSphere === 0 ? '#a855f7' : sp.color);
    const aura = alt.active ? 'rgba(74, 222, 128, 0.28)' : 'rgba(168, 85, 247, 0.24)';
    drawPentagonGem(alt.x, alt.y, 15, fill, aura, hits, maxH);
  });

  if (d.prisms) {
    const pr = d.prisms;
    const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]];

    // Compute live prism laser path based on current mirror rotations
    const beamPts = [{ x: pr.source.x, y: pr.source.y }];
    if (pr.mirrors.length > 0) {
      const m0 = pr.mirrors[0];
      beamPts.push({ x: m0.x, y: m0.y });
      if (m0.dir === m0.targetDir && pr.mirrors.length > 1) {
        const m1 = pr.mirrors[1];
        beamPts.push({ x: m1.x, y: m1.y });
        if (m1.dir === m1.targetDir) {
          beamPts.push({ x: pr.target.x, y: pr.target.y });
        } else {
          const [dx, dy] = dirs[m1.dir];
          beamPts.push({ x: m1.x + dx * 190, y: m1.y + dy * 190 });
        }
      } else {
        const [dx, dy] = dirs[m0.dir];
        beamPts.push({ x: m0.x + dx * 190, y: m0.y + dy * 190 });
      }
    }

    // Target receiving monolith at pr.target
    const tx = pr.target.x;
    const ty = pr.target.y;
    const tAccent = pr.solved ? '#67e8f9' : '#475569';
    ctx.strokeStyle = tAccent;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(tx, ty + 4, 28, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = pr.solved ? '#1b2d45' : '#0f172a';
    ctx.beginPath();
    ctx.moveTo(tx - 10, ty + 8);
    ctx.lineTo(tx - 12, ty - 26);
    ctx.lineTo(tx, ty - 48);
    ctx.lineTo(tx + 12, ty - 26);
    ctx.lineTo(tx + 10, ty + 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = pr.solved ? '#fef08a' : '#334155';
    ctx.beginPath();
    ctx.moveTo(tx, ty - 33);
    ctx.lineTo(tx + 5.5, ty - 22);
    ctx.lineTo(tx, ty - 11);
    ctx.lineTo(tx - 5.5, ty - 22);
    ctx.closePath();
    ctx.fill();

    // Glowing double-layer cyan-white laser beam
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = pr.solved ? 'rgba(103, 232, 249, 0.85)' : 'rgba(56, 189, 248, 0.72)';
    ctx.lineWidth = pr.solved ? 11 : 9;
    ctx.beginPath();
    beamPts.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    beamPts.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
    ctx.stroke();
    ctx.restore();

    // Circular cyan-ring beam source emitter
    ctx.fillStyle = '#0b1626';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(pr.source.x, pr.source.y, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(pr.source.x, pr.source.y, 6.5, 0, Math.PI * 2);
    ctx.fill();

    // Triangular cyan-outlined mirror prisms
    pr.mirrors.forEach(m => {
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate((m.dir * Math.PI) / 2);

      ctx.fillStyle = '#0b1626';
      ctx.strokeStyle = m.dir === m.targetDir ? '#67e8f9' : '#38bdf8';
      ctx.lineWidth = 2.6;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(15, 0);
      ctx.lineTo(-11, -13);
      ctx.lineTo(-11, 13);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Subtle glowing amber focal dot inside the prism tip
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(7, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  // 11. Cosmic Cats (stylized pastel cats — curled sleeping pose + animated strolling pose)
  d.cats.forEach(cat => {
    const pal = cat.palette || { fur: '#f5d0fe', shade: '#e9d5ff', shadow: 'rgba(139, 92, 246, 0.30)' };
    const facing = cat.facing || -1;

    ctx.save();
    ctx.translate(cat.x, cat.y);

    // Soft elliptical shadow cushion under the cat
    ctx.fillStyle = pal.shadow;
    ctx.beginPath();
    ctx.ellipse(0, 4, 19, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.scale(facing, 1);

    if (!cat.moving) {
      // Curled sleeping/resting loaf pose matching reference
      const breath = 1 + Math.sin(state.time * 2.4 + cat.walkPhase) * 0.025;
      ctx.scale(breath, 2 - breath);

      // Curled tail wrapping along back/side
      const tailWag = Math.sin(state.time * 2.0 + cat.walkPhase) * 1.2;
      ctx.strokeStyle = pal.fur;
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-8, 4);
      ctx.quadraticCurveTo(-15, 7 + tailWag * 0.4, -13, 0 + tailWag);
      ctx.stroke();

      // Plump curled body
      ctx.fillStyle = pal.fur;
      ctx.beginPath();
      ctx.ellipse(-1, 0, 12.5, 8.5, -0.08, 0, Math.PI * 2);
      ctx.fill();

      // Cozy tucked head on the front side
      ctx.beginPath();
      ctx.ellipse(8.5, -3.5, 6.2, 5.6, 0.12, 0, Math.PI * 2);
      ctx.fill();

      // Two crisp pointed cat ears
      ctx.beginPath();
      ctx.moveTo(4.2, -7.2);
      ctx.lineTo(6.2, -14.2);
      ctx.lineTo(9.4, -8.2);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(9.0, -7.6);
      ctx.lineTo(12.2, -14.0);
      ctx.lineTo(13.6, -6.5);
      ctx.closePath();
      ctx.fill();
    } else {
      // Animated walking pose with bobbing body, swaying tail & swinging paws
      const step = Math.sin(cat.walkPhase);
      const bob = Math.abs(step) * 1.6;
      ctx.translate(0, -bob);

      // Animated legs
      ctx.strokeStyle = pal.shade;
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      [
        { x: -6, swing: step * 3.5 },
        { x: -2, swing: -step * 3.5 },
        { x: 4, swing: -step * 3.5 },
        { x: 7, swing: step * 3.5 }
      ].forEach(leg => {
        ctx.beginPath();
        ctx.moveTo(leg.x, 2);
        ctx.lineTo(leg.x + leg.swing, 7.5);
        ctx.stroke();
      });

      // Swaying raised tail
      ctx.strokeStyle = pal.fur;
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(-10, -1);
      ctx.quadraticCurveTo(-16, -7 + step * 2.5, -13, -12 + step * 2);
      ctx.stroke();

      // Sleek body
      ctx.fillStyle = pal.fur;
      ctx.beginPath();
      ctx.ellipse(-1, -1, 10.5, 6.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Raised head
      ctx.beginPath();
      ctx.arc(9.5, -5.5, 5.6, 0, Math.PI * 2);
      ctx.fill();

      // Two pointed ears
      ctx.beginPath();
      ctx.moveTo(5.8, -9.2);
      ctx.lineTo(7.4, -15.5);
      ctx.lineTo(10.2, -10.2);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(9.8, -9.6);
      ctx.lineTo(12.4, -15.2);
      ctx.lineTo(13.8, -8.5);
      ctx.closePath();
      ctx.fill();

      // Tiny happy eye dot while trotting
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(11.8, -5.8, 1.0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Floating Z when resting (or 💕 when woken/purred)
    const floatY = Math.sin(state.time * 2.5 + cat.walkPhase) * 2.2;
    ctx.textAlign = 'center';
    if (cat.purred) {
      ctx.font = '11px sans-serif';
      ctx.fillText('💕', facing * 9, -20 + floatY);
    } else if (!cat.moving) {
      ctx.fillStyle = pal.fur;
      ctx.font = '700 11px sans-serif';
      ctx.fillText('Z', facing * 9, -19 + floatY);
    }

    ctx.restore();
  });

  // 12. Wild Sparks
  d.sparks.forEach(sk => {
    if (state.tamedSparks.has(sk.id)) return;
    const info = ALL_SPARKS[sk.id];
    const bob = Math.sin(state.time * 4 + sk.id) * 6;
    const glow = ctx.createRadialGradient(sk.x, sk.y + bob, 2, sk.x, sk.y + bob, 22);
    glow.addColorStop(0, info.color);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sk.x, sk.y + bob, 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(sk.x, sk.y + bob, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`✨ ${info.name}`, sk.x, sk.y - 18 + bob);
  });

  // 13. BOSSES (Levels 1-5)
  if (d.bosses) {
    d.bosses.forEach(boss => {
      if (boss.defeated) return;
      const sp = SPHERES[boss.reqSphere] || SPHERES[0];
      const r = boss.radius || 54;

      boss.shockwaves.forEach(sw => {
        ctx.save();
        ctx.globalAlpha = 0.78;
        ctx.strokeStyle = boss.color1 || '#f472b6';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(boss.x, boss.y, sw.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });

      const coreGrad = ctx.createRadialGradient(boss.x, boss.y, Math.max(6, r * 0.2), boss.x, boss.y, r + 4);
      coreGrad.addColorStop(0, boss.hitFlash > 0 ? '#ffffff' : (boss.color1 || '#f472b6'));
      coreGrad.addColorStop(1, boss.color2 || '#4c1d95');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(boss.x, boss.y, r + Math.sin(state.time * 4) * 3, 0, Math.PI * 2);
      ctx.fill();

      if (boss.usesShield && boss.shieldActive) {
        ctx.strokeStyle = sp.color;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(boss.x, boss.y, r + 22, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (boss.usesShield) {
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

      ctx.fillStyle = '#fde047';
      ctx.font = '800 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${boss.name} (${boss.hp}/${boss.maxHp})`, boss.x, boss.y - r - 16);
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
    if (!info) return;
    const ang = state.time * 2.5 + orbitIdx * 1.1;
    const sx = state.player.x + Math.cos(ang) * 34;
    const sy = state.player.y + Math.sin(ang) * 26 - 8;
    ctx.fillStyle = info.color;
    ctx.beginPath();
    ctx.arc(sx, sy, 6.5, 0, Math.PI * 2);
    ctx.fill();
    orbitIdx++;
  });

  // Helper to draw unlocked Ether Spheres orbiting in front or behind the player
  const ownedEthers = Array.from(state.unlockedSpheres).sort((a, b) => a - b);
  function drawOrbitingEthers(frontHalf) {
    if (ownedEthers.length === 0) return;
    ownedEthers.forEach((id, idx) => {
      const sp = SPHERES[id];
      if (!sp) return;
      const orbitAng = state.time * 2.1 + (idx / ownedEthers.length) * Math.PI * 2;
      const isFront = Math.sin(orbitAng) >= 0;
      if (isFront !== frontHalf) return;

      const isActive = state.sphereIdx === id;
      const ex = state.player.x + Math.cos(orbitAng) * 29;
      const ey = state.player.y - 4 + Math.sin(orbitAng) * 19;
      const glowR = isActive ? 20 : 15;
      const coreR = isActive ? 5.2 : 4.0;

      const glow = ctx.createRadialGradient(ex, ey, 1.5, ex, ey, glowR);
      glow.addColorStop(0, '#ffffff');
      glow.addColorStop(0.28, sp.color);
      glow.addColorStop(0.65, sp.glow);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(ex, ey, glowR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex, ey, coreR, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Draw Ethers passing behind the character first
  drawOrbitingEthers(false);

  // 16. Player Character (clean triangular cloak + dark shadow + luminous round head + eyes + instrument)
  const p = state.player;
  const race = RACES[state.raceIdx];
  const ang = p.facingAngle;
  const fx = Math.cos(ang);
  const fy = Math.sin(ang);
  const pxSide = -fy;
  const pySide = fx;

  // Crisp dark elliptical ground shadow beneath the cloak
  ctx.fillStyle = 'rgba(10, 18, 28, 0.78)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 10.5, 13.5, 5.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Clean triangular / A-frame cloak (cobalt blue for Traveler, themed per hero race)
  const cloakColors = ['#1d4ed8', '#10b981', '#7c3aed', '#d97706'];
  ctx.fillStyle = cloakColors[state.raceIdx] || race.body;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - 8);
  ctx.lineTo(p.x + 15.5, p.y + 8.5);
  ctx.lineTo(p.x - 15.5, p.y + 8.5);
  ctx.closePath();
  ctx.fill();

  // Round luminous head sitting cleanly on top of the cloak
  const headX = p.x + fx * 1.1;
  const headY = p.y - 11 + fy * 0.9;
  ctx.fillStyle = '#e2effc';
  ctx.beginPath();
  ctx.arc(headX, headY, 9.5, 0, Math.PI * 2);
  ctx.fill();

  // Keep cute directional eyes on the head
  if (fy > -0.68) {
    const eyeAlpha = Math.min(1, (fy + 0.68) * 2.2);
    ctx.save();
    ctx.fillStyle = '#0f172a';
    ctx.globalAlpha = eyeAlpha;
    const eyeCenterX = headX + fx * 4.2;
    const eyeCenterY = headY + fy * 3.2;
    ctx.beginPath();
    ctx.arc(eyeCenterX + pxSide * 2.8, eyeCenterY + pySide * 2.0, 1.4, 0, Math.PI * 2);
    ctx.arc(eyeCenterX - pxSide * 2.8, eyeCenterY - pySide * 2.0, 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Instrument unique to each character race (violin, harp, guitar, flute)
  drawPlayerInstrument(ctx, race.instrument, p, ang);

  // Draw Ethers passing in front of the character
  drawOrbitingEthers(true);

  ctx.restore();

  // Top-right Live Mini-Radar
  drawRadar(ctx);
}
