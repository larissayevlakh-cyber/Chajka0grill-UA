import { viewport } from './state.js';
import { initUI, updateSphereButton, updateHeartsUI } from './ui.js';
import { LEVELS_META, buildLevel } from './levels.js';
import { update, triggerChord, triggerDash, triggerShootingStar } from './gameplay.js';
import { render } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function resize() {
  const W = window.visualViewport ? window.visualViewport.width : window.innerWidth;
  const H = window.visualViewport ? window.visualViewport.height : window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  viewport.width = W;
  viewport.height = H;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener('resize', resize);
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', resize);
}
resize();

initUI({
  levelsMeta: LEVELS_META,
  onStartGame: () => buildLevel(0),
  onSelectLevel: (idx) => buildLevel(idx),
  onTriggerChord: triggerChord,
  onTriggerDash: triggerDash,
  onTriggerShootingStar: triggerShootingStar
});

updateSphereButton();
updateHeartsUI();

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  update(dt);
  render(ctx);
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
