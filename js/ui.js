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

  let pouchTab = 'all';

  function buildHeroPreviewSVG(raceIdx) {
    const cloakColors = ['#1d4ed8', '#10b981', '#7c3aed', '#d97706'];
    const cloak = cloakColors[raceIdx] || '#1d4ed8';
    return `
      <svg width="78" height="86" viewBox="0 0 78 86" aria-hidden="true">
        <ellipse cx="39" cy="76" rx="22" ry="7" fill="rgba(10, 18, 28, 0.8)" />
        <polygon points="39,34 64,73 14,73" fill="${cloak}" />
        <circle cx="39" cy="25" r="16" fill="#e2effc" />
        <circle cx="34" cy="26" r="2.3" fill="#0f172a" />
        <circle cx="44" cy="26" r="2.3" fill="#0f172a" />
      </svg>
    `;
  }

  function openPouchModal(tab) {
    if (typeof tab === 'string') pouchTab = tab;
    const container = document.getElementById('pouch-content');
    const tabsEl = document.getElementById('pouch-tabs');
    const race = RACES[state.raceIdx] || RACES[0];
    const activeSp = SPHERES[state.sphereIdx];

    // Owned real items (no fake resources!)
    const ownedEthers = SPHERES.filter(sp => state.unlockedSpheres.has(sp.id));
    const ownedNotes = FRET_NOTES.filter(fn => state.unlockedNotes.has(fn.num));
    const ownedSparks = ALL_SPARKS.filter(sk => state.tamedSparks.has(sk.id));
    const totalPossible = SPHERES.length + FRET_NOTES.length + ALL_SPARKS.length;
    const totalOwned = ownedEthers.length + ownedNotes.length + ownedSparks.length;

    // Header category tabs
    if (tabsEl) {
      tabsEl.innerHTML = '';
      const tabDefs = [
        { id: 'all', label: 'Усе', count: totalOwned },
        { id: 'ethers', label: 'Ефіри', count: ownedEthers.length },
        { id: 'notes', label: 'Ноти', count: ownedNotes.length },
        { id: 'sparks', label: 'Супутники', count: ownedSparks.length },
        { id: 'perks', label: 'Перки', count: 0 }
      ];
      tabDefs.forEach(t => {
        const btn = document.createElement('button');
        btn.className = `pouch-tab${pouchTab === t.id ? ' active' : ''}`;
        btn.innerHTML = `<span>${t.label}</span><span class="pouch-tab-badge">${t.count}</span>`;
        btn.addEventListener('click', () => openPouchModal(t.id));
        tabsEl.appendChild(btn);
      });
    }

    container.innerHTML = '';
    const body = document.createElement('div');
    body.className = 'pouch-rpg-body';

    // LEFT PANEL: Hero Showcase + Equipped Slots + Capacity/Diamonds
    const leftPanel = document.createElement('div');
    leftPanel.className = 'pouch-hero-panel';

    const latestNote = ownedNotes[ownedNotes.length - 1] || FRET_NOTES[0];
    const firstSpark = ownedSparks[0];
    leftPanel.innerHTML = `
      <div class="pouch-hero-arena">
        <div class="pouch-equip-col">
          <div class="pouch-equip-slot${activeSp ? (activeSp.id === 1 ? ' purple' : activeSp.id === 2 ? ' gold' : '') : ' empty'}" title="Активний Ефір">
            ${activeSp ? activeSp.orb : '🔒'}<span>${activeSp ? activeSp.name : 'Ефір'}</span>
          </div>
          <div class="pouch-equip-slot purple" title="Остання відкрита нота">
            ♪<span>${latestNote.note}</span>
          </div>
          <div class="pouch-equip-slot${firstSpark ? ' green' : ' empty'}" title="Супутник-Іскра">
            ${firstSpark ? '✨' : '—'}<span>${firstSpark ? firstSpark.name : 'Іскра'}</span>
          </div>
          <div class="pouch-equip-slot green" title="Гармонія">
            🌸<span>${state.hp}/${state.maxHp}</span>
          </div>
        </div>
        <div class="pouch-hero-stage">
          ${buildHeroPreviewSVG(state.raceIdx)}
          <div class="pouch-hero-name">${race.name}</div>
          <div class="pouch-stage-badges">
            <button type="button" class="pouch-equip-slot purple pouch-perk-slot" id="btn-pouch-perks" title="Перки">
              ⚡<span>Перки</span>
            </button>
            <div class="pouch-equip-slot gold pouch-instrument-badge" title="Інструмент героя">
              ${race.icon}<span>${race.instrumentName}</span>
            </div>
          </div>
        </div>
      </div>
      <div class="pouch-hero-footer">
        <span class="pouch-cap-pill">${totalOwned}/${totalPossible}</span>
        <span class="pouch-gem-pill">◆ ${state.diamonds}</span>
      </div>
    `;
    const perksSlotBtn = leftPanel.querySelector('#btn-pouch-perks');
    if (perksSlotBtn) {
      perksSlotBtn.addEventListener('click', () => openPouchModal('perks'));
    }
    body.appendChild(leftPanel);

    // RIGHT PANEL: Resource-Free 20-Slot RPG Inventory Grid
    const rightPanel = document.createElement('div');
    rightPanel.className = 'pouch-grid-panel';
    const grid = document.createElement('div');
    grid.className = `pouch-slot-grid${pouchTab === 'perks' ? ' perks-grid' : ''}`;

    const items = [];
    if (pouchTab === 'all' || pouchTab === 'ethers') {
      ownedEthers.forEach(sp => {
        const isActive = state.sphereIdx === sp.id;
        items.push({
          colorClass: sp.id === 1 ? 'purple' : sp.id === 2 ? 'gold' : '',
          active: isActive,
          icon: sp.orb,
          label: sp.name,
          sub: isActive ? 'Обрано' : 'Ефір',
          onClick: () => {
            state.sphereIdx = sp.id;
            updateSphereButton();
            playInstrumentNote(sp.freqs[2], 0.45, race.instrument, 0.12, 0, sp.id, false);
            openPouchModal(pouchTab);
          }
        });
      });
    }
    if (pouchTab === 'all' || pouchTab === 'notes') {
      ownedNotes.forEach(fn => {
        items.push({
          colorClass: 'purple',
          active: false,
          icon: '♪',
          label: `${fn.num} ${fn.note}`,
          sub: 'Нота',
          onClick: () => playInstrumentNote(fn.freq, 0.72, race.instrument, 0.14, 0, state.sphereIdx, true)
        });
      });
    }
    if (pouchTab === 'all' || pouchTab === 'sparks') {
      ownedSparks.forEach(sk => {
        items.push({
          colorClass: 'green',
          active: false,
          icon: '✨',
          label: sk.name,
          sub: `Рів. ${sk.level}`,
          onClick: () => showToast(`✨ ${sk.name} — ${sk.voice}`)
        });
      });
    }

    const totalSlots = 20;
    for (let i = 0; i < totalSlots; i++) {
      const item = items[i];
      const slot = document.createElement('button');
      if (item) {
        slot.className = `pouch-slot owned ${item.colorClass}${item.active ? ' active' : ''}`;
        slot.innerHTML = `
          <span class="pouch-slot-icon">${item.icon}</span>
          <span class="pouch-slot-label">${item.label}</span>
          <span class="pouch-slot-sub">${item.sub}</span>
        `;
        slot.addEventListener('click', item.onClick);
      } else if (pouchTab === 'perks') {
        slot.className = 'pouch-slot perk-locked';
        slot.innerHTML = '<span class="pouch-slot-icon">🔒</span>';
        slot.title = 'Перк закритий';
        slot.addEventListener('click', () => showToast('🔒 Перки поки що закриті — вони з’являться у нових пригодах!'));
      } else {
        slot.className = 'pouch-slot empty';
        slot.setAttribute('aria-hidden', 'true');
      }
      grid.appendChild(slot);
    }

    const hint = document.createElement('div');
    hint.className = 'pouch-grid-hint';
    hint.textContent = pouchTab === 'perks'
      ? 'Перки поки що порожні — вони з’являться у нових пригодах!'
      : 'Натисни на ноту, щоб зіграти, або на Ефір, щоб перемкнути.';

    rightPanel.appendChild(grid);
    rightPanel.appendChild(hint);
    body.appendChild(rightPanel);
    container.appendChild(body);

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
