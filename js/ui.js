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
  document.getElementById('btn-sphere').addEventListener('click', cycleSphere);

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

  // Directional Input (Touch + Mouse + Keyboard)
  function bindDirButton(id, dir) {
    const el = document.getElementById(id);
    const start = (e) => { e.preventDefault(); initAudio(); input[dir] = true; el.classList.add('pressed'); };
    const end = (e) => { e.preventDefault(); input[dir] = false; el.classList.remove('pressed'); };
    el.addEventListener('touchstart', start, { passive: false });
    el.addEventListener('touchend', end, { passive: false });
    el.addEventListener('touchcancel', end, { passive: false });
    el.addEventListener('mousedown', start);
    window.addEventListener('mouseup', () => { input[dir] = false; el.classList.remove('pressed'); });
  }
  bindDirButton('btn-up', 'up');
  bindDirButton('btn-down', 'down');
  bindDirButton('btn-left', 'left');
  bindDirButton('btn-right', 'right');

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'w' || e.key === 'ArrowUp') input.up = true;
    if (k === 's' || e.key === 'ArrowDown') input.down = true;
    if (k === 'a' || e.key === 'ArrowLeft') input.left = true;
    if (k === 'd' || e.key === 'ArrowRight') input.right = true;
    if (e.code === 'Space') { e.preventDefault(); onTriggerChord(); }
    if (k === 'shift') onTriggerDash();
    if (k === 'q' || k === 'e') cycleSphere();
  });
  window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'w' || e.key === 'ArrowUp') input.up = false;
    if (k === 's' || e.key === 'ArrowDown') input.down = false;
    if (k === 'a' || e.key === 'ArrowLeft') input.left = false;
    if (k === 'd' || e.key === 'ArrowRight') input.right = false;
  });

  document.getElementById('btn-chord').addEventListener('click', onTriggerChord);
  document.getElementById('btn-dash').addEventListener('click', onTriggerDash);
}
