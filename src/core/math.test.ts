import { describe, expect, it } from 'vitest';
import { CalcError, evaluateExpression } from './math';
import { formatDevBases, formatResult, renderAsciiBig } from './format';
import { formatChainedInsert } from '../tty/app';

describe('math engine', () => {
  it('handles operator precedence and parentheses', () => {
    expect(evaluateExpression('2 + 2 * 2')).toBe(6);
    expect(evaluateExpression('(2 + 2) * 2')).toBe(8);
    expect(evaluateExpression('2 ^ 3 ^ 2')).toBe(512);
    expect(evaluateExpression('-3^2')).toBe(-9);
    expect(evaluateExpression('(-3)^2')).toBe(9);
  });

  it('fixes floating point artifacts like 0.1 + 0.2', () => {
    expect(evaluateExpression('0.1 + 0.2')).toBe(0.3);
  });

  it('supports implicit multiplication and constants', () => {
    expect(evaluateExpression('2(3+4)')).toBe(14);
    expect(evaluateExpression('2pi')).toBeCloseTo(Math.PI * 2, 10);
  });

  it('supports percentage vs modulo cleanly', () => {
    expect(evaluateExpression('50%')).toBe(0.5);
    expect(evaluateExpression('50% * 200')).toBe(100);
    expect(evaluateExpression('10 % 3')).toBe(1);
    expect(evaluateExpression('10 mod 3')).toBe(1);
  });

  it('supports trigonometry in deg and rad', () => {
    expect(evaluateExpression('sin(30)', { ans: 0, mem: 0, angleMode: 'deg' })).toBe(0.5);
    expect(evaluateExpression('sin(180)', { ans: 0, mem: 0, angleMode: 'deg' })).toBe(0);
    expect(evaluateExpression('cos(pi)', { ans: 0, mem: 0, angleMode: 'rad' })).toBe(-1);
  });

  it('supports factorial, logs, ans, mem, and programmer bases', () => {
    expect(evaluateExpression('5!')).toBe(120);
    expect(evaluateExpression('log(1000)')).toBe(3);
    expect(evaluateExpression('ans * 3 + mem', { ans: 4, mem: 2, angleMode: 'deg' })).toBe(14);
    expect(evaluateExpression('0xFF + 0b101')).toBe(260);
    expect(evaluateExpression('12 & 10')).toBe(8);
    expect(evaluateExpression('1 << 4')).toBe(16);
  });

  it('throws specific CalcError codes for division by zero', () => {
    expect(() => evaluateExpression('5 / 0')).toThrowError(CalcError);
    try {
      evaluateExpression('0 / 0');
    } catch (e) {
      expect((e as CalcError).code).toBe('DIV_ZERO_ZERO');
    }
    try {
      evaluateExpression('42 / 0');
    } catch (e) {
      expect((e as CalcError).code).toBe('DIV_ZERO');
    }
  });
});

describe('formatters', () => {
  it('formats dev bases and ascii art', () => {
    expect(formatResult(0.1 + 0.2)).toBe('0.3');
    expect(formatDevBases(255)).toEqual({
      dec: '255',
      hex: '0xFF',
      bin: '0b1111 1111',
      oct: '0o377',
      note: undefined
    });
    const art = renderAsciiBig('42');
    expect(art.split('\n')).toHaveLength(5);
  });

  it('chains operators onto ans when input is empty after a calculation', () => {
    expect(formatChainedInsert('', '+', true)).toBe('ans + ');
    expect(formatChainedInsert('', ' * ', true)).toBe('ans * ');
    expect(formatChainedInsert('', '!', true)).toBe('ans!');
    expect(formatChainedInsert('', '5', true)).toBe('5');
    expect(formatChainedInsert('10', '+', true)).toBe('+');
    expect(formatChainedInsert('', '+', false)).toBe('+');
  });
});
