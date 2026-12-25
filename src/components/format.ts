import type { RiskLevel } from '../engine';

/** Minus goes before the $, and float noise that rounds to zero never shows as "-$0.0000". */
export function money(value: number, digits = 2): string {
  const abs = Math.abs(value);
  const negative = value < 0 && Number(abs.toFixed(digits)) !== 0;
  const text = abs.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  return `${negative ? '-' : ''}$${text}`;
}

export function percent(fraction: number): string {
  const value = Math.round(fraction * 1e4) / 100 || 0;
  const huge = Math.abs(value) >= 1e5;
  return `${value.toLocaleString('en-US', { maximumFractionDigits: 2, notation: huge ? 'compact' : 'standard' })}%`;
}

export const count = (value: number) => value.toLocaleString('en-US');

export const utc = (iso: string) =>
  `${new Date(iso).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short', hourCycle: 'h23', timeZone: 'UTC' })} UTC`;

/** Text color by sign, judged at the 4 decimals shown on screen. */
export function signColor(value: number): string {
  const rounded = Math.round(value * 1e4);
  return rounded > 0 ? 'text-profit' : rounded < 0 ? 'text-loss' : 'text-ink';
}

export const RISK_TEXT: Record<RiskLevel, string> = { RED: 'text-loss', AMBER: 'text-warn', GREEN: 'text-profit' };
