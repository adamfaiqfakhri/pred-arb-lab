import { expect, test } from 'vitest';
import { money, percent } from './format';

test('money puts the minus before the $ and never prints negative zero', () => {
  expect(money(-0.0937, 4)).toBe('-$0.0937');
  expect(money(-1e-12, 4)).toBe('$0.0000');
  expect(money(1234.5)).toBe('$1,234.50');
});

test('percent handles negative zero and huge values', () => {
  expect(percent(-0.0117)).toBe('-1.17%');
  expect(percent(-1e-9)).toBe('0%');
  expect(percent(17_700)).toBe('1.77M%');
});
