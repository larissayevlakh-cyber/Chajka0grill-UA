export const viewport = {
  width: window.innerWidth,
  height: window.innerHeight
};

export const input = {
  up: false,
  down: false,
  left: false,
  right: false,
  pointerActive: false,
  pointerDown: false,
  pointerDownAt: 0,
  pointerX: 0,
  pointerY: 0
};

export const state = {
  started: false,
  raceIdx: 0,
  levelIdx: 0,
  sphereIdx: 0,
  hp: 5,
  maxHp: 5,
  diamonds: 0,
  collectedGems: new Set(),
  unlockedNotes: new Set([1]),
  unlockedSpheres: new Set([0]),
  tamedSparks: new Set(),
  player: {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    facingAngle: Math.PI / 2,
    targetFacingAngle: Math.PI / 2,
    dashDirX: 0,
    dashDirY: 1,
    dashTimer: 0,
    dashCooldown: 0,
    invuln: 0,
    speedBoost: 0,
    stepTimer: 0
  },
  waves: [],
  particles: [],
  shootingStar: null,
  starTimer: 9,
  fretSequence: [],
  time: 0,
  levelData: null
};
