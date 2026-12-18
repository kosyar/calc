import type { CalcError } from '../core/math';
import type { MascotMood, ThemeId } from './themes';

export type SpecialEffect = 'none' | 'confetti' | 'alarm' | 'slots' | 'crack';

export interface CringeReaction {
  mood: MascotMood;
  cringeDelta: number;
  headline: string;
  logLines: string[];
  voiceText: string;
  achievement?: string;
  receiptLines?: string[];
  specialEffect: SpecialEffect;
}

interface ShameRule {
  id: string;
  match: (clean: string, result: number) => boolean;
  delta: number;
  headline: (res: string) => string;
  log: (expr: string, res: string, theme: ThemeId) => string[];
  voice: (expr: string, res: string) => string;
  receiptNote: string;
  badge: string;
  effect?: SpecialEffect;
}

const SIMPLE_ARITH_ROASTS = [
  'Для этого примера реально нужно 85 мегабайт калькулятора?',
  'Таблица умножения за 2-й класс передаёт привет.',
  'Счётные палочки обошлись бы дешевле для твоей репутации.',
  'За такие вычисления лишают квартальной премии и счётов.',
  'Коллеги уже видели, что ты вбиваешь это в терминал.'
];

const MEME_RESULTS: Record<number, { msg: string; voice: string; badge: string; effect: SpecialEffect }> = {
  42: {
    msg: '42 — Главный ответ на всё. Даже на то, зачем тебе этот позор.',
    voice: 'Сорок два! Смысл жизни найден!',
    badge: 'Автостопщик',
    effect: 'confetti'
  },
  69: {
    msg: 'НИЧЕГО СЕБЕ ШУТНИК! Кринж-тревога уровня "7 класс"!',
    voice: 'Шестьдесят девять! Ого, как смешно! Все в комнате обернулись!',
    badge: 'Юморист 2009',
    effect: 'confetti'
  },
  404: {
    msg: '404 — Устный счёт не найден! Проверьте соединение с мозгом.',
    voice: 'Четыреста четыре! Устный счёт не найден!',
    badge: 'Ошибка 404',
    effect: 'crack'
  },
  420: {
    msg: '420 DETECTED! Вызываю пояснительную бригаду и фанфары!',
    voice: 'Четыреста двадцать! Вот это ты бунтарь, конечно!',
    badge: 'Опасный тип',
    effect: 'confetti'
  },
  666: {
    msg: '666! Адская бухгалтерия одобряет это вычисление!',
    voice: 'Шестьсот шестьдесят шесть! Срочно освятите клавиатуру!',
    badge: 'Чёрный бухгалтер',
    effect: 'crack'
  },
  777: {
    msg: '777! Три топора на экране, срочно выкручивай звук на 150%!',
    voice: 'Три семёрки! Джекпот стыда!',
    badge: 'Слоты крутятся',
    effect: 'slots'
  },
  993: {
    msg: '993! Гуль-сессия запущена, слёзы капают на терминал.',
    voice: 'Девятьсот девяносто три! Дединсайд активирован!',
    badge: 'Калькулятор-гуль',
    effect: 'crack'
  },
  1024: {
    msg: '1024! Один килобайт! Сразу видно настоящего программиста!',
    voice: 'Тысяча двадцать четыре! Один килобайт айтишного позора!',
    badge: 'Сын килобайта',
    effect: 'crack'
  },
  1337: {
    msg: '1337 ELITE! Мамкин хакер разблокировал арифметику!',
    voice: 'Элита тысяча триста тридцать семь! Хакерам привет!',
    badge: 'Элита 1337',
    effect: 'crack'
  },
  1998: {
    msg: '1998 — Золотой год 1С:Предприятия и дискет 3.5 дюйма!',
    voice: 'Тысяча девятьсот девяносто восемь! Лучший год бухгалтерии!',
    badge: 'Дитя 1998',
    effect: 'confetti'
  },
  2007: {
    msg: '2007! Срочно верни мне мой 2007-й и кейген под музыку!',
    voice: 'Две тысячи седьмой! Верните мне мой две тысячи седьмой!',
    badge: 'Хранитель 2007',
    effect: 'crack'
  },
  80085: {
    msg: '80085!! Классика школьного калькулятора пройдена!',
    voice: 'Восемьдесят тысяч восемьдесят пять! Да ты легенда последней парты!',
    badge: 'Классик парты',
    effect: 'confetti'
  }
};

function pickByExpr(expr: string, items: string[]): string {
  let hash = 0;
  for (let i = 0; i < expr.length; i++) {
    hash = (hash * 31 + expr.charCodeAt(i)) >>> 0;
  }
  return items[hash % items.length];
}

function speakableExpr(expr: string): string {
  return expr
    .replace(/\*/g, ' умножить на ')
    .replace(/\//g, ' разделить на ')
    .replace(/\+/g, ' плюс ')
    .replace(/-/g, ' минус ')
    .replace(/\^/g, ' в степени ');
}

const SHAME_RULES: ShameRule[] = [
  {
    id: 'echo-number',
    match: (clean) => /^-?\d+(?:\.\d+)?$/.test(clean),
    delta: 16,
    headline: (res) => `ОТВЕТ: ${res} (НЕОЖИДАННО, ПРАВДА?!)`,
    log: (expr) => [
      `[ECHO] Пользователь ввёл просто "${expr}" и нажал равно.`,
      '[SHAME] Поздравляю: число оказалось равно самому себе!'
    ],
    voice: (_expr, res) => `Внимание! Сенсация! ${res} равно ${res}!`,
    receiptNote: 'Повторение пройденного',
    badge: 'Сам себе эхо'
  },
  {
    id: 'priority-test',
    match: (clean) => clean === '2+2*2' || clean === '(2+2)*2',
    delta: 20,
    headline: (res) => `ОТВЕТ: ${res} — ТЕСТ НА ПРИОРИТЕТ ОПЕРАЦИЙ ПРОЙДЕН`,
    log: (expr) => [
      `[TEST] Проверка "${expr}" — классический байт из пабликов.`,
      '[AUDIT] Учительница математики выдохнула с облегчением.'
    ],
    voice: (_expr, res) => `Проверка приоритета операций! Поздравляю, ответ ${res}, а не восемь!`,
    receiptNote: 'Экзамен 3 класса',
    badge: 'Знаток приоритета'
  },
  {
    id: 'self-sub',
    match: (clean) => /^(\d+(?:\.\d+)?)-\1$/.test(clean),
    delta: 20,
    headline: () => 'ОТВЕТ: 0 — ВЕЛИКОЕ ОТКРЫТИЕ',
    log: (expr) => [
      `[SHAME] Вычитать число из самого себя ("${expr}") — мощный ход.`,
      '[AUDIT] Баланс обнулён вместе с твоей самооценкой.'
    ],
    voice: (expr) => `Серьёзно? Ты отнял число от самого себя в ${speakableExpr(expr)}? Сюрприз: ноль!`,
    receiptNote: 'Самообнуление',
    badge: 'Мастер обнуления'
  },
  {
    id: 'self-div',
    match: (clean) => /^([1-9]\d*(?:\.\d+)?)\/\1$/.test(clean),
    delta: 20,
    headline: () => 'ОТВЕТ: 1 — НОБЕЛЕВСКУЮ ПРЕМИЮ В СТУДИЮ',
    log: (expr) => [
      `[SHAME] Деление числа на само себя ("${expr}") потребовало процессорного времени.`,
      '[1С] Единица подтверждена комиссией.'
    ],
    voice: (expr) => `Гениально! ${speakableExpr(expr)} внезапно равно единице!`,
    receiptNote: 'Деление на себя',
    badge: 'Капитан Единица'
  },
  {
    id: 'simple-1-digit',
    match: (clean) => /^[1-9][+\-*/][1-9]$/.test(clean),
    delta: 22,
    headline: (res) => `ОТВЕТ: ${res} (НУ ТЫ И ГЕНИЙ...)`,
    log: (expr, _res, theme) => [
      `[SHAME] Вычисление "${expr}" потребовало запуска целого браузерного движка.`,
      `[${theme.toUpperCase()}] ${pickByExpr(expr, SIMPLE_ARITH_ROASTS)}`
    ],
    voice: (expr, res) =>
      `Серьёзно? Для ${speakableExpr(expr)} тебе понадобился калькулятор? Ответ: ${res}, гений!`,
    receiptNote: 'Слишком тупой запрос',
    badge: 'Пальцы кончились'
  },
  {
    id: 'round-tens',
    match: (clean) => /^(?:[1-9]0+)[+\-](?:[1-9]0+)$/.test(clean),
    delta: 16,
    headline: (res) => `ОТВЕТ: ${res} — СДАЧА В ЛАРЬКЕ ПОСЧИТАНА`,
    log: (expr) => [
      `[SHAME] Круглые числа "${expr}" на калькуляторе? А сдачу тоже в экселе сверяешь?`
    ],
    voice: (expr, res) => `Круглые числа ${speakableExpr(expr)} вбиваем в калькулятор? Ответ ${res}!`,
    receiptNote: 'Круглая бухгалтерия',
    badge: 'Считаю сдачу'
  },
  {
    id: 'trivial-power',
    match: (clean) => /^\d+\^[01]$/.test(clean) || /^1\^\d+$/.test(clean),
    delta: 18,
    headline: (res) => `ОТВЕТ: ${res} — СЛОЖНЕЙШАЯ СТЕПЕНЬ`,
    log: (expr) => [
      `[SHAME] Возведение "${expr}" в степень 0 или 1 — уровень "математика на пальцах".`
    ],
    voice: (_expr, res) => `Сложнейшее возведение в степень завершено! Результат: ${res}!`,
    receiptNote: 'Степень лени',
    badge: 'Повелитель степеней'
  },
  {
    id: 'pointless-op',
    match: (clean) => /(^|[*\/])1$|([+\-]0$)|(\*0$)|(^0[+*])/.test(clean),
    delta: 18,
    headline: (res) => `ОТВЕТ: ${res} — ГЛУБОЧАЙШИЙ АНАЛИЗ`,
    log: (expr) => [
      `[AUDIT] Операция "${expr}" признана экономически бессмысленной.`,
      '[CRINGE] Стыдометр пошёл вверх.'
    ],
    voice: (_expr, res) => `Блестяще! Ты только что потратил электричество, чтобы получить ${res}!`,
    receiptNote: 'Нулевая эффективность',
    badge: 'Имитация бурной деятельности'
  }
];

export const TOTAL_ACHIEVEMENTS =
  2 + Object.keys(MEME_RESULTS).length + SHAME_RULES.length;

function normalizeExpr(expr: string): string {
  return expr.replace(/\s+/g, '').replace(/×/g, '*').replace(/÷/g, '/').toLowerCase();
}

function build1cReceipt(expr: string, formattedResult: string, roast: string): string[] {
  const now = new Date();
  const time = now.toTimeString().slice(0, 8);
  return [
    '┌──────── ФИСКАЛЬНЫЙ ЧЕК ПОЗОРА ────────┐',
    `│ Время проводки: ${time}              │`,
    `│ Операция: ${expr.slice(0, 27).padEnd(27)} │`,
    `│ ИТОГО К ОПЛАТЕ СТЫДОМ: ${formattedResult.slice(0, 14).padEnd(14)} │`,
    `│ Прим.: ${roast.slice(0, 30).padEnd(30)} │`,
    '└───────────────────────────────────────┘'
  ];
}

export function evaluateErrorCringe(expr: string, err: CalcError, theme: ThemeId): CringeReaction {
  if (err.code === 'DIV_ZERO_ZERO') {
    return {
      mood: 'panic',
      cringeDelta: 40,
      headline: '☢ 0 / 0 — КАТАСТРОФА! ПОЗОВИТЕ МАТЕМАТИКА!',
      logLines: [
        `[KERNEL PANIC] Попытка вычислить "${expr}" привела к схлопыванию стыда.`,
        '[SIREN] Включена сирена оповещения окружающих!'
      ],
      voiceText: 'Внимание! Пользователь делит ноль на ноль! Выведите его из помещения!',
      achievement: 'Разрушитель Вселенной',
      receiptLines: theme === '1c' ? build1cReceipt(expr, 'ОШИБКА 0/0', 'Уволен по статье ТК РФ!') : undefined,
      specialEffect: 'alarm'
    };
  }

  if (err.code === 'DIV_ZERO') {
    return {
      mood: 'panic',
      cringeDelta: 30,
      headline: '🚨 ДЕЛЕНИЕ НА НОЛЬ! ТРЕВОГА В ТЕРМИНАЛЕ!',
      logLines: [
        `[ALERT] "${expr}" — на ноль делят только отчаявшиеся!`,
        '[SECURITY] Сирена позора активирована.'
      ],
      voiceText: 'Тревога! Зафиксирована попытка деления на ноль! Всем смотреть на экран!',
      achievement: 'Гроза нулей',
      receiptLines: theme === '1c' ? build1cReceipt(expr, 'ДЕЛ/0!', 'Кассовый разрыв века!') : undefined,
      specialEffect: 'alarm'
    };
  }

  const errRoast =
    err.code === 'DOMAIN'
      ? 'Тут бухгалтерия, а не кафедра комплексных чисел!'
      : `Даже написать "${expr}" без ошибок не получилось.`;

  return {
    mood: 'shame',
    cringeDelta: 12,
    headline: `ОШИБКА ВВОДА: ${err.message}`,
    logLines: [`[SYNTAX] ${errRoast}`],
    voiceText: 'Ошибка! Проверь свои пальцы и попробуй снова!',
    specialEffect: 'none'
  };
}

export function evaluateResultCringe(
  expr: string,
  result: number,
  formattedResult: string,
  theme: ThemeId
): CringeReaction {
  const clean = normalizeExpr(expr);

  for (const rule of SHAME_RULES) {
    if (rule.match(clean, result)) {
      return {
        mood: 'shame',
        cringeDelta: rule.delta,
        headline: rule.headline(formattedResult),
        logLines: rule.log(expr, formattedResult, theme),
        voiceText: rule.voice(expr, formattedResult),
        achievement: rule.badge,
        receiptLines: theme === '1c' ? build1cReceipt(expr, formattedResult, rule.receiptNote) : undefined,
        specialEffect: rule.effect ?? 'none'
      };
    }
  }

  // Check meme numbers
  const rounded = Math.round(result * 1000) / 1000;
  if (rounded in MEME_RESULTS) {
    const m = MEME_RESULTS[rounded];
    return {
      mood: 'proud',
      cringeDelta: 25,
      headline: `${formattedResult} — ${m.msg}`,
      logLines: [
        `[JACKPOT] Получено легендарное число ${formattedResult}!`,
        '[AUDIO] Уведомляем всех вокруг о твоём триумфе.'
      ],
      voiceText: m.voice,
      achievement: m.badge,
      receiptLines: theme === '1c' ? build1cReceipt(expr, formattedResult, m.badge) : undefined,
      specialEffect: m.effect
    };
  }

  // Theme-flavored normal calculations
  const themeFlavor: Record<ThemeId, { line: string; voicePrefix: string; effect: SpecialEffect }> = {
    '1c': {
      line: `Документ проведён! Дебет: ${formattedResult}, Кредит: твоя репутация.`,
      voicePrefix: 'Проведено! Итого:',
      effect: 'none'
    },
    keygen: {
      line: `SHA-256 взломан, ответ извлечён из матрицы: ${formattedResult}`,
      voicePrefix: 'Доступ разрешён! Ответ:',
      effect: 'crack'
    },
    casino: {
      line: `Барабаны остановились! Выпало: ${formattedResult}!`,
      voicePrefix: 'Джекпот! Выпало:',
      effect: 'slots'
    },
    kawaii: {
      line: `Ладно, тут даже я не придерусь... держи своё ${formattedResult}, семпай~`,
      voicePrefix: 'Ответ:',
      effect: 'none'
    }
  };

  const f = themeFlavor[theme];
  return {
    mood: 'proud',
    cringeDelta: 5,
    headline: `ОТВЕТ: ${formattedResult}`,
    logLines: [`[${theme.toUpperCase()}] ${f.line}`],
    voiceText: `${f.voicePrefix} ${formattedResult}!`,
    receiptLines: theme === '1c' ? build1cReceipt(expr, formattedResult, 'Проведено без НДС') : undefined,
    specialEffect: f.effect
  };
}
