export const viewport = {
  width: window.innerWidth,
  height: window.innerHeight
};

export const input = {
  up: false,
  down: false,
  left: false,
  right: false
};

export const state = {
  started: false,
  raceIdx: 0,
  levelIdx: 0,
  sphereIdx: 0,
  hp: 5,
  maxHp: 5,
  tamedSparks: new Set(),
  player: {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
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
