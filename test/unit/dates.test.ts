import {
  addDays,
  ageParts,
  birthFromAge,
  daysBetween,
  isoDateIn,
  isValidIsoDate,
} from '@bakim-defteri/domain/dates';
import { describe, expect, it } from 'vitest';

const REF = '2026-06-15';

describe('calendar days', () => {
  it('depend on the timezone asked for, not on the machine', () => {
    const instant = new Date('2026-06-14T21:30:00Z');
    expect(isoDateIn('Europe/Istanbul', instant)).toBe('2026-06-15');
    expect(isoDateIn('UTC', instant)).toBe('2026-06-14');
  });

  it('cross month, year and leap day boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(daysBetween('2026-12-31', '2027-01-02')).toBe(2);
    expect(daysBetween('2027-01-02', '2026-12-31')).toBe(-2);
  });

  it.each([
    ['2028-02-29', true],
    ['2026-02-29', false],
    ['2026-13-01', false],
    ['2026-6-1', false],
    ['', false],
  ])('%j is valid: %s', (value, expected) => {
    expect(isValidIsoDate(value)).toBe(expected);
  });
});

describe('estimated age', () => {
  it('converts to a birth month and back without loss', () => {
    expect(birthFromAge(2, 7, REF)).toBe('2023-11');
    expect(ageParts('2023-11', REF)).toEqual({ years: 2, months: 7 });
    expect(birthFromAge(0, 6, REF)).toBe('2025-12');
    // The 31st must not spill into the following month.
    expect(birthFromAge(0, 1, '2026-03-31')).toBe('2026-02');
  });

  it.each([
    [-1, 0],
    [31, 0],
    [1, 12],
    [1.5, 0],
    [Number.NaN, 0],
  ])('has no birth month for %s years and %s months', (years, months) => {
    expect(birthFromAge(years, months, REF)).toBe('');
  });
});
