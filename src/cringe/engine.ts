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

const MEME_RESULTS: Record<number, { msg: string; voice: string; badge: string; effect: SpecialEffect }> = {
  69: {
    msg: 'НИЧЕГО СЕБЕ ШУТНИК! Кринж-тревога уровня "7 класс"!',
    voice: 'Шестьдесят девять! Ого, как смешно! Все в комнате обернулись!',
    badge: 'Юморист 2009',
    effect: 'confetti'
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
  1337: {
    msg: '1337 ELITE! Мамкин хакер разблокировал арифметику!',
    voice: 'Элита тысяча триста тридцать семь! Хакерам привет!',
    badge: 'Элита 1337',
    effect: 'crack'
  },
  80085: {
    msg: '80085!! Классика школьного калькулятора пройдена!',
    voice: 'Восемьдесят тысяч восемьдесят пять! Да ты легенда последней парты!',
    badge: 'Классик парты',
    effect: 'confetti'
  },
  42: {
    msg: '42 — Главный ответ на всё. Даже на то, зачем тебе этот позор.',
    voice: 'Сорок два! Смысл жизни найден!',
    badge: 'Автостопщик',
    effect: 'confetti'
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
  }
};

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

  return {
    mood: 'shame',
    cringeDelta: 12,
    headline: `ОШИБКА ВВОДА: ${err.message}`,
    logLines: [`[SYNTAX] Даже написать "${expr}" нормально не получилось.`],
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

  // Check ultra-simple arithmetic
  if (/^[1-5][+\-*/][1-5]$/.test(clean)) {
    const shameLines: Record<ThemeId, string> = {
      '1c': 'За такие проводки лишают квартальной премии и счётов.',
      keygen: '180 MB Electron ради примера из 1 класса. Позорище.',
      casino: 'Даже однорукий бандит смеётся над этой ставкой.',
      kawaii: 'Серьёзно?! У тебя пальцы закончились, ня~?'
    };
    return {
      mood: 'shame',
      cringeDelta: 22,
      headline: `ОТВЕТ: ${formattedResult} (НУ ТЫ И ГЕНИЙ...)`,
      logLines: [
        `[SHAME] Вычисление "${expr}" потребовало запуска браузерного движка.`,
        `[${theme.toUpperCase()}] ${shameLines[theme]}`
      ],
      voiceText: `Серьёзно? Для ${expr.replace('*', 'умножить на')} тебе понадобился калькулятор? Ответ: ${formattedResult}, гений!`,
      achievement: 'Пальцы кончились',
      receiptLines: theme === '1c' ? build1cReceipt(expr, formattedResult, 'Слишком тупой запрос') : undefined,
      specialEffect: 'none'
    };
  }

  // Check pointless operations: *1, /1, *0, +0, -0
  if (/(^|[*\/])1$|([+\-]0$)|(\*0$)|(^0\*)/.test(clean)) {
    return {
      mood: 'shame',
      cringeDelta: 18,
      headline: `ОТВЕТ: ${formattedResult} — ГЛУБОЧАЙШИЙ АНАЛИЗ`,
      logLines: [
        `[AUDIT] Операция "${expr}" признана экономически бессмысленной.`,
        '[CRINGE] Стыдометр пошёл вверх.'
      ],
      voiceText: `Блестяще! Ты только что потратил электричество, чтобы получить ${formattedResult}!`,
      achievement: 'Имитация бурной деятельности',
      receiptLines: theme === '1c' ? build1cReceipt(expr, formattedResult, 'Нулевая эффективность') : undefined,
      specialEffect: 'none'
    };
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
        `[AUDIO] Уведомляем всех вокруг о твоём триумфе.`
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
