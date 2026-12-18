export type ThemeId = '1c' | 'keygen' | 'casino' | 'kawaii';
export type ThemeChoice = ThemeId | 'chaos';
export type MascotMood = 'idle' | 'thinking' | 'proud' | 'shame' | 'panic';

export interface ThemeConfig {
  id: ThemeId;
  name: string;
  shortName: string;
  badge: string;
  prompt: string;
  voicePitch: number;
  voiceRate: number;
  bootLogs: string[];
  mascots: Record<MascotMood, string>;
}

export const THEMES: Record<ThemeId, ThemeConfig> = {
  '1c': {
    id: '1c',
    name: '1С-Бухгалтер 1998',
    shortName: '1C-98',
    badge: 'ПРОВОДКА ОК',
    prompt: 'БУХ>',
    voicePitch: 0.78,
    voiceRate: 1.05,
    bootLogs: [
      '[1С:ПРЕДПРИЯТИЕ 7.7] Конфигурация "ПОЗОР И ОТЧЁТНОСТЬ" загружена.',
      '[НАЛОГОВАЯ] Внимание: каждое нажатие "+" облагается НДС 20%.',
      '[ОЗУ] Выделено ~184 MB Chromium ради сложения в столбик.'
    ],
    mascots: {
      idle: [
        '┌───────────────────┐',
        '│ ГЛ. БУХГАЛТЕР     │',
        '│   ( ಠ_ಠ )         │',
        '│  ┌┴─────┴┐ [Чай]  │',
        '│  │ 1С 7.7│        │',
        '└──┴───────┴────────┘'
      ].join('\n'),
      thinking: [
        '┌───────────────────┐',
        '│ ПРОВЕРКА БАЛАНСА  │',
        '│   ( ͠° ͟ʖ ͡°)       │',
        '│  *треск принтера* │',
        '│  Где первичные?!  │',
        '└───────────────────┘'
      ].join('\n'),
      proud: [
        '┌───────────────────┐',
        '│ ДЕБЕТ С КРЕДИТОМ! │',
        '│   ( ▀ ͜ʖ▀ )       │',
        '│  Печать чека...   │',
        '│  Премия: 0.00 ₽   │',
        '└───────────────────┘'
      ].join('\n'),
      shame: [
        '┌───────────────────┐',
        '│ СТЫДНО ЗА БАЛАНС  │',
        '│   (－‸ლ)          │',
        '│  Счёты в углу,    │',
        '│  возьми их!       │',
        '└───────────────────┘'
      ].join('\n'),
      panic: [
        '┌───────────────────┐',
        '│ КАССОВЫЙ РАЗРЫВ!! │',
        '│   (╯°□°)╯︵ ┻━┻   │',
        '│  ВЫЗЫВАЮ ОБЭП!    │',
        '│  ДЕЛЕНИЕ НА НОЛЬ! │',
        '└───────────────────┘'
      ].join('\n')
    }
  },

  keygen: {
    id: 'keygen',
    name: 'Keygen / Хакер 2007',
    shortName: 'KEYGEN',
    badge: 'RAZOR 1911',
    prompt: 'root@tty1:~#',
    voicePitch: 0.6,
    voiceRate: 1.15,
    bootLogs: [
      '[KERNEL] Bypassing math co-processor via 150MB Electron mainframe...',
      '[KEYGEN] Загружен чиптюн-генератор. Коллеги в кофейне уже смотрят.',
      '[NET] Имитация взлома Пентагона ради 2 * 2: ГОТОВО.'
    ],
    mascots: {
      idle: [
        '   .---.   CRACK',
        '  / x x \\  CALC',
        '  \\  ^  /  v0.69',
        '   |||||   ',
        '  [READY]'
      ].join('\n'),
      thinking: [
        '  [▓▓▓▓░░░░] 52%',
        '  BRUTEFORCING',
        '  RSA-4096 KEY',
        '  FOR ARITHMETIC',
        '  WAIT PLS...'
      ].join('\n'),
      proud: [
        '   .---.   pwned!',
        '  / $ $ \\  ACCESS',
        '  \\ \\_/ /  GRANTED',
        '   |||||   1337',
        '  [CRACKED]'
      ].join('\n'),
      shame: [
        '   .---.   SKID',
        '  / - - \\  DETECTED',
        '  \\  ~  /  go back',
        '   |||||   to paint',
        '  [LAMER!]'
      ].join('\n'),
      panic: [
        '  /!\\ SEGFAULT /!\\',
        '  CORE DUMPED IN',
        '  PUBLIC PLACE!!',
        '  DIVIDE BY ZERO',
        '  [F.B.I. OPEN UP]'
      ].join('\n')
    }
  },

  casino: {
    id: 'casino',
    name: 'Казино-терминал x777',
    shortName: 'CASINO',
    badge: 'ALL-IN',
    prompt: 'BET>',
    voicePitch: 1.1,
    voiceRate: 1.2,
    bootLogs: [
      '[CASINO-TTY] Добро пожаловать в слоты для арифметики!',
      '[PROMO] Крути барабан, чтобы узнать сколько будет 6 * 7!',
      '[SHAME] Шанс не опозориться в метро: 0.01%.'
    ],
    mascots: {
      idle: [
        ' ┌───┬───┬───┐',
        ' │ 7 │ 7 │ ? │',
        ' └───┴───┴───┘',
        '  [ДЁРНИ "="]',
        '  ЗАНОСИ СТАВКУ!'
      ].join('\n'),
      thinking: [
        ' ┌───┬───┬───┐',
        ' │ @ │ # │ % │',
        ' └───┴───┴───┘',
        '  КРУТИМ БАРАБАН',
        '  *дзынь-дзынь*'
      ].join('\n'),
      proud: [
        ' ┌───┬───┬───┐',
        ' │ 7 │ 7 │ 7 │',
        ' └───┴───┴───┘',
        '  MEGA JACKPOT!!',
        '  КЭШБЭК: НИЧЕГО'
      ].join('\n'),
      shame: [
        ' ┌───┬───┬───┐',
        ' │ 0 │ 0 │ 0 │',
        ' └───┴───┴───┘',
        '  ПРОИГРАЛ УМ',
        '  НА 2 + 2...'
      ].join('\n'),
      panic: [
        ' ┌───┬───┬───┐',
        ' │ 💀│ 💀│ 💀│',
        ' └───┴───┴───┘',
        '  ОХРАНА! ИГРОК',
        '  ДЕЛИТ НА НОЛЬ!'
      ].join('\n')
    }
  },

  kawaii: {
    id: 'kawaii',
    name: 'Токсичный сеньор / Kawaii',
    shortName: 'UWU-TOX',
    badge: 'Senpai OS',
    prompt: 'uwu>',
    voicePitch: 1.45,
    voiceRate: 1.15,
    bootLogs: [
      '[UWU-TTY] Хай, джуниор~ Сегодня снова не умеем считать в уме?',
      '[AUDIO] Громкость стыда выставлена на максимум, ня~',
      '[SENIOR] Код-ревью твоих вычислений запущено.'
    ],
    mascots: {
      idle: [
        '  /\\_/\\   ня~',
        ' ( o.o )  жми',
        '  > ^ <   кнопки',
        '  жду твой',
        '  говнокод~'
      ].join('\n'),
      thinking: [
        '  /\\_/\\   хм...',
        ' ( ˘･з･)  сложна',
        '  >   <   для',
        '  малыша?',
        '  считаю uwu~'
      ].join('\n'),
      proud: [
        '  /\\_/\\   ура~',
        ' (≧◡≦)  молодец',
        '  > ♡ <   почти',
        '  не опозорился!',
        '  [+0.5 балла]'
      ].join('\n'),
      shame: [
        '  /\\_/\\   боже...',
        ' (¬_¬ )  серьёзно?',
        '  >   <   удаляй',
        '  калькулятор',
        '  [CRINGE!!]'
      ].join('\n'),
      panic: [
        '  /\\_/\\   АААА!',
        ' (✖╭╮✖)  ПОЗОР!!',
        '  /| |\\   ТЫ НА',
        '  НОЛЬ ПОДЕЛИЛ!',
        '  УВОЛЕН, НЯ!'
      ].join('\n')
    }
  }
};

export const THEME_ORDER: ThemeChoice[] = ['1c', 'keygen', 'casino', 'kawaii', 'chaos'];

export function pickRandomTheme(exclude?: ThemeId): ThemeId {
  const ids: ThemeId[] = ['1c', 'keygen', 'casino', 'kawaii'];
  const pool = exclude ? ids.filter((id) => id !== exclude) : ids;
  return pool[Math.floor(Math.random() * pool.length)];
}
