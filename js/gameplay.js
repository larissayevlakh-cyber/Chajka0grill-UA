import { NEUTRAL_SPHERE, SPHERES, RACES, ALL_SPARKS, FRET_NOTES } from './config.js';
import { state, input, viewport } from './state.js';
import { initAudio, playTone, playInstrumentNote, playChordSound, playFanfare, playPurr, playDiamondPickup } from './audio.js';
import { showToast, updateHeartsUI, updateBossUI, updateSparksCountUI, updateDiamondsUI, updateFretboardUI, updateSphereButton, triggerPouchPop } from './ui.js';
import { LEVELS_META, buildLevel, spawnBossNoteOrbs } from './levels.js';

export function spawnParticles(x, y, color, count = 14) {
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 40 + Math.random() * 130;
    state.particles.push({
      x, y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      life: 0.55 + Math.random() * 0.4,
      maxLife: 0.95,
      color,
      r: 2.5 + Math.random() * 3
    });
  }
}

export function triggerShootingStar() {
  state.shootingStar = {
    x: viewport.width * 0.15,
    y: viewport.height * 0.12,
    vx: viewport.width * 0.14,
    vy: viewport.height * 0.05,
    life: 6.5
  };
}

export function triggerDash() {
  if (!state.started) return;
  initAudio();
  const p = state.player;
  if (p.dashCooldown > 0) return;

  const forward = (input.up ? 1 : 0) - (input.down ? 1 : 0);
  const strafe = (input.right ? 1 : 0) - (input.left ? 1 : 0);

  if (input.pointerActive) {
    const pdx = input.pointerX - viewport.width / 2;
    const pdy = input.pointerY - viewport.height / 2;
    const ang = Math.hypot(pdx, pdy) >= 10 ? Math.atan2(pdy, pdx) : p.facingAngle;
    const fx = Math.cos(ang);
    const fy = Math.sin(ang);
    if (forward !== 0 || strafe !== 0) {
      const dx = fx * forward - fy * strafe;
      const dy = fy * forward + fx * strafe;
      const len = Math.hypot(dx, dy) || 1;
      p.dashDirX = dx / len;
      p.dashDirY = dy / len;
    } else {
      p.dashDirX = fx;
      p.dashDirY = fy;
    }
  } else if (forward !== 0 || strafe !== 0) {
    const dx = strafe;
    const dy = -forward;
    const len = Math.hypot(dx, dy);
    p.dashDirX = dx / len;
    p.dashDirY = dy / len;
  } else {
    p.dashDirX = Math.cos(p.facingAngle);
    p.dashDirY = Math.sin(p.facingAngle);
  }

  p.dashTimer = 0.22;
  p.dashCooldown = 1.05;
  playTone(620, 0.18, 'sine', 0.09);
  spawnParticles(p.x, p.y, '#34d399', 10);
}

export function checkPortalUnlock() {
  const d = state.levelData;
  if (!d) return;
  const allBridgesOpen = d.bridges.every(b => b.open);
  const bossClear = !d.bosses || d.bosses.every(b => b.defeated);
  d.portal.active = allBridgesOpen && bossClear;
}

export function triggerChord() {
  if (!state.started) return;
  initAudio();
  const p = state.player;
  const race = RACES[state.raceIdx];
  const sp = SPHERES[state.sphereIdx] || NEUTRAL_SPHERE;
  const d = state.levelData;

  playChordSound(state.sphereIdx, state.tamedSparks.size, race.instrument);
  state.waves.push({
    x: p.x,
    y: p.y,
    r: 14,
    maxR: race.chordR,
    color: sp.color,
    alpha: 0.92
  });

  // 1. Catch Shooting Star if active
  if (state.shootingStar) {
    state.shootingStar = null;
    p.speedBoost = 8;
    spawnParticles(p.x, p.y, '#fde047', 24);
    playFanfare();
    showToast('🌠 Зоряний пил зібрано! Прискорення на 8 секунд!');
  }

  // 2. Wake Sleeping Cosmic Cats
  d.cats.forEach(cat => {
    if (Math.hypot(p.x - cat.x, p.y - cat.y) < race.chordR + 25) {
      playPurr();
      spawnParticles(cat.x, cat.y - 12, '#f472b6', 16);
      if (!cat.purred) {
        cat.purred = true;
        cat.moving = true;
        cat.waitTimer = 0;
        state.hp = Math.min(state.maxHp, state.hp + 1);
        updateHeartsUI();
        showToast('🐱 Котик замуркотів і відновив +1 🌸 Гармонії!');
      } else {
        showToast('🐱 Мур-р-р! Котик радіє твоїй музиці!');
      }
    }
  });

  // 3. Tame Sparks
  d.sparks.forEach(sk => {
    if (!state.tamedSparks.has(sk.id) && Math.hypot(p.x - sk.x, p.y - sk.y) < race.chordR + 30) {
      state.tamedSparks.add(sk.id);
      const info = ALL_SPARKS[sk.id];
      updateSparksCountUI();
      spawnParticles(sk.x, sk.y, info.color, 26);
      playFanfare();
      showToast(`✨ Приручено Іскру ${info.name} (${info.voice})!`);
    }
  });

  // 4. Awaken Monoliths
  d.monoliths.forEach(m => {
    if (!m.active && Math.hypot(p.x - m.x, p.y - m.y) < race.chordR + 30) {
      m.active = true;
      m.opensBridge.forEach(bIdx => { if (d.bridges[bIdx]) d.bridges[bIdx].open = true; });
      spawnParticles(m.x, m.y, '#38bdf8', 24);
      playFanfare();
      showToast('🗿 Моноліт пробуджено! Зоряний міст відкрито!');
    }
  });

  // 5. Resonance Crystals (Level 2 — require 3 chord hits to open bridge)
  d.crystals.forEach(cr => {
    if ((cr.cooldown || 0) <= 0 && Math.hypot(p.x - cr.x, p.y - cr.y) < race.chordR + 20) {
      cr.cooldown = 0.25;
      const maxH = cr.maxHits || 3;
      if ((cr.hits || 0) < maxH) {
        cr.hits = (cr.hits || 0) + 1;
        state.waves.push({ x: cr.x, y: cr.y, r: 10, maxR: 150 + cr.hits * 30, color: '#e879f9', alpha: 0.92 });
        playTone(587.33 + cr.hits * 110, 0.45, 'sine', 0.14);
        spawnParticles(cr.x, cr.y, '#e879f9', 14);
        if (cr.hits >= maxH) {
          (cr.opensBridge || [0, 1]).forEach(bIdx => {
            if (d.bridges[bIdx]) d.bridges[bIdx].open = true;
          });
          playFanfare();
          showToast('💎 Кристал заряджено (3/3)! Зоряний міст відкрито!');
        } else {
          showToast(`💎 Кристал заряджається: ${cr.hits}/${maxH} — вдар АКОРДОМ ще!`);
        }
      } else {
        state.waves.push({ x: cr.x, y: cr.y, r: 10, maxR: 230, color: '#4ade80', alpha: 0.85 });
        playTone(880, 0.5, 'sine', 0.12);
      }
    }
  });

  // 6. Melodic Totems (Level 2)
  if (d.totems && !d.totems.solved) {
    d.totems.stones.forEach((st, sIdx) => {
      if (Math.hypot(p.x - st.x, p.y - st.y) < 75) {
        st.lit = 0.8;
        playTone(st.freq, 0.5, 'triangle', 0.16);
        const expected = d.totems.sequence[d.totems.progress];
        if (sIdx === expected) {
          d.totems.progress++;
          if (d.totems.progress >= d.totems.sequence.length) {
            d.totems.solved = true;
            d.totems.opensBridge.forEach(b => d.bridges[b].open = true);
            playFanfare();
            showToast('🎵 Мелодійні Тотеми розгадано! Шлях відкрито!');
          } else {
            showToast(`🎵 Вірно! Нота ${d.totems.progress}/${d.totems.sequence.length} (Порядок: I → III → II)`);
          }
        } else {
          d.totems.progress = 0;
          playTone(150, 0.35, 'sawtooth', 0.12);
          showToast('❌ Не та нота! Повтори порядок тотемів: I → III → II');
        }
      }
    });
  }

  // 7. Chrono-Bells (Level 3)
  if (d.bells && !d.bells.solved) {
    d.bells.items.forEach(bell => {
      if (Math.hypot(p.x - bell.x, p.y - bell.y) < 75) {
        if (d.bells.timer <= 0) {
          d.bells.timer = d.bells.maxTime;
          d.bells.items.forEach(b => b.rung = false);
        }
        if (!bell.rung) {
          bell.rung = true;
          playTone(784, 0.55, 'sine', 0.16);
          spawnParticles(bell.x, bell.y, '#2dd4bf', 18);
          const left = d.bells.items.filter(b => !b.rung).length;
          if (left === 0) {
            d.bells.solved = true;
            d.bells.opensBridge.forEach(b => d.bridges[b].open = true);
            playFanfare();
            showToast('🔔 Усі Хроно-Дзвони задзвеніли вчасно! Міст відкрито!');
          } else {
            showToast(`🔔 Дзвін активовано! Залишилось дзвонів: ${left}`);
          }
        }
      }
    });
  }

  // 8. Disperse Shadow Wanderers (Level 3)
  d.shadows.forEach(sh => {
    if (sh.stunned <= 0 && Math.hypot(p.x - sh.x, p.y - sh.y) < race.chordR + 25) {
      sh.stunned = 6.5;
      spawnParticles(sh.x, sh.y, '#94a3b8', 20);
      playTone(587.33, 0.4, 'sine', 0.13);
      showToast('👻 Тіньового Блукача розсіяно музикою!');
    }
  });

  // 9. Timbre Altars (Level 4 — require 3 chord hits per altar)
  d.altars.forEach(alt => {
    if (!alt.active && (alt.cooldown || 0) <= 0 && Math.hypot(p.x - alt.x, p.y - alt.y) < 85) {
      if (state.sphereIdx === alt.reqSphere) {
        alt.cooldown = 0.25;
        const maxH = alt.maxHits || 3;
        alt.hits = (alt.hits || 0) + 1;
        playTone(523.25 + alt.hits * 95, 0.45, 'triangle', 0.14);
        if (alt.hits >= maxH) {
          alt.active = true;
          spawnParticles(alt.x, alt.y, SPHERES[alt.reqSphere].color, 24);
          playFanfare();
          if (d.altars.every(a => a.active)) {
            alt.opensBridge.forEach(b => d.bridges[b].open = true);
            showToast('🎚️ Обидва Алтарі Сфер резонують! Міст відкрито!');
          } else {
            showToast(`🎚️ Алтар ${SPHERES[alt.reqSphere].full} активовано (3/3)!`);
          }
        } else {
          spawnParticles(alt.x, alt.y, '#c084fc', 12);
          showToast(`🎚️ Алтар заряджається: ${alt.hits}/${maxH} — вдар АКОРДОМ ще!`);
        }
      } else {
        playTone(165, 0.3, 'sawtooth', 0.11);
        showToast(`🎚️ Потрібен Ефір: ${SPHERES[alt.reqSphere].full}! Зміни його кнопкою «Ефір» (Q/E).`);
      }
    }
  });

  // 10. Resonance Prisms (Level 4)
  if (d.prisms && !d.prisms.solved) {
    let rotated = false;
    d.prisms.mirrors.forEach(m => {
      if (Math.hypot(p.x - m.x, p.y - m.y) < 75) {
        m.dir = (m.dir + 1) % 4;
        rotated = true;
        playTone(660 + m.dir * 80, 0.3, 'triangle', 0.14);
        spawnParticles(m.x, m.y, '#fbbf24', 14);
      }
    });
    if (rotated) {
      if (d.prisms.mirrors.every(m => m.dir === m.targetDir)) {
        d.prisms.solved = true;
        d.prisms.opensBridge.forEach(b => d.bridges[b].open = true);
        playFanfare();
        showToast('💠 Промінь Призм досяг Моноліту! Міст відкрито!');
      } else {
        showToast('💠 Призму повернуто! Вирівняй промінь горизонтально (→ →).');
      }
    }
  }

  // 11. BOSS BATTLES (Levels 1-5)
  if (d.bosses) {
    d.bosses.forEach(boss => {
      if (boss.defeated) return;
      if (boss.usesShield && boss.shieldActive) {
        let brokeOrb = false;
        boss.noteOrbs.forEach(orb => {
          if (!orb.alive) return;
          const ox = boss.x + Math.cos(orb.angle) * 125;
          const oy = boss.y + Math.sin(orb.angle) * 125;
          if (Math.hypot(p.x - ox, p.y - oy) < race.chordR + 28) {
            if (state.sphereIdx === boss.reqSphere) {
              orb.alive = false;
              brokeOrb = true;
              spawnParticles(ox, oy, SPHERES[boss.reqSphere].color, 22);
              playTone(784, 0.45, 'triangle', 0.16);
            } else {
              playTone(155, 0.3, 'sawtooth', 0.12);
              showToast(`🔮 Зміни Сферу на ${SPHERES[boss.reqSphere].full}, щоб розбити Ноту!`);
            }
          }
        });
        if (brokeOrb && boss.noteOrbs.every(o => !o.alive)) {
          boss.shieldActive = false;
          playFanfare();
          showToast(`💥 Щит ${boss.name} впав! Підійди та вдар АКОРДОМ по Ядру!`);
          updateBossUI();
        }
      } else {
        // Shield is down (or shieldless boss) — hit Boss Core!
        if (Math.hypot(p.x - boss.x, p.y - boss.y) < race.chordR + boss.radius + 4) {
          boss.hp = Math.max(0, boss.hp - 1);
          boss.hitFlash = 0.4;
          spawnParticles(boss.x, boss.y, boss.color1 || '#f472b6', 32);
          playTone(523.25, 0.5, 'triangle', 0.18);
          if (boss.hp <= 0) {
            boss.defeated = true;
            playFanfare();
            spawnParticles(boss.x, boss.y, '#fde047', 65);
            if (!d.notes) d.notes = [];
            const candidates = [boss.dropNote, 2, 3, 4, 5, 6, 7, 8].filter(n => n != null);
            const dropNum = candidates.find(n => !state.unlockedNotes.has(n) && !d.notes.some(dn => dn.num === n));
            if (dropNum) {
              d.notes.push({ num: dropNum, x: boss.x, y: boss.y, phase: dropNum * 1.3 });
              const fn = FRET_NOTES.find(f => f.num === dropNum);
              showToast(`🏆 ${boss.name} переможений! Випала нота ${fn ? `${fn.num} (${fn.note})` : dropNum} — підбери її!`);
            } else {
              state.diamonds += 3;
              updateDiamondsUI();
              triggerPouchPop();
              showToast(`🏆 ${boss.name} переможений! (+3 💎)`);
            }
          } else if (boss.usesShield) {
            // Advance phase & cycle required sphere only across unlocked Ethers
            boss.phase = boss.hp <= 3 ? 3 : (boss.hp <= 6 ? 2 : 1);
            const ownedSpheres = Array.from(state.unlockedSpheres).sort((a, b) => a - b);
            if (ownedSpheres.length > 0) {
              const curPos = ownedSpheres.indexOf(boss.reqSphere);
              boss.reqSphere = ownedSpheres[(curPos + 1) % ownedSpheres.length];
            } else {
              boss.reqSphere = 0;
            }
            spawnBossNoteOrbs(boss);
            showToast(`🔮 Нова фаза боса! Налаштуй сферу: ${SPHERES[boss.reqSphere].full}`);
          } else {
            showToast(`⚔️ ${boss.name}: залишилось ${boss.hp}/${boss.maxHp} HP!`);
          }
          updateBossUI();
        }
      }
    });
  }

  checkPortalUnlock();
}

export function isPointWalkable(x, y) {
  const d = state.levelData;
  if (!d) return true;
  for (const isl of d.islands) {
    const dx = (x - isl.x) / (isl.rx - 14);
    const dy = (y - isl.y) / (isl.ry - 14);
    if (dx * dx + dy * dy <= 1) return true;
  }
  for (const br of d.bridges) {
    if (!br.open) continue;
    const a = d.islands[br.from];
    const b = d.islands[br.to];
    // Distance from point to segment AB
    const abx = b.x - a.x, aby = b.y - a.y;
    const len2 = abx * abx + aby * aby;
    const t = Math.max(0, Math.min(1, ((x - a.x) * abx + (y - a.y) * aby) / len2));
    const px = a.x + t * abx;
    const py = a.y + t * aby;
    if (Math.hypot(x - px, y - py) <= 34) return true;
  }
  return false;
}

export function update(dt) {
  state.time += dt;

  // Shooting star timer
  state.starTimer -= dt;
  if (state.starTimer <= 0 && !state.shootingStar) {
    state.starTimer = 22 + Math.random() * 14;
    if (state.started) triggerShootingStar();
  }
  if (state.shootingStar) {
    state.shootingStar.x += state.shootingStar.vx * dt;
    state.shootingStar.y += state.shootingStar.vy * dt;
    state.shootingStar.life -= dt;
    if (state.shootingStar.life <= 0) state.shootingStar = null;
  }

  // Update waves & particles
  state.waves.forEach(w => {
    w.r += 340 * dt;
    w.alpha = Math.max(0, 1 - w.r / w.maxR);
  });
  state.waves = state.waves.filter(w => w.r < w.maxR);

  state.particles.forEach(pt => {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt;
  });
  state.particles = state.particles.filter(pt => pt.life > 0);

  if (!state.started || !state.levelData) return;

  const p = state.player;
  const d = state.levelData;
  const race = RACES[state.raceIdx];

  if (p.dashCooldown > 0) p.dashCooldown -= dt;
  if (p.dashTimer > 0) p.dashTimer -= dt;
  if (p.invuln > 0) p.invuln -= dt;
  if (p.speedBoost > 0) p.speedBoost -= dt;

  // Smoothly face mouse cursor on PC
  if (input.pointerActive) {
    const pdx = input.pointerX - viewport.width / 2;
    const pdy = input.pointerY - viewport.height / 2;
    if (Math.hypot(pdx, pdy) >= 10) {
      p.targetFacingAngle = Math.atan2(pdy, pdx);
    }
  }

  const forward = (input.up ? 1 : 0) - (input.down ? 1 : 0);
  const strafe = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let mx = 0;
  let my = 0;
  let len = 0;

  if (forward !== 0 || strafe !== 0) {
    if (input.pointerActive) {
      // Mouse-steered movement: W/Up moves forward toward cursor, A/D strafes, S/Down backs up
      const fx = Math.cos(p.targetFacingAngle);
      const fy = Math.sin(p.targetFacingAngle);
      mx = fx * forward - fy * strafe;
      my = fy * forward + fx * strafe;
    } else {
      // Standard screen-aligned movement (mobile D-pad or keyboard-only)
      mx = strafe;
      my = -forward;
    }
    len = Math.hypot(mx, my);
    if (len > 0) {
      mx /= len;
      my /= len;
    }
  } else if (input.pointerDown && (performance.now() - input.pointerDownAt) > 160) {
    // Hold LMB on PC to also walk smoothly toward the cursor
    const pdx = input.pointerX - viewport.width / 2;
    const pdy = input.pointerY - viewport.height / 2;
    const pdist = Math.hypot(pdx, pdy);
    if (pdist > 24) {
      mx = pdx / pdist;
      my = pdy / pdist;
      len = 1;
    }
  }

  if (!input.pointerActive && len > 0) {
    p.targetFacingAngle = Math.atan2(my, mx);
  }
  const angleDiff = Math.atan2(
    Math.sin(p.targetFacingAngle - p.facingAngle),
    Math.cos(p.targetFacingAngle - p.facingAngle)
  );
  p.facingAngle += angleDiff * Math.min(1, dt * 16);

  // If dashing from a standstill, dash in the facing direction
  if (len === 0 && p.dashTimer > 0) {
    mx = p.dashDirX;
    my = p.dashDirY;
  }

  const mult = (p.dashTimer > 0 ? 2.5 : 1) * (p.speedBoost > 0 ? 1.38 : 1);
  const spd = race.speed * mult;

  const nx = p.x + mx * spd * dt;
  const ny = p.y + my * spd * dt;

  if (isPointWalkable(nx, p.y)) p.x = nx;
  if (isPointWalkable(p.x, ny)) p.y = ny;

  // Collect diamond currency gems on touch
  if (d.gems) {
    d.gems.forEach(gem => {
      if (!gem.collected && Math.hypot(p.x - gem.x, p.y - gem.y) < 30) {
        gem.collected = true;
        state.collectedGems.add(gem.uid);
        state.diamonds += 1;
        updateDiamondsUI();
        triggerPouchPop();
        playDiamondPickup();
        spawnParticles(gem.x, gem.y, '#fef08a', 14);
      }
    });
  }

  // Collect musical notes on touch to unlock them on the Bard Fretboard
  if (d.notes) {
    d.notes.forEach(note => {
      if (!state.unlockedNotes.has(note.num) && Math.hypot(p.x - note.x, p.y - note.y) < 32) {
        state.unlockedNotes.add(note.num);
        const fn = FRET_NOTES.find(f => f.num === note.num);
        updateFretboardUI();
        triggerPouchPop();
        if (fn) {
          playInstrumentNote(fn.freq, 0.9, race.instrument, 0.16, 0, state.sphereIdx, true);
          showToast(`🎵 Знайдено ноту ${fn.num} (${fn.note})! Тепер вона доступна на Грифі!`);
        }
        spawnParticles(note.x, note.y, '#c4b5fd', 20);
      }
    });
  }

  // Collect Ether Spheres to unlock them in inventory
  if (d.ethers) {
    d.ethers.forEach(eth => {
      if (!state.unlockedSpheres.has(eth.id) && Math.hypot(p.x - eth.x, p.y - eth.y) < 34) {
        state.unlockedSpheres.add(eth.id);
        state.sphereIdx = eth.id;
        updateSphereButton();
        triggerPouchPop();
        const sp = SPHERES[eth.id];
        playFanfare();
        spawnParticles(eth.x, eth.y, sp.color, 28);
        showToast(`✨ Знайдено ${sp.full}! Тепер у твоєму Мішочку!`);
      }
    });
  }

  if (len > 0) {
    p.stepTimer -= dt;
    if (p.stepTimer <= 0) {
      p.stepTimer = 0.34;
      playTone(145 + Math.random() * 25, 0.08, 'sine', 0.03);
    }
  }

  // Cooldowns on Crystals, Altars & Totems
  d.crystals.forEach(cr => { if (cr.cooldown > 0) cr.cooldown -= dt; });
  d.altars.forEach(alt => { if (alt.cooldown > 0) alt.cooldown -= dt; });
  if (d.totems) d.totems.stones.forEach(st => { if (st.lit > 0) st.lit -= dt; });

  // Chrono-Bells countdown
  if (d.bells && !d.bells.solved && d.bells.timer > 0) {
    d.bells.timer -= dt;
    if (d.bells.timer <= 0) {
      d.bells.timer = 0;
      d.bells.items.forEach(b => b.rung = false);
      showToast('⏳ Час вийшов! Спробуй задзвонити у Хроно-Дзвони знову.');
    }
  }

  // Cosmic Cats gentle wandering & cozy rest cycle
  if (d.cats) {
    d.cats.forEach(cat => {
      if (!cat.moving) {
        cat.waitTimer -= dt;
        if (cat.waitTimer <= 0) {
          for (let attempt = 0; attempt < 6; attempt++) {
            const ang = Math.random() * Math.PI * 2;
            const dist = 28 + Math.random() * 52;
            const tx = cat.homeX + Math.cos(ang) * dist;
            const ty = cat.homeY + Math.sin(ang) * dist;
            if (isPointWalkable(tx, ty)) {
              cat.targetX = tx;
              cat.targetY = ty;
              cat.moving = true;
              if (Math.abs(tx - cat.x) > 2) cat.facing = tx >= cat.x ? 1 : -1;
              break;
            }
          }
          if (!cat.moving) cat.waitTimer = 1.2;
        }
      } else {
        const dx = cat.targetX - cat.x;
        const dy = cat.targetY - cat.y;
        const dist = Math.hypot(dx, dy);
        const speed = cat.purred ? 44 : 28;
        if (dist < 3.5) {
          cat.x = cat.targetX;
          cat.y = cat.targetY;
          cat.moving = false;
          cat.waitTimer = cat.purred ? (1.2 + Math.random() * 1.4) : (2.2 + Math.random() * 2.0);
        } else {
          cat.x += (dx / dist) * speed * dt;
          cat.y += (dy / dist) * speed * dt;
          cat.walkPhase += dt * (cat.purred ? 11 : 8);
        }
      }
    });
  }

  // Shadow Wanderers patrol & contact check
  d.shadows.forEach(sh => {
    if (sh.stunned > 0) {
      sh.stunned -= dt;
      return;
    }
    sh.angle += dt * 1.4;
    sh.x = sh.baseX + Math.cos(sh.angle) * 55;
    sh.y = sh.baseY + Math.sin(sh.angle * 0.8) * 38;
    if (p.invuln <= 0 && p.dashTimer <= 0 && Math.hypot(p.x - sh.x, p.y - sh.y) < 30) {
      p.invuln = 1.5;
      state.hp = Math.max(1, state.hp - 1);
      updateHeartsUI();
      playTone(130, 0.35, 'sawtooth', 0.14);
      showToast('👻 Тінь торкнулася тебе! Розсій її кнопкою 🎸 АКОРД!');
    }
  });

  // Boss AI (Levels 1-5)
  if (d.bosses) {
    let nearAnyBoss = false;
    d.bosses.forEach(boss => {
      if (boss.defeated) return;
      if (boss.hitFlash > 0) boss.hitFlash -= dt;
      const distToPlayer = Math.hypot(p.x - boss.x, p.y - boss.y);
      const engageRange = (boss.maxShockR || 240) + 180;
      if (boss.usesShield || distToPlayer < 460) {
        nearAnyBoss = true;
      }

      if (boss.usesShield) {
        boss.orbitAngle += dt * (1.2 + boss.phase * 0.35);
        boss.noteOrbs.forEach((orb, idx) => {
          orb.angle = boss.orbitAngle + (idx / boss.noteOrbs.length) * Math.PI * 2;
        });
      }

      if (distToPlayer < engageRange) {
        boss.attackTimer -= dt;
        if (boss.attackTimer <= 0) {
          boss.attackTimer = boss.usesShield ? Math.max(2.1, 3.8 - boss.phase * 0.45) : 3.2;
          boss.shockwaves.push({ r: boss.radius * 0.8, maxR: boss.maxShockR || 240, hit: false });
          playTone(165, 0.45, 'sawtooth', 0.11);
        }
      } else {
        boss.attackTimer = Math.min(boss.attackTimer, 1.2);
      }

      boss.shockwaves.forEach(sw => {
        sw.r += (135 + boss.phase * 25) * dt;
        const dist = Math.hypot(p.x - boss.x, p.y - boss.y);
        if (!sw.hit && Math.abs(dist - sw.r) < 14 && p.dashTimer <= 0 && p.invuln <= 0) {
          sw.hit = true;
          p.invuln = 1.4;
          state.hp = Math.max(1, state.hp - 1);
          updateHeartsUI();
          playTone(120, 0.4, 'sawtooth', 0.15);
          showToast(`💥 Хвиля ${boss.name}! Використовуй ⚡ РИВОК, щоб перестрибнути хвилю!`);
        }
      });
      boss.shockwaves = boss.shockwaves.filter(sw => sw.r < sw.maxR);
    });
    const bossWrap = document.getElementById('boss-bar-wrap');
    if (nearAnyBoss || (bossWrap && bossWrap.classList.contains('active'))) {
      updateBossUI();
    }
  }

  // Portal transition to next level
  checkPortalUnlock();
  if (d.portal.active && Math.hypot(p.x - d.portal.x, p.y - d.portal.y) < 38) {
    if (state.levelIdx < LEVELS_META.length - 1) {
      playFanfare();
      buildLevel(state.levelIdx + 1);
    }
  }
}
