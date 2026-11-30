import { NEUTRAL_SPHERE, SPHERES, RACES, ALL_SPARKS, FRET_NOTES } from './config.js';
import { state, input } from './state.js';
import { initAudio, playTone, playInstrumentNote, playFanfare, isSoundEnabled, setSoundEnabled } from './audio.js';

let toastTimeout = null;

export function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => el.classList.remove('show'), 3600);
}

export function updateLevelBanner(idx, totalLevels) {
  document.getElementById('btn-levels').textContent = `🗺️ Рівень ${idx + 1}/${totalLevels}`;
}

export function updateBossUI() {
  const wrap = document.getElementById('boss-bar-wrap');
  const bosses = (state.levelData && state.levelData.bosses) || [];
  let activeBoss = null;
  let bestDist = Infinity;

  bosses.forEach(b => {
    if (b.defeated) return;
    const dist = Math.hypot(state.player.x - b.x, state.player.y - b.y);
    if ((b.usesShield || dist < 440) && dist < bestDist) {
      bestDist = dist;
      activeBoss = b;
    }
  });

  if (!activeBoss) {
    wrap.classList.remove('active');
    return;
  }
  wrap.classList.add('active');
  document.getElementById('boss-name').textContent = activeBoss.name;
  document.getElementById('boss-hp-fill').style.width = `${Math.max(0, (activeBoss.hp / activeBoss.maxHp) * 100)}%`;
  const hintEl = document.getElementById('boss-shield-hint');
  if (!activeBoss.usesShield) {
    hintEl.textContent = `⚔️ HP: ${activeBoss.hp}/${activeBoss.maxHp}`;
  } else {
    const sp = SPHERES[activeBoss.reqSphere];
    hintEl.textContent = activeBoss.shieldActive
      ? `Щит: ${sp.orb} ${sp.name}`
      : '💥 ЩИТ ЗНЯТО! Бий Ядро!';
  }
}

export function updateSphereButton() {
  const unlockedCount = state.unlockedSpheres.size;
  const sp = SPHERES[state.sphereIdx] || NEUTRAL_SPHERE;
  const btn = document.getElementById('btn-sphere');
  const orbEl = document.getElementById('sphere-orb');
  const nameEl = document.getElementById('sphere-name');
  const subEl = document.getElementById('sphere-sub');
  const chordLabelEl = document.getElementById('chord-label');

  if (unlockedCount === 0 || state.sphereIdx < 0) {
    btn.classList.add('locked');
    orbEl.textContent = '🔒';
    nameEl.textContent = 'НЕМАЄ';
    if (subEl) subEl.textContent = `Ефір 0/${SPHERES.length}`;
    btn.style.borderColor = '';
    btn.style.boxShadow = '';
    if (chordLabelEl) chordLabelEl.textContent = 'НОТА ДО';
    return;
  }

  btn.classList.remove('locked');
  orbEl.textContent = sp.orb;
  nameEl.textContent = sp.name;
  if (subEl) subEl.textContent = `Ефір ${unlockedCount}/${SPHERES.length}`;
  btn.style.borderColor = sp.color;
  btn.style.boxShadow = `0 0 18px ${sp.glow}`;
  if (chordLabelEl) chordLabelEl.textContent = 'АКОРД';
}

export function cycleSphere() {
  initAudio();
  const inst = RACES[state.raceIdx] ? RACES[state.raceIdx].instrument : 'guitar';
  if (state.unlockedSpheres.size === 0) {
    playInstrumentNote(261.63, 0.45, inst, 0.12, 0, -1, false);
    showToast('🔒 Ефірів ще немає! Грай нотою «До» та шукай Сфери Ефіру на островах.');
    return;
  }
  const owned = Array.from(state.unlockedSpheres).sort((a, b) => a - b);
  if (owned.length === 1) {
    state.sphereIdx = owned[0];
    updateSphereButton();
    const sp = SPHERES[state.sphereIdx];
    playInstrumentNote(sp.freqs[2], 0.45, inst, 0.12, 0, state.sphereIdx, false);
    showToast(`🔵 Поки відкрито лише ${sp.full}! Нові ефіри будуть після боса.`);
    return;
  }
  const pos = owned.indexOf(state.sphereIdx);
  state.sphereIdx = owned[(pos + 1) % owned.length];
  updateSphereButton();
  const sp = SPHERES[state.sphereIdx];
  playInstrumentNote(sp.freqs[2], 0.45, inst, 0.12, 0, state.sphereIdx, false);
  showToast(`Ефір: ${sp.full}`);
}

export function updateHeartsUI() {
  const onCount = Math.max(0, state.hp);
  const offCount = Math.max(0, state.maxHp - state.hp);
  const onHtml = '<span>🌸</span>'.repeat(onCount);
  const offHtml = '<span class="heart-off">🌸</span>'.repeat(offCount);
  document.getElementById('hearts-display').innerHTML = onHtml + offHtml;
}

export function updateSparksCountUI() {
  document.getElementById('btn-sparks').textContent = `✨ Супутники (${state.tamedSparks.size}/${ALL_SPARKS.length})`;
}

let gemPopTimer = null;
export function updateDiamondsUI() {
  const countEl = document.getElementById('diamonds-count');
  const pill = document.getElementById('gems-pill');
  if (!countEl || !pill) return;
  countEl.textContent = String(state.diamonds);
  pill.classList.remove('pop');
  void pill.offsetWidth;
  pill.classList.add('pop');
  clearTimeout(gemPopTimer);
  gemPopTimer = setTimeout(() => pill.classList.remove('pop'), 180);
}

let pouchPopTimer = null;
export function triggerPouchPop() {
  const btn = document.getElementById('btn-pouch');
  if (!btn) return;
  btn.classList.remove('pop');
  void btn.offsetWidth;
  btn.classList.add('pop');
  clearTimeout(pouchPopTimer);
  pouchPopTimer = setTimeout(() => btn.classList.remove('pop'), 200);
}

export function updateFretboardUI() {
  const count = state.unlockedNotes.size;
  const total = FRET_NOTES.length;
  const btn = document.getElementById('btn-bard');
  if (btn) btn.textContent = `🎹 Гриф (${count}/${total})`;

  const titleEl = document.getElementById('fret-title');
  if (titleEl) {
    const hasSecretNotes = [1, 3, 5, 6].every(n => state.unlockedNotes.has(n));
    titleEl.innerHTML = hasSecretNotes
      ? `🎹 Гриф (${count}/${total} • Мелодія: <b>1→5→6→3</b>)`
      : `🎹 Гриф (${count}/${total} • Ноти з босів)`;
  }

  document.querySelectorAll('#fret-keys .fret-key').forEach((keyEl, idx) => {
    const fn = FRET_NOTES[idx];
    if (!fn) return;
    const unlocked = state.unlockedNotes.has(fn.num);
    keyEl.classList.toggle('locked', !unlocked);
    keyEl.innerHTML = unlocked ? `${fn.num}<span>${fn.note}</span>` : `${fn.num}<span>🔒</span>`;
  });
}

export function initUI({ levelsMeta, onStartGame, onSelectLevel, onTriggerChord, onTriggerDash, onTriggerShootingStar }) {
  const startModal = document.getElementById('start-modal');
  const levelsModal = document.getElementById('levels-modal');
  const sparksModal = document.getElementById('sparks-modal');
  const pouchModal = document.getElementById('pouch-modal');
  const fretboard = document.getElementById('fretboard');
  const audioBtn = document.getElementById('btn-audio');

  function startGame() {
    if (state.started) return;
    initAudio();
    startModal.classList.add('hidden');
    state.started = true;
    onStartGame();
    playFanfare();
  }

  function openLevelsModal() {
    const list = document.getElementById('levels-list');
    list.innerHTML = '';
    levelsMeta.forEach((lvl, i) => {
      const item = document.createElement('div');
      item.className = 'list-item';
      item.innerHTML = `
        <div>
          <div class="title">${lvl.title}</div>
          <div class="sub">${lvl.subtitle}</div>
        </div>
        <span class="badge ${lvl.isBoss ? 'boss' : ''}">${lvl.isBoss ? '🔮 БОС' : (i === state.levelIdx ? 'Тут' : 'Перейти')}</span>
      `;
      item.addEventListener('click', () => {
        levelsModal.classList.add('hidden');
        state.hp = state.maxHp;
        updateHeartsUI();
        onSelectLevel(i);
      });
      list.appendChild(item);
    });
    sparksModal.classList.add('hidden');
    pouchModal.classList.add('hidden');
    levelsModal.classList.remove('hidden');
  }

  function openSparksModal() {
    const list = document.getElementById('sparks-list');
    list.innerHTML = '';
    ALL_SPARKS.forEach(sp => {
      const owned = state.tamedSparks.has(sp.id);
      const item = document.createElement('div');
      item.className = 'list-item';
      item.innerHTML = `
        <div>
          <div class="title" style="color:${owned ? sp.color : '#94a3b8'}">${owned ? '✨ ' + sp.name : '❓ Невідома Іскра'}</div>
          <div class="sub">${owned ? 'Голос: ' + sp.voice : 'Мешкає на Рівні ' + sp.level}</div>
        </div>
        <span class="badge">${owned ? 'Приручена' : 'Дика'}</span>
      `;
      list.appendChild(item);
    });
    levelsModal.classList.add('hidden');
    pouchModal.classList.add('hidden');
    sparksModal.classList.remove('hidden');
  }

  function openPouchModal() {
    const container = document.getElementById('pouch-content');
    const race = RACES[state.raceIdx] || RACES[0];
    container.innerHTML = '';

    // 1. Hero & Diamonds summary
    const heroSec = document.createElement('div');
    heroSec.className = 'pouch-section';
    heroSec.innerHTML = `
      <div class="pouch-section-title">
        <span>${race.icon} Герой: ${race.name} (${race.instrumentName})</span>
        <span style="color:#fef08a;">◆ ${state.diamonds} ромбиків</span>
      </div>
      <div style="font-size:11.5px;color:#94a3b8;">
        Гармонія: ${state.hp}/${state.maxHp} 🌸 • Знайдено Ефірів: ${state.unlockedSpheres.size}/${SPHERES.length} • Нот: ${state.unlockedNotes.size}/${FRET_NOTES.length}
      </div>
    `;
    container.appendChild(heroSec);

    // 2. Ether Spheres (clickable to equip when unlocked)
    const etherSec = document.createElement('div');
    etherSec.className = 'pouch-section';
    etherSec.innerHTML = `<div class="pouch-section-title"><span>✨ Сфери Ефіру</span><span>${state.unlockedSpheres.size}/${SPHERES.length}</span></div>`;
    const etherChips = document.createElement('div');
    etherChips.className = 'pouch-chips';
    SPHERES.forEach(sp => {
      const owned = state.unlockedSpheres.has(sp.id);
      const active = state.sphereIdx === sp.id;
      const chip = document.createElement('button');
      chip.className = `pouch-chip${owned ? '' : ' locked'}${active ? ' active' : ''}`;
      if (owned) {
        chip.style.borderColor = active ? '#fde047' : sp.color;
        chip.textContent = sp.full;
        chip.addEventListener('click', () => {
          state.sphereIdx = sp.id;
          updateSphereButton();
          playInstrumentNote(sp.freqs[2], 0.45, race.instrument, 0.12, 0, sp.id, false);
          openPouchModal();
        });
      } else if (sp.id === 0) {
        chip.textContent = '🔒 Інший острів';
        chip.addEventListener('click', () => showToast(`🔒 ${sp.full} можна підібрати на іншому острові!`));
      } else {
        chip.textContent = '🔒 Після боса';
        chip.addEventListener('click', () => showToast(`🔒 ${sp.full} можна буде отримати у нових рівнях після боса!`));
      }
      etherChips.appendChild(chip);
    });
    etherSec.appendChild(etherChips);
    container.appendChild(etherSec);

    // 3. Musical Notes (clickable to play unlocked notes)
    const noteSec = document.createElement('div');
    noteSec.className = 'pouch-section';
    noteSec.innerHTML = `<div class="pouch-section-title"><span>🎵 Ноти</span><span>${state.unlockedNotes.size}/${FRET_NOTES.length}</span></div>`;
    const noteChips = document.createElement('div');
    noteChips.className = 'pouch-chips';
    FRET_NOTES.forEach(fn => {
      const owned = state.unlockedNotes.has(fn.num);
      const chip = document.createElement('button');
      chip.className = `pouch-chip${owned ? '' : ' locked'}`;
      chip.textContent = owned ? `${fn.num} ${fn.note}` : `${fn.num} 🔒`;
      chip.addEventListener('click', () => {
        if (owned) {
          playInstrumentNote(fn.freq, 0.72, race.instrument, 0.14, 0, state.sphereIdx, true);
        } else {
          showToast(`🔒 Нота «${fn.note}» ще не знайдена! Перемагай босів, щоб отримати нову ноту.`);
        }
      });
      noteChips.appendChild(chip);
    });
    noteSec.appendChild(noteChips);
    container.appendChild(noteSec);

    // 4. Tamed Sparks
    const sparkSec = document.createElement('div');
    sparkSec.className = 'pouch-section';
    sparkSec.innerHTML = `<div class="pouch-section-title"><span>🌟 Іскри-Супутники</span><span>${state.tamedSparks.size}/${ALL_SPARKS.length}</span></div>`;
    const sparkChips = document.createElement('div');
    sparkChips.className = 'pouch-chips';
    ALL_SPARKS.forEach(sk => {
      const owned = state.tamedSparks.has(sk.id);
      const chip = document.createElement('span');
      chip.className = `pouch-chip${owned ? '' : ' locked'}`;
      if (owned) chip.style.borderColor = sk.color;
      chip.textContent = owned ? `✨ ${sk.name}` : `❓ Рівень ${sk.level}`;
      sparkChips.appendChild(chip);
    });
    sparkSec.appendChild(sparkChips);
    container.appendChild(sparkSec);

    levelsModal.classList.add('hidden');
    sparksModal.classList.add('hidden');
    pouchModal.classList.remove('hidden');
  }

  function toggleAudio() {
    const next = !isSoundEnabled();
    setSoundEnabled(next);
    audioBtn.textContent = next ? '🔊' : '🔇';
    if (next) initAudio();
  }

  function toggleFretboard() {
    fretboard.classList.toggle('open');
    document.getElementById('btn-bard').classList.toggle('active', fretboard.classList.contains('open'));
  }

  document.getElementById('btn-sphere').addEventListener('pointerdown', (e) => {
    e.preventDefault();
    cycleSphere();
  });

  function updateChordIcon() {
    const iconEl = document.getElementById('chord-icon');
    if (iconEl && RACES[state.raceIdx]) {
      iconEl.textContent = RACES[state.raceIdx].icon;
    }
  }
  updateChordIcon();

  // Race selection (with instant acoustic preview of that hero's instrument!)
  document.querySelectorAll('.race-card').forEach(card => {
    card.addEventListener('click', () => {
      document.querySelectorAll('.race-card').forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      state.raceIdx = Number(card.dataset.race);
      updateChordIcon();
      initAudio();
      playInstrumentNote(392.00, 0.65, RACES[state.raceIdx].instrument, 0.13);
    });
  });

  document.getElementById('btn-start-game').addEventListener('click', startGame);

  // Level Selector Modal
  document.getElementById('btn-levels').addEventListener('click', openLevelsModal);
  document.getElementById('btn-close-levels').addEventListener('click', () => {
    levelsModal.classList.add('hidden');
  });
  levelsModal.addEventListener('click', (e) => {
    if (e.target === levelsModal) levelsModal.classList.add('hidden');
  });

  // Sparks Modal
  document.getElementById('btn-sparks').addEventListener('click', openSparksModal);
  document.getElementById('btn-close-sparks').addEventListener('click', () => {
    sparksModal.classList.add('hidden');
  });
  sparksModal.addEventListener('click', (e) => {
    if (e.target === sparksModal) sparksModal.classList.add('hidden');
  });

  // Pouch (Мішочок) Modal
  document.getElementById('btn-pouch').addEventListener('click', openPouchModal);
  document.getElementById('btn-close-pouch').addEventListener('click', () => {
    pouchModal.classList.add('hidden');
  });
  pouchModal.addEventListener('click', (e) => {
    if (e.target === pouchModal) pouchModal.classList.add('hidden');
  });

  // Audio toggle
  audioBtn.addEventListener('click', toggleAudio);

  // Bard Fretboard setup
  const fretKeysEl = document.getElementById('fret-keys');
  FRET_NOTES.forEach(fn => {
    const k = document.createElement('button');
    k.className = 'fret-key';
    k.addEventListener('click', () => {
      if (!state.unlockedNotes.has(fn.num)) {
        showToast(`🔒 Нота «${fn.note}» ще не знайдена! Шукай летючі ноти на островах!`);
        return;
      }
      const sp = SPHERES[state.sphereIdx] || NEUTRAL_SPHERE;
      const inst = RACES[state.raceIdx] ? RACES[state.raceIdx].instrument : 'guitar';
      playInstrumentNote(fn.freq, 0.72, inst, 0.14, 0, state.sphereIdx, true);
      state.waves.push({ x: state.player.x, y: state.player.y, r: 10, maxR: 90, color: sp.color, alpha: 0.7 });
      state.fretSequence.push(fn.num);
      if (state.fretSequence.length > 4) state.fretSequence.shift();
      if (state.fretSequence.join('-') === '1-5-6-3') {
        state.fretSequence = [];
        onTriggerShootingStar();
        showToast('🌠 Зоряна Колискова! У небі з’явилася падаюча зірка!');
        playFanfare();
      }
    });
    fretKeysEl.appendChild(k);
  });
  updateFretboardUI();

  document.getElementById('btn-bard').addEventListener('click', toggleFretboard);
  document.getElementById('btn-close-fret').addEventListener('click', () => {
    fretboard.classList.remove('open');
    document.getElementById('btn-bard').classList.remove('active');
  });

  // Multi-touch D-Pad with smooth thumb sliding (mobile) + click/hold (PC)
  const dpadEl = document.querySelector('.dpad');
  const dirButtons = {
    up: document.getElementById('btn-up'),
    down: document.getElementById('btn-down'),
    left: document.getElementById('btn-left'),
    right: document.getElementById('btn-right')
  };
  let dpadPointerId = null;

  function setDpadDirections(up, down, left, right) {
    input.up = up;
    input.down = down;
    input.left = left;
    input.right = right;
    dirButtons.up.classList.toggle('pressed', up);
    dirButtons.down.classList.toggle('pressed', down);
    dirButtons.left.classList.toggle('pressed', left);
    dirButtons.right.classList.toggle('pressed', right);
  }

  function updateDpadFromPoint(clientX, clientY) {
    const rect = dpadEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const deadZone = rect.width * 0.1;
    if (Math.hypot(dx, dy) < deadZone) {
      setDpadDirections(false, false, false, false);
      return;
    }
    const threshold = rect.width * 0.14;
    setDpadDirections(
      dy < -threshold,
      dy > threshold,
      dx < -threshold,
      dx > threshold
    );
  }

  dpadEl.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    initAudio();
    if (e.pointerType !== 'mouse') {
      input.pointerActive = false;
    }
    dpadPointerId = e.pointerId;
    if (dpadEl.setPointerCapture) {
      try { dpadEl.setPointerCapture(e.pointerId); } catch (_) {}
    }
    updateDpadFromPoint(e.clientX, e.clientY);
  });

  dpadEl.addEventListener('pointermove', (e) => {
    if (e.pointerId !== dpadPointerId) return;
    e.preventDefault();
    updateDpadFromPoint(e.clientX, e.clientY);
  });

  const endDpad = (e) => {
    if (e.pointerId !== dpadPointerId) return;
    dpadPointerId = null;
    setDpadDirections(false, false, false, false);
  };
  dpadEl.addEventListener('pointerup', endDpad);
  dpadEl.addEventListener('pointercancel', endDpad);

  // PC Mouse aiming + quick-actions directly on the canvas (LMB click = Chord, LMB hold = Walk toward cursor, RMB = Dash)
  const canvasEl = document.getElementById('game');
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    input.pointerActive = true;
    input.pointerX = e.clientX;
    input.pointerY = e.clientY;
  });
  canvasEl.addEventListener('pointerdown', (e) => {
    if (!state.started || e.pointerType !== 'mouse') return;
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    input.pointerActive = true;
    input.pointerX = e.clientX;
    input.pointerY = e.clientY;
    if (e.button === 0) {
      input.pointerDown = true;
      input.pointerDownAt = performance.now();
      onTriggerChord();
    }
  });
  window.addEventListener('pointerup', (e) => {
    if (e.pointerType === 'mouse' && e.button === 0) {
      input.pointerDown = false;
    }
  });
  canvasEl.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    if (state.started) onTriggerDash();
  });

  // Unlock Web Audio reliably on iOS/Android first touch end as well
  window.addEventListener('touchend', initAudio, { passive: true });
  window.addEventListener('blur', () => {
    dpadPointerId = null;
    input.pointerDown = false;
    setDpadDirections(false, false, false, false);
  });

  // PC Keyboard controls (supports both physical e.code and explicit EN/UA keys: W/Ц, S/І, A/Ф, D/В)
  window.addEventListener('keydown', (e) => {
    const code = e.code;
    const k = e.key ? e.key.toLowerCase() : '';
    if (!state.started && (code === 'Enter' || code === 'Space')) {
      e.preventDefault();
      startGame();
      return;
    }
    if (code === 'Escape') {
      levelsModal.classList.add('hidden');
      sparksModal.classList.add('hidden');
      pouchModal.classList.add('hidden');
      fretboard.classList.remove('open');
      document.getElementById('btn-bard').classList.remove('active');
      return;
    }
    if (code === 'KeyW' || code === 'ArrowUp' || k === 'w' || k === 'ц') input.up = true;
    if (code === 'KeyS' || code === 'ArrowDown' || k === 's' || k === 'і') input.down = true;
    if (code === 'KeyA' || code === 'ArrowLeft' || k === 'a' || k === 'ф') input.left = true;
    if (code === 'KeyD' || code === 'ArrowRight' || k === 'd' || k === 'в') input.right = true;
    if (code === 'Space') { e.preventDefault(); onTriggerChord(); }
    if (code === 'ShiftLeft' || code === 'ShiftRight' || e.key === 'Shift') onTriggerDash();
    if (code === 'KeyQ' || code === 'KeyE' || k === 'q' || k === 'e' || k === 'й' || k === 'у') cycleSphere();
    if (code === 'KeyB' || code === 'KeyG' || k === 'b' || k === 'g' || k === 'и' || k === 'п') toggleFretboard();
    if (code === 'KeyM' || k === 'm' || k === 'ь') toggleAudio();
    if (code === 'KeyI' || k === 'i' || k === 'ш') {
      if (pouchModal.classList.contains('hidden')) openPouchModal();
      else pouchModal.classList.add('hidden');
    }
    if (code === 'KeyL' || k === 'l' || k === 'д') {
      if (levelsModal.classList.contains('hidden')) openLevelsModal();
      else levelsModal.classList.add('hidden');
    }
    if (code === 'KeyK' || k === 'k' || k === 'л') {
      if (sparksModal.classList.contains('hidden')) openSparksModal();
      else sparksModal.classList.add('hidden');
    }
    if (code.startsWith('Digit') || (k >= '1' && k <= '8')) {
      const num = code.startsWith('Digit') ? Number(code.slice(5)) : Number(k);
      if (num >= 1 && num <= 8 && fretboard.classList.contains('open')) {
        const keyBtn = document.querySelectorAll('#fret-keys .fret-key')[num - 1];
        if (keyBtn) keyBtn.click();
      }
    }
  });
  window.addEventListener('keyup', (e) => {
    const code = e.code;
    const k = e.key ? e.key.toLowerCase() : '';
    if (code === 'KeyW' || code === 'ArrowUp' || k === 'w' || k === 'ц') input.up = false;
    if (code === 'KeyS' || code === 'ArrowDown' || k === 's' || k === 'і') input.down = false;
    if (code === 'KeyA' || code === 'ArrowLeft' || k === 'a' || k === 'ф') input.left = false;
    if (code === 'KeyD' || code === 'ArrowRight' || k === 'd' || k === 'в') input.right = false;
  });

  // Instant multi-touch response on action buttons (works alongside D-pad hold)
  document.getElementById('btn-chord').addEventListener('pointerdown', (e) => {
    e.preventDefault();
    onTriggerChord();
  });
  document.getElementById('btn-dash').addEventListener('pointerdown', (e) => {
    e.preventDefault();
    onTriggerDash();
  });
}
