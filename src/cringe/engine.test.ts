import { describe, expect, it } from 'vitest';
import { CalcError } from '../core/math';
import { evaluateErrorCringe, evaluateResultCringe } from './engine';

describe('cringe engine', () => {
  it('roasts 2+2 and issues fiscal receipt in 1c theme', () => {
    const res = evaluateResultCringe('2 + 2', 4, '4', '1c');
    expect(res.mood).toBe('shame');
    expect(res.cringeDelta).toBeGreaterThan(15);
    expect(res.achievement).toBe('Пальцы кончились');
    expect(res.receiptLines?.length).toBeGreaterThan(3);
  });

  it('roasts self-subtraction, self-division, echo number, and 2+2*2 priority test', () => {
    expect(evaluateResultCringe('125 - 125', 0, '0', '1c').achievement).toBe('Мастер обнуления');
    expect(evaluateResultCringe('77 / 77', 1, '1', 'keygen').achievement).toBe('Капитан Единица');
    expect(evaluateResultCringe('5', 5, '5', 'casino').achievement).toBe('Сам себе эхо');
    expect(evaluateResultCringe('2 + 2 * 2', 6, '6', 'kawaii').achievement).toBe('Знаток приоритета');
    expect(evaluateResultCringe('20 + 30', 50, '50', '1c').achievement).toBe('Считаю сдачу');
  });

  it('triggers ghoul easter egg on 1000-7', () => {
    const res = evaluateResultCringe('1000 - 7', 993, '993', 'keygen');
    expect(res.achievement).toBe('Калькулятор-гуль');
    expect(res.specialEffect).toBe('crack');
  });

  it('triggers nuclear alarm on division by zero', () => {
    const err = new CalcError('DIV_ZERO', 'div zero');
    const res = evaluateErrorCringe('5 / 0', err, '1c');
    expect(res.mood).toBe('panic');
    expect(res.specialEffect).toBe('alarm');
  });
});
