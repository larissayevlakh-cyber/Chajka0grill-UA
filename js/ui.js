import { SPHERES, ALL_SPARKS, FRET_NOTES } from './config.js';
import { state, input } from './state.js';
import { initAudio, playTone, playFanfare, isSoundEnabled, setSoundEnabled } from './audio.js';

let toastTimeout = null;

export function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => el.classList.remove('show'), 3600);
}

export function updateLevelBanner(idx, totalLevels, meta) {
  document.getElementById('btn-levels').textContent = `🗺️ Рівень ${idx + 1}/${totalLevels}`;
  document.getElementById('lvl-name').textContent = meta.title;
  document.getElementById('loc-sub').textContent = meta.subtitle;
}

export function updateBossUI() {
  const wrap = document.getElementById('boss-bar-wrap');
  const boss = state.levelData && state.levelData.boss;
  if (!boss || boss.defeated) {
    wrap.classList.remove('active');
    return;
  }
  wrap.classList.add('active');
  document.getElementById('boss-hp-fill').style.width = `${Math.max(0, (boss.hp / boss.maxHp) * 100)}%`;
  const sp = SPHERES[boss.reqSphere];
  document.getElementById('boss-shield-hint').textContent = boss.shieldActive
    ? `Щит: ${sp.orb} ${sp.name}`
    : '💥 ЩИТ ЗНЯТО! Бий Ядро!';
}

export function updateSphereButton() {
  const sp = SPHERES[state.sphereIdx];
  const btn = document.getElementById('btn-sphere');
  document.getElementById('sphere-orb').textContent = sp.orb;
  document.getElementById('sphere-name').textContent = sp.name;
  btn.style.borderColor = sp.color;
  btn.style.boxShadow = `0 0 18px ${sp.glow}`;
}

export function cycleSphere() {
  initAudio();
  state.sphereIdx = (state.sphereIdx + 1) % SPHERES.length;
  updateSphereButton();
  const sp = SPHERES[state.sphereIdx];
  playTone(sp.freqs[2], 0.25, sp.type, 0.12);
  showToast(`Сфера: ${sp.full}`);
}

export function updateHeartsUI() {
  const full = '❤️'.repeat(Math.max(0, state.hp));
  const empty = '🖤'.repeat(Math.max(0, state.maxHp - state.hp));
  document.getElementById('hearts-display').textContent = full + empty;
}

export function updateSparksCountUI() {
  document.getElementById('btn-sparks').textContent = `✨ Іскри (${state.tamedSparks.size}/${ALL_SPARKS.length})`;
}

export function initUI({ levelsMeta, onStartGame, onSelectLevel, onTriggerChord, onTriggerDash, onTriggerShootingStar }) {
  document.getElementById('btn-sphere').addEventListener('pointerdown', (e) => {
    e.preventDefault();
    cycleSphere();
  });

  // Race selection
  document.querySelectorAll('.race-card').forEach(card => {
    card.addEventListener('click', () => {
      document.querySelectorAll('.race-card').forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      state.raceIdx = Number(card.dataset.race);
    });
  });

  document.getElementById('btn-start-game').addEventListener('click', () => {
    initAudio();
    document.getElementById('start-modal').classList.add('hidden');
    state.started = true;
    onStartGame();
    playFanfare();
  });

  // Level Selector Modal
  document.getElementById('btn-levels').addEventListener('click', () => {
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
        document.getElementById('levels-modal').classList.add('hidden');
        state.hp = state.maxHp;
        updateHeartsUI();
        onSelectLevel(i);
      });
      list.appendChild(item);
    });
    document.getElementById('levels-modal').classList.remove('hidden');
  });
  document.getElementById('btn-close-levels').addEventListener('click', () => {
    document.getElementById('levels-modal').classList.add('hidden');
  });

  // Sparks Modal
  document.getElementById('btn-sparks').addEventListener('click', () => {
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
    document.getElementById('sparks-modal').classList.remove('hidden');
  });
  document.getElementById('btn-close-sparks').addEventListener('click', () => {
    document.getElementById('sparks-modal').classList.add('hidden');
  });

  // Audio toggle
  document.getElementById('btn-audio').addEventListener('click', (e) => {
    const next = !isSoundEnabled();
    setSoundEnabled(next);
    e.currentTarget.textContent = next ? '🔊' : '🔇';
    if (next) initAudio();
  });

  // Bard Fretboard setup
  const fretKeysEl = document.getElementById('fret-keys');
  FRET_NOTES.forEach(fn => {
    const k = document.createElement('button');
    k.className = 'fret-key';
    k.innerHTML = `${fn.num}<span>${fn.note}</span>`;
    k.addEventListener('click', () => {
      const sp = SPHERES[state.sphereIdx];
      playTone(fn.freq, 0.65, sp.type, 0.15);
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

  document.getElementById('btn-bard').addEventListener('click', (e) => {
    const fb = document.getElementById('fretboard');
    fb.classList.toggle('open');
    e.currentTarget.classList.toggle('active', fb.classList.contains('open'));
  });
  document.getElementById('btn-close-fret').addEventListener('click', () => {
    document.getElementById('fretboard').classList.remove('open');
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

  // Unlock Web Audio reliably on iOS/Android first touch end as well
  window.addEventListener('touchend', initAudio, { passive: true });
  window.addEventListener('blur', () => {
    dpadPointerId = null;
    setDpadDirections(false, false, false, false);
  });

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'w' || e.key === 'ArrowUp') input.up = true;
    if (k === 's' || e.key === 'ArrowDown') input.down = true;
    if (k === 'a' || e.key === 'ArrowLeft') input.left = true;
    if (k === 'd' || e.key === 'ArrowRight') input.right = true;
    if (e.code === 'Space') { e.preventDefault(); onTriggerChord(); }
    if (k === 'shift') onTriggerDash();
    if (k === 'q' || k === 'e') cycleSphere();
    if (k >= '1' && k <= '8') {
      const fb = document.getElementById('fretboard');
      if (fb.classList.contains('open')) {
        const keyBtn = document.querySelectorAll('#fret-keys .fret-key')[Number(k) - 1];
        if (keyBtn) keyBtn.click();
      }
    }
  });
  window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'w' || e.key === 'ArrowUp') input.up = false;
    if (k === 's' || e.key === 'ArrowDown') input.down = false;
    if (k === 'a' || e.key === 'ArrowLeft') input.left = false;
    if (k === 'd' || e.key === 'ArrowRight') input.right = false;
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
