import { CAT_PALETTES } from './config.js';
import { state } from './state.js';
import { showToast, updateBossUI, updateLevelBanner } from './ui.js';

function makeCat(x, y, paletteIdx, startMoving = false) {
  return {
    x,
    y,
    homeX: x,
    homeY: y,
    targetX: x,
    targetY: y,
    palette: CAT_PALETTES[paletteIdx % CAT_PALETTES.length],
    purred: false,
    moving: false,
    waitTimer: startMoving ? 0.05 : 1.4 + (paletteIdx % 3) * 0.7,
    facing: paletteIdx % 2 === 0 ? -1 : 1,
    walkPhase: paletteIdx * 1.4
  };
}

export const LEVELS_META = [
  {
    id: 0,
    title: 'Рівень 1: Архіпелаг Світанку',
    subtitle: 'Пробуди 3 Моноліти акордом і приручи Іскор',
    skyTop: '#071d26',
    skyBot: '#0f3139',
    aurora1: 'rgba(56, 189, 248, 0.12)',
    aurora2: 'rgba(148, 165, 80, 0.10)',
    islandTop: '#1e4841',
    islandRim: '#94a550',
    rockColor: '#102b2a'
  },
  {
    id: 1,
    title: 'Рівень 2: Кришталеві Глибини',
    subtitle: 'Резонансні Кристали та Мелодійні Тотеми',
    skyTop: '#0d092b',
    skyBot: '#241759',
    aurora1: 'rgba(168, 85, 247, 0.18)',
    aurora2: 'rgba(56, 189, 248, 0.15)',
    islandTop: '#2e1065',
    islandRim: '#c084fc',
    rockColor: '#130b2e'
  },
  {
    id: 2,
    title: 'Рівень 3: Сутінковий Сад Місяця',
    subtitle: 'Хроно-Дзвони на час, Тіні та Космічні Котики',
    skyTop: '#071b24',
    skyBot: '#133b47',
    aurora1: 'rgba(45, 212, 191, 0.18)',
    aurora2: 'rgba(251, 191, 36, 0.12)',
    islandTop: '#115e59',
    islandRim: '#2dd4bf',
    rockColor: '#08262c'
  },
  {
    id: 3,
    title: 'Рівень 4: Небесна Обсерваторія',
    subtitle: 'Алтарі Сфер та Призми Світла',
    skyTop: '#1b112c',
    skyBot: '#3b1d54',
    aurora1: 'rgba(251, 191, 36, 0.16)',
    aurora2: 'rgba(244, 114, 182, 0.15)',
    islandTop: '#3b0764',
    islandRim: '#fbbf24',
    rockColor: '#180929'
  },
  {
    id: 4,
    title: 'Рівень 5: Цитадель Великої Сфери',
    subtitle: 'БОС: Великий Резонанс — перемикай Сфери під колір Нот!',
    skyTop: '#19071e',
    skyBot: '#3b0d3e',
    aurora1: 'rgba(244, 114, 182, 0.22)',
    aurora2: 'rgba(56, 189, 248, 0.18)',
    islandTop: '#311042',
    islandRim: '#f472b6',
    rockColor: '#14061f',
    isBoss: true
  }
];

export function spawnBossNoteOrbs(boss) {
  const count = boss.phase === 1 ? 2 : 3;
  boss.noteOrbs = [];
  boss.shieldActive = true;
  for (let i = 0; i < count; i++) {
    boss.noteOrbs.push({
      angle: (i / count) * Math.PI * 2,
      alive: true,
      symbol: ['♪', '♫', '♬'][i % 3]
    });
  }
  updateBossUI();
}

function makeBoss({ name, x, y, hp, radius = 38, color1 = '#38bdf8', color2 = '#1e3a8a', dropNote, usesShield = false, maxShockR = 210 }) {
  const boss = {
    name,
    x,
    y,
    hp,
    maxHp: hp,
    radius,
    color1,
    color2,
    dropNote,
    usesShield,
    maxShockR,
    phase: 1,
    reqSphere: 0,
    shieldActive: usesShield,
    noteOrbs: [],
    shockwaves: [],
    attackTimer: 3.0,
    orbitAngle: 0,
    hitFlash: 0,
    defeated: false
  };
  if (usesShield) spawnBossNoteOrbs(boss);
  return boss;
}

export function buildLevel(idx) {
  state.levelIdx = idx;
  const meta = LEVELS_META[idx];
  updateLevelBanner(idx, LEVELS_META.length, meta);

  const data = {
    islands: [],
    bridges: [],
    monoliths: [],
    crystals: [],
    totems: null,
    bells: null,
    prisms: null,
    altars: [],
    shadows: [],
    cats: [],
    sparks: [],
    gems: [],
    notes: [],
    ethers: [],
    portal: { x: 0, y: 0, active: false },
    bosses: [],
    decor: []
  };

  if (idx === 0) {
    // LEVEL 1: Dawn Archipelago
    data.islands = [
      { x: 0, y: 0, rx: 220, ry: 155, name: 'Острів Світанку' },
      { x: 460, y: -90, rx: 195, ry: 140, name: 'Смарагдова Галявина' },
      { x: 460, y: 240, rx: 195, ry: 140, name: 'Шепітний Гай' },
      { x: 900, y: 60, rx: 215, ry: 150, name: 'Співоча Скеля' }
    ];
    data.bridges = [
      { from: 0, to: 1, open: false },
      { from: 0, to: 2, open: false },
      { from: 1, to: 3, open: false },
      { from: 2, to: 3, open: false }
    ];
    data.monoliths = [
      { x: 110, y: -25, active: false, opensBridge: [0, 1] },
      { x: 480, y: -110, active: false, opensBridge: [2] },
      { x: 480, y: 250, active: false, opensBridge: [3] }
    ];
    data.sparks = [
      { id: 0, x: 430, y: -60 },
      { id: 1, x: 440, y: 210 }
    ];
    data.cats = [
      makeCat(-95, 55, 0, false),
      makeCat(25, 78, 2, true),
      makeCat(435, -35, 1, false),
      makeCat(430, 285, 3, true)
    ];
    data.portal = { x: 960, y: 60, active: false };
    data.bosses = [
      makeBoss({ name: '🌊 ВАРТОВИЙ СВІТАНКУ', x: 855, y: 60, hp: 3, radius: 36, color1: '#22d3ee', color2: '#134e4a', dropNote: 2, usesShield: false, maxShockR: 190 })
    ];
    state.player.x = -60;
    state.player.y = 0;
  } else if (idx === 1) {
    // LEVEL 2: Crystal Depths (Resonance Crystals + Melodic Totems)
    data.islands = [
      { x: 0, y: 0, rx: 220, ry: 155, name: 'Лазурна Лагуна' },
      { x: 470, y: -110, rx: 220, ry: 155, name: 'Аметистовий Пік' },
      { x: 470, y: 230, rx: 205, ry: 145, name: 'Сапфіровий Грот' },
      { x: 930, y: 60, rx: 220, ry: 155, name: 'Водоспад Ефіру' }
    ];
    data.bridges = [
      { from: 0, to: 1, open: false },
      { from: 0, to: 2, open: false },
      { from: 1, to: 3, open: false },
      { from: 2, to: 3, open: false }
    ];
    data.crystals = [
      { x: 140, y: -40, cooldown: 0 },
      { x: 140, y: 65, cooldown: 0 }
    ];
    data.monoliths = [
      { x: 470, y: 230, active: false, opensBridge: [3] }
    ];
    // Melodic Totems puzzle on Island 1
    data.totems = {
      stones: [
        { x: 390, y: -140, freq: 329.63, label: 'I', lit: 0 },
        { x: 475, y: -175, freq: 440.00, label: 'II', lit: 0 },
        { x: 555, y: -120, freq: 523.25, label: 'III', lit: 0 }
      ],
      sequence: [0, 2, 1],
      progress: 0,
      solved: false,
      opensBridge: [2]
    };
    data.sparks = [{ id: 2, x: 510, y: 210 }];
    data.cats = [
      makeCat(-105, -55, 4, true),
      makeCat(420, 260, 0, false)
    ];
    data.portal = { x: 965, y: 60, active: false };
    data.bosses = [
      makeBoss({ name: '💎 АМЕТИСТОВИЙ СТРАЖ', x: 475, y: -70, hp: 3, radius: 34, color1: '#c084fc', color2: '#4c1d95', dropNote: 3, usesShield: false, maxShockR: 185 }),
      makeBoss({ name: '💠 САПФІРОВИЙ КОЛОСС', x: 870, y: 60, hp: 4, radius: 39, color1: '#38bdf8', color2: '#1e1b4b', dropNote: 4, usesShield: false, maxShockR: 205 })
    ];
    state.player.x = -70;
    state.player.y = 0;
  } else if (idx === 2) {
    // LEVEL 3: Twilight Moon Garden (Chrono-Bells + Shadows + Cats)
    data.islands = [
      { x: 0, y: 0, rx: 225, ry: 160, name: 'Храм Місячного Світла' },
      { x: 480, y: 0, rx: 260, ry: 185, name: 'Долина Світлячків' },
      { x: 960, y: 0, rx: 215, ry: 150, name: 'Сад Вічних Квітів' }
    ];
    data.bridges = [
      { from: 0, to: 1, open: false },
      { from: 1, to: 2, open: false }
    ];
    data.monoliths = [
      { x: 115, y: 0, active: false, opensBridge: [0] }
    ];
    // Chrono-Bells on Island 1
    data.bells = {
      items: [
        { x: 360, y: -85, rung: false },
        { x: 585, y: -75, rung: false },
        { x: 485, y: 95, rung: false }
      ],
      timer: 0,
      maxTime: 13,
      solved: false,
      opensBridge: [1]
    };
    data.shadows = [
      { x: 460, y: -20, baseX: 460, baseY: -20, angle: 0, stunned: 0 },
      { x: 530, y: 40, baseX: 530, baseY: 40, angle: 2.1, stunned: 0 }
    ];
    data.sparks = [{ id: 3, x: 910, y: -65 }];
    data.cats = [
      makeCat(-90, -60, 1, false),
      makeCat(910, 70, 5, true),
      makeCat(470, -100, 2, true)
    ];
    data.portal = { x: 995, y: 0, active: false };
    data.bosses = [
      makeBoss({ name: '🌙 ТІНЬОВИЙ ВЛАДИКА', x: 905, y: 0, hp: 5, radius: 40, color1: '#2dd4bf', color2: '#0f172a', dropNote: 5, usesShield: false, maxShockR: 215 })
    ];
    state.player.x = -65;
    state.player.y = 10;
  } else if (idx === 3) {
    // LEVEL 4: Celestial Observatory (Timbre Altars + Light Prisms)
    data.islands = [
      { x: 0, y: 0, rx: 225, ry: 160, name: 'Вежа Астронома' },
      { x: 490, y: -115, rx: 230, ry: 155, name: 'Сонячний Вівтар' },
      { x: 490, y: 175, rx: 230, ry: 155, name: 'Острів Хмарних Арф' },
      { x: 970, y: 30, rx: 220, ry: 155, name: 'Брами Сузір’їв' }
    ];
    data.bridges = [
      { from: 0, to: 1, open: true },
      { from: 0, to: 2, open: true },
      { from: 1, to: 3, open: false },
      { from: 2, to: 3, open: false }
    ];
    // Timbre Altars on Island 1 (requires Purple Harp = 1 and Gold Acoustic = 2)
    data.altars = [
      { x: 430, y: -135, reqSphere: 1, active: false, opensBridge: [2] },
      { x: 550, y: -95, reqSphere: 2, active: false, opensBridge: [2] }
    ];
    // Resonance Prisms on Island 2
    data.prisms = {
      source: { x: 350, y: 175 },
      target: { x: 635, y: 175 },
      mirrors: [
        { x: 450, y: 175, dir: 1, targetDir: 0 },
        { x: 540, y: 175, dir: 2, targetDir: 0 }
      ],
      solved: false,
      opensBridge: [3]
    };
    data.sparks = [{ id: 4, x: 920, y: -55 }];
    data.cats = [
      makeCat(0, -80, 0, false),
      makeCat(470, 235, 3, true)
    ];
    data.portal = { x: 1005, y: 30, active: false };
    data.bosses = [
      makeBoss({ name: '☀️ СОНЯЧНИЙ АРБІТР', x: 490, y: -115, hp: 4, radius: 36, color1: '#fbbf24', color2: '#7c2d12', dropNote: 6, usesShield: false, maxShockR: 205 }),
      makeBoss({ name: '🌟 ХМАРНИЙ ТИТАН', x: 910, y: 30, hp: 5, radius: 41, color1: '#f472b6', color2: '#4c1d95', dropNote: 7, usesShield: false, maxShockR: 225 })
    ];
    state.player.x = -65;
    state.player.y = 0;
  } else if (idx === 4) {
    // LEVEL 5: Citadel of the Great Sphere (BOSS FIGHT!)
    data.islands = [
      { x: 0, y: 0, rx: 370, ry: 270, name: 'Арена Великого Резонансу' }
    ];
    data.sparks = [{ id: 5, x: -240, y: -120 }];
    data.cats = [
      makeCat(-250, 120, 4, false),
      makeCat(-220, -45, 1, true)
    ];
    data.bosses = [
      makeBoss({ name: '🔮 ВЕЛИКИЙ РЕЗОНАНС', x: 80, y: 0, hp: 9, radius: 54, color1: '#f472b6', color2: '#4c1d95', dropNote: 8, usesShield: true, maxShockR: 340 })
    ];
    state.player.x = -210;
    state.player.y = 0;
  }

  // Spawn collectible Ether Spheres (0: Blue Ether, 1: Purple Harp, 2: Gold Acoustic)
  const LEVEL_ETHERS = {
    0: [{ id: 0, x: 840, y: 15 }],
    1: [{ id: 1, x: 865, y: 15 }],
    2: [{ id: 2, x: 905, y: -45 }]
  };
  if (LEVEL_ETHERS[idx]) {
    LEVEL_ETHERS[idx].forEach((eth, eIdx) => {
      if (!state.unlockedSpheres.has(eth.id)) {
        data.ethers.push({ id: eth.id, x: eth.x, y: eth.y, phase: eIdx * 1.7 });
      }
    });
  }
  // Safety fallback: if player jumped directly to Level 4 or 5 via Level Select, place any uncollected Ethers nearby
  if (idx === 3) {
    [0, 1, 2].forEach((id, k) => {
      if (!state.unlockedSpheres.has(id)) {
        data.ethers.push({ id, x: -115 + k * 55, y: 88, phase: k * 1.4 });
      }
    });
  } else if (idx === 4) {
    [0, 1, 2].forEach((id, k) => {
      if (!state.unlockedSpheres.has(id)) {
        data.ethers.push({ id, x: -245, y: -60 + k * 60, phase: k * 1.4 });
      }
    });
  }

  // Spawn collectible currency diamonds on each island
  data.islands.forEach((isl, iIdx) => {
    const gemCount = 5;
    for (let g = 0; g < gemCount; g++) {
      const uid = `${idx}:${iIdx}:${g}`;
      if (state.collectedGems.has(uid)) continue;
      const ang = (g / gemCount) * Math.PI * 2 + iIdx * 1.1 + 0.4;
      const dist = 0.34 + ((g * 29) % 36) / 100;
      data.gems.push({
        uid,
        x: isl.x + Math.cos(ang) * isl.rx * dist,
        y: isl.y + Math.sin(ang) * isl.ry * dist,
        collected: false,
        phase: g * 1.2 + iIdx
      });
    }
  });

  // Generate decorative stylized trees, grass strokes, hollow squares & crystal shards
  const decorKinds = ['tree', 'grass', 'square', 'shard', 'grass'];
  data.islands.forEach((isl, iIdx) => {
    for (let k = 0; k < 24; k++) {
      const ang = (k / 24) * Math.PI * 2 + iIdx * 0.7;
      const dist = 0.28 + ((k * 43) % 62) / 100;
      data.decor.push({
        x: isl.x + Math.cos(ang) * isl.rx * dist,
        y: isl.y + Math.sin(ang) * isl.ry * dist,
        kind: decorKinds[k % decorKinds.length],
        phase: k * 0.7
      });
    }
  });

  state.levelData = data;
  updateBossUI();
  if (idx === 0) showToast(`${meta.title} — Пробуджуй башти нотою «До» та збирай Ефіри й ноти!`);
  if (idx === 1) showToast(`${meta.title} — Вдар по Кристалах або повтори мелодію Тотемів!`);
  if (idx === 2) showToast(`${meta.title} — Задзвони в усі 3 Хроно-Дзвони за 13 секунд!`);
  if (idx === 3) showToast(`${meta.title} — Перемикай Сферу для Алтарів та крути Призми!`);
  if (idx === 4) showToast(`${meta.title} — БОС! Перемикай Сферу під колір Нот-Сфер!`);
}
