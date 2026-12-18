export type AngleMode = 'deg' | 'rad';

export type MathErrorCode =
  | 'EMPTY'
  | 'SYNTAX'
  | 'DIV_ZERO'
  | 'DIV_ZERO_ZERO'
  | 'DOMAIN'
  | 'OVERFLOW';

export class CalcError extends Error {
  public readonly code: MathErrorCode;

  constructor(code: MathErrorCode, message: string) {
    super(message);
    this.code = code;
    this.name = 'CalcError';
  }
}

export interface EvalContext {
  ans: number;
  mem: number;
  angleMode: AngleMode;
}

type TokenType =
  | 'NUM'
  | 'IDENT'
  | 'OP'
  | 'LPAREN'
  | 'RPAREN'
  | 'BANG'
  | 'COMMA';

interface Token {
  type: TokenType;
  value: string;
  numValue?: number;
}

const FUNCTIONS = new Set([
  'sin',
  'cos',
  'tan',
  'asin',
  'acos',
  'atan',
  'sqrt',
  'cbrt',
  'abs',
  'ln',
  'log',
  'log2',
  'exp',
  'floor',
  'ceil',
  'round',
  'max',
  'min'
]);

const CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  e: Math.E,
  tau: Math.PI * 2
};

function cleanNumber(n: number): number {
  if (!Number.isFinite(n)) {
    throw new CalcError('OVERFLOW', 'ПЕРЕПОЛНЕНИЕ БУФЕРА РЕАЛЬНОСТИ (Infinity)');
  }
  if (Object.is(n, -0)) return 0;
  return Number(n.toPrecision(12));
}

function snapTrig(n: number): number {
  return Math.abs(n) < 1e-12 ? 0 : cleanNumber(n);
}

function factorial(n: number): number {
  if (!Number.isInteger(n) || n < 0) {
    throw new CalcError('DOMAIN', 'Факториал определён только для целых >= 0');
  }
  if (n > 170) {
    throw new CalcError('OVERFLOW', 'Слишком большой факториал (> 170!)');
  }
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return res;
}

export function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const s = input.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/π/g, 'pi');

  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    // Hex / Binary / Octal literals
    if (ch === '0' && i + 1 < s.length && /[xXbBoO]/.test(s[i + 1])) {
      const prefix = s[i + 1].toLowerCase();
      let j = i + 2;
      const re = prefix === 'x' ? /[0-9a-fA-F_]/ : prefix === 'b' ? /[01_]/ : /[0-7_]/;
      while (j < s.length && re.test(s[j])) j++;
      const digits = s.slice(i + 2, j).replace(/_/g, '');
      if (!digits) {
        throw new CalcError('SYNTAX', `Битый литерал числа в позиции ${i}`);
      }
      const radix = prefix === 'x' ? 16 : prefix === 'b' ? 2 : 8;
      tokens.push({ type: 'NUM', value: s.slice(i, j), numValue: parseInt(digits, radix) });
      i = j;
      continue;
    }

    // Decimal numbers including scientific notation
    if (/[0-9]/.test(ch) || (ch === '.' && i + 1 < s.length && /[0-9]/.test(s[i + 1]))) {
      let j = i;
      let hasDot = false;
      while (j < s.length && (/[0-9]/.test(s[j]) || (s[j] === '.' && !hasDot))) {
        if (s[j] === '.') hasDot = true;
        j++;
      }
      if (j < s.length && (s[j] === 'e' || s[j] === 'E')) {
        let k = j + 1;
        if (k < s.length && (s[k] === '+' || s[k] === '-')) k++;
        if (k < s.length && /[0-9]/.test(s[k])) {
          while (k < s.length && /[0-9]/.test(s[k])) k++;
          j = k;
        }
      }
      const raw = s.slice(i, j);
      const val = Number(raw);
      if (Number.isNaN(val)) {
        throw new CalcError('SYNTAX', `Непонятное число: ${raw}`);
      }
      tokens.push({ type: 'NUM', value: raw, numValue: val });
      i = j;
      continue;
    }

    // Identifiers (functions, constants, mod, xor)
    if (/[a-zA-Z_]/.test(ch)) {
      let j = i;
      while (j < s.length && /[a-zA-Z0-9_]/.test(s[j])) j++;
      const word = s.slice(i, j).toLowerCase();
      if (word === 'mod' || word === 'xor') {
        tokens.push({ type: 'OP', value: word });
      } else {
        tokens.push({ type: 'IDENT', value: word });
      }
      i = j;
      continue;
    }

    // Two-char shift operators
    if ((ch === '<' && s[i + 1] === '<') || (ch === '>' && s[i + 1] === '>')) {
      tokens.push({ type: 'OP', value: s.slice(i, i + 2) });
      i += 2;
      continue;
    }

    if (ch === '(') {
      tokens.push({ type: 'LPAREN', value: '(' });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'RPAREN', value: ')' });
      i++;
      continue;
    }
    if (ch === '!') {
      tokens.push({ type: 'BANG', value: '!' });
      i++;
      continue;
    }
    if (ch === ',') {
      tokens.push({ type: 'COMMA', value: ',' });
      i++;
      continue;
    }
    if ('+-*/^%&|~'.includes(ch)) {
      tokens.push({ type: 'OP', value: ch });
      i++;
      continue;
    }

    throw new CalcError('SYNTAX', `Неизвестный символ "${ch}"`);
  }

  return insertImplicitMultiplication(tokens);
}

function isValueEnd(tok: Token): boolean {
  return (
    tok.type === 'NUM' ||
    tok.type === 'RPAREN' ||
    tok.type === 'BANG' ||
    (tok.type === 'OP' && tok.value === '%') ||
    (tok.type === 'IDENT' && !FUNCTIONS.has(tok.value))
  );
}

function isValueStart(tok: Token): boolean {
  return tok.type === 'NUM' || tok.type === 'LPAREN' || tok.type === 'IDENT';
}

function insertImplicitMultiplication(tokens: Token[]): Token[] {
  const out: Token[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const cur = tokens[i];
    if (out.length > 0) {
      const prev = out[out.length - 1];
      if (isValueEnd(prev) && isValueStart(cur)) {
        // Note: if prev was '%' and cur starts a value, '%' was actually modulo, not postfix percent!
        if (!(prev.type === 'OP' && prev.value === '%')) {
          out.push({ type: 'OP', value: '*' });
        }
      }
    }
    out.push(cur);
  }
  return out;
}

class Parser {
  private pos = 0;
  private readonly tokens: Token[];
  private readonly ctx: EvalContext;

  constructor(tokens: Token[], ctx: EvalContext) {
    this.tokens = tokens;
    this.ctx = ctx;
  }

  private peek(offset = 0): Token | undefined {
    return this.tokens[this.pos + offset];
  }

  private consume(): Token {
    const tok = this.tokens[this.pos];
    this.pos++;
    return tok;
  }

  public parse(): number {
    if (this.tokens.length === 0) {
      throw new CalcError('EMPTY', 'Пустое выражение');
    }
    const val = this.parseBitOr();
    if (this.pos < this.tokens.length) {
      throw new CalcError('SYNTAX', `Лишний токен "${this.tokens[this.pos].value}"`);
    }
    return cleanNumber(val);
  }

  private parseBitOr(): number {
    let left = this.parseBitXor();
    while (this.peek()?.type === 'OP' && this.peek()?.value === '|') {
      this.consume();
      const right = this.parseBitXor();
      left = (Math.trunc(left) | Math.trunc(right)) >>> 0;
    }
    return left;
  }

  private parseBitXor(): number {
    let left = this.parseBitAnd();
    while (this.peek()?.type === 'OP' && this.peek()?.value === 'xor') {
      this.consume();
      const right = this.parseBitAnd();
      left = (Math.trunc(left) ^ Math.trunc(right)) >>> 0;
    }
    return left;
  }

  private parseBitAnd(): number {
    let left = this.parseShift();
    while (this.peek()?.type === 'OP' && this.peek()?.value === '&') {
      this.consume();
      const right = this.parseShift();
      left = (Math.trunc(left) & Math.trunc(right)) >>> 0;
    }
    return left;
  }

  private parseShift(): number {
    let left = this.parseAddSub();
    while (
      this.peek()?.type === 'OP' &&
      (this.peek()?.value === '<<' || this.peek()?.value === '>>')
    ) {
      const op = this.consume().value;
      const right = this.parseAddSub();
      left = op === '<<' ? Math.trunc(left) << Math.trunc(right) : Math.trunc(left) >> Math.trunc(right);
    }
    return left;
  }

  private parseAddSub(): number {
    let left = this.parseMulDiv();
    while (
      this.peek()?.type === 'OP' &&
      (this.peek()?.value === '+' || this.peek()?.value === '-')
    ) {
      const op = this.consume().value;
      const right = this.parseMulDiv();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  private startsUnaryOrPrimary(tok?: Token): boolean {
    if (!tok) return false;
    return (
      tok.type === 'NUM' ||
      tok.type === 'IDENT' ||
      tok.type === 'LPAREN' ||
      (tok.type === 'OP' && (tok.value === '+' || tok.value === '-' || tok.value === '~'))
    );
  }

  private parseMulDiv(): number {
    let left = this.parseUnary();
    while (this.peek()?.type === 'OP') {
      const val = this.peek()!.value;
      if (val === '*' || val === '/' || val === 'mod') {
        this.consume();
        const right = this.parseUnary();
        if (val === '*') {
          left = left * right;
        } else if (val === '/') {
          if (right === 0) {
            if (left === 0) {
              throw new CalcError('DIV_ZERO_ZERO', '0 / 0 — ТЫ ТОЛЬКО ЧТО СЛОМАЛ ВСЕЛЕННУЮ');
            }
            throw new CalcError('DIV_ZERO', 'ДЕЛЕНИЕ НА НОЛЬ ЗАПРЕЩЕНО ГААГСКОЙ КОНВЕНЦИЕЙ');
          }
          left = left / right;
        } else {
          if (right === 0) {
            throw new CalcError('DIV_ZERO', 'Остаток от деления на ноль невозможен');
          }
          left = left % right;
        }
      } else if (val === '%' && this.startsUnaryOrPrimary(this.peek(1))) {
        // Binary modulo when followed by an expression: e.g. 10 % 3
        this.consume();
        const right = this.parseUnary();
        if (right === 0) {
          throw new CalcError('DIV_ZERO', 'Остаток от деления на ноль невозможен');
        }
        left = left % right;
      } else {
        break;
      }
    }
    return left;
  }

  private parseUnary(): number {
    const tok = this.peek();
    if (tok?.type === 'OP' && (tok.value === '+' || tok.value === '-' || tok.value === '~')) {
      this.consume();
      const val = this.parseUnary();
      if (tok.value === '+') return val;
      if (tok.value === '-') return -val;
      return ~Math.trunc(val);
    }
    return this.parsePower();
  }

  private parsePower(): number {
    const base = this.parsePostfix();
    if (this.peek()?.type === 'OP' && this.peek()?.value === '^') {
      this.consume();
      const exp = this.parseUnary();
      const res = Math.pow(base, exp);
      if (Number.isNaN(res)) {
        throw new CalcError('DOMAIN', 'Недопустимая степень (например, корень из минуса)');
      }
      return res;
    }
    return base;
  }

  private parsePostfix(): number {
    let val = this.parsePrimary();
    while (true) {
      const tok = this.peek();
      if (tok?.type === 'BANG') {
        this.consume();
        val = factorial(val);
      } else if (tok?.type === 'OP' && tok.value === '%' && !this.startsUnaryOrPrimary(this.peek(1))) {
        this.consume();
        val = val / 100;
      } else {
        break;
      }
    }
    return val;
  }

  private parsePrimary(): number {
    const tok = this.peek();
    if (!tok) {
      throw new CalcError('SYNTAX', 'Неожиданный конец выражения');
    }

    if (tok.type === 'NUM') {
      this.consume();
      return tok.numValue!;
    }

    if (tok.type === 'LPAREN') {
      this.consume();
      const val = this.parseBitOr();
      const close = this.peek();
      if (!close || close.type !== 'RPAREN') {
        throw new CalcError('SYNTAX', 'Забыта закрывающая скобка ")"');
      }
      this.consume();
      return val;
    }

    if (tok.type === 'IDENT') {
      this.consume();
      const name = tok.value;

      if (name === 'ans') return this.ctx.ans;
      if (name === 'mem' || name === 'mr') return this.ctx.mem;
      if (name in CONSTANTS) return CONSTANTS[name];

      if (FUNCTIONS.has(name)) {
        if (this.peek()?.type !== 'LPAREN') {
          // Allow shorthand like sin 30 or sqrt 9
          const arg = this.parseUnary();
          return this.evalFunc(name, [arg]);
        }
        this.consume(); // '('
        const args: number[] = [];
        if (this.peek()?.type !== 'RPAREN') {
          args.push(this.parseBitOr());
          while (this.peek()?.type === 'COMMA') {
            this.consume();
            args.push(this.parseBitOr());
          }
        }
        if (this.peek()?.type !== 'RPAREN') {
          throw new CalcError('SYNTAX', `Ожидалась ")" после аргументов ${name}`);
        }
        this.consume();
        return this.evalFunc(name, args);
      }

      throw new CalcError('SYNTAX', `Неизвестная функция или переменная "${name}"`);
    }

    throw new CalcError('SYNTAX', `Неожиданный токен "${tok.value}"`);
  }

  private evalFunc(name: string, args: number[]): number {
    const needArgs = (count: number) => {
      if (args.length !== count) {
        throw new CalcError('SYNTAX', `${name}() требует ${count} аргумент(а)`);
      }
    };
    const toRad = (x: number) => (this.ctx.angleMode === 'deg' ? (x * Math.PI) / 180 : x);
    const fromRad = (x: number) => (this.ctx.angleMode === 'deg' ? (x * 180) / Math.PI : x);

    switch (name) {
      case 'sin':
        needArgs(1);
        return snapTrig(Math.sin(toRad(args[0])));
      case 'cos':
        needArgs(1);
        return snapTrig(Math.cos(toRad(args[0])));
      case 'tan': {
        needArgs(1);
        const rad = toRad(args[0]);
        const c = Math.cos(rad);
        if (Math.abs(c) < 1e-12) {
          throw new CalcError('DOMAIN', 'Тангенс улетел в бесконечность (cos = 0)');
        }
        return snapTrig(Math.tan(rad));
      }
      case 'asin':
        needArgs(1);
        if (args[0] < -1 || args[0] > 1) throw new CalcError('DOMAIN', 'asin принимает от -1 до 1');
        return cleanNumber(fromRad(Math.asin(args[0])));
      case 'acos':
        needArgs(1);
        if (args[0] < -1 || args[0] > 1) throw new CalcError('DOMAIN', 'acos принимает от -1 до 1');
        return cleanNumber(fromRad(Math.acos(args[0])));
      case 'atan':
        needArgs(1);
        return cleanNumber(fromRad(Math.atan(args[0])));
      case 'sqrt':
        needArgs(1);
        if (args[0] < 0) throw new CalcError('DOMAIN', 'Корень из отрицательного числа в обычной бухгалтерии не положен');
        return Math.sqrt(args[0]);
      case 'cbrt':
        needArgs(1);
        return Math.cbrt(args[0]);
      case 'abs':
        needArgs(1);
        return Math.abs(args[0]);
      case 'ln':
        needArgs(1);
        if (args[0] <= 0) throw new CalcError('DOMAIN', 'Логарифм определён для чисел > 0');
        return Math.log(args[0]);
      case 'log':
        needArgs(1);
        if (args[0] <= 0) throw new CalcError('DOMAIN', 'Логарифм определён для чисел > 0');
        return Math.log10(args[0]);
      case 'log2':
        needArgs(1);
        if (args[0] <= 0) throw new CalcError('DOMAIN', 'Логарифм определён для чисел > 0');
        return Math.log2(args[0]);
      case 'exp':
        needArgs(1);
        return Math.exp(args[0]);
      case 'floor':
        needArgs(1);
        return Math.floor(args[0]);
      case 'ceil':
        needArgs(1);
        return Math.ceil(args[0]);
      case 'round':
        needArgs(1);
        return Math.round(args[0]);
      case 'min':
        if (args.length < 1) throw new CalcError('SYNTAX', 'min() требует минимум 1 аргумент');
        return Math.min(...args);
      case 'max':
        if (args.length < 1) throw new CalcError('SYNTAX', 'max() требует минимум 1 аргумент');
        return Math.max(...args);
      default:
        throw new CalcError('SYNTAX', `Неизвестная функция ${name}`);
    }
  }
}

export function evaluateExpression(
  input: string,
  ctx: EvalContext = { ans: 0, mem: 0, angleMode: 'deg' }
): number {
  const tokens = tokenize(input);
  const parser = new Parser(tokens, ctx);
  return parser.parse();
}
