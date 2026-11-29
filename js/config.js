export const NEUTRAL_SPHERE = {
  id: -1,
  name: 'НЕМАЄ',
  full: '🎵 Лише нота До',
  orb: '🔒',
  color: '#cbd5e1',
  glow: 'rgba(203, 213, 225, 0.25)',
  type: 'sine',
  freqs: [261.63]
};

export const SPHERES = [
  { id: 0, name: 'ЕФІР', full: '🔵 Блакитний Ефір', orb: '🔵', color: '#38bdf8', glow: 'rgba(56,189,248,0.45)', type: 'triangle', freqs: [261.63, 329.63, 392.00, 493.88] },
  { id: 1, name: 'АРФА', full: '🟣 Фіолетова Арфа', orb: '🟣', color: '#c084fc', glow: 'rgba(192,132,252,0.45)', type: 'sine', freqs: [293.66, 369.99, 440.00, 587.33] },
  { id: 2, name: 'АКУСТИКА', full: '🟡 Золота Акустика', orb: '🟡', color: '#fbbf24', glow: 'rgba(251,191,36,0.45)', type: 'sawtooth', freqs: [220.00, 277.18, 329.63, 440.00] }
];

export const RACES = [
  { name: 'Ефірний Мандрівник', instrument: 'violin', instrumentName: 'Скрипка', icon: '🎻', body: '#38bdf8', cloak: '#1e3a8a', accent: '#bae6fd', speed: 215, chordR: 135 },
  { name: 'Зоряний Ельф', instrument: 'harp', instrumentName: 'Арфа', icon: '🎶', body: '#34d399', cloak: '#065f46', accent: '#a7f3d0', speed: 245, chordR: 130 },
  { name: 'Кришталевий Вартовий', instrument: 'guitar', instrumentName: 'Гітара', icon: '🎸', body: '#c084fc', cloak: '#4c1d95', accent: '#f3e8ff', speed: 205, chordR: 165 },
  { name: 'Місячний Бард', instrument: 'flute', instrumentName: 'Флейта', icon: '🪈', body: '#fbbf24', cloak: '#78350f', accent: '#fef3c7', speed: 225, chordR: 148 }
];

export const ALL_SPARKS = [
  { id: 0, name: 'Люмі', voice: 'Кришталевий дзвін', color: '#38bdf8', level: 1 },
  { id: 1, name: 'Вісп', voice: 'М’яка флейта', color: '#34d399', level: 1 },
  { id: 2, name: 'Аметиста', voice: 'Зоряна арфа', color: '#c084fc', level: 2 },
  { id: 3, name: 'Соляріс', voice: 'Тепла марімба', color: '#fbbf24', level: 3 },
  { id: 4, name: 'Нікс', voice: 'Місячний хор', color: '#f472b6', level: 4 },
  { id: 5, name: 'Ефіріон', voice: 'Небесний обертон', color: '#60a5fa', level: 5 }
];

export const FRET_NOTES = [
  { num: 1, note: 'До', freq: 261.63 },
  { num: 2, note: 'Ре', freq: 293.66 },
  { num: 3, note: 'Мі', freq: 329.63 },
  { num: 4, note: 'Фа', freq: 349.23 },
  { num: 5, note: 'Соль', freq: 392.00 },
  { num: 6, note: 'Ля', freq: 440.00 },
  { num: 7, note: 'Сі', freq: 493.88 },
  { num: 8, note: 'До2', freq: 523.25 }
];

export const CAT_PALETTES = [
  { fur: '#f5d0fe', shade: '#e9d5ff', shadow: 'rgba(139, 92, 246, 0.30)' }, // Lavender Pink
  { fur: '#bae6fd', shade: '#7dd3fc', shadow: 'rgba(56, 189, 248, 0.28)' }, // Ice Sky Blue
  { fur: '#fde68a', shade: '#fcd34d', shadow: 'rgba(245, 158, 11, 0.26)' }, // Golden Peach
  { fur: '#a7f3d0', shade: '#6ee7b7', shadow: 'rgba(16, 185, 129, 0.28)' }, // Mint Cream
  { fur: '#fecdd3', shade: '#fda4af', shadow: 'rgba(244, 63, 94, 0.26)' },  // Blossom Rose
  { fur: '#f8fafc', shade: '#cbd5e1', shadow: 'rgba(148, 163, 184, 0.28)' } // Moonlit White
];
