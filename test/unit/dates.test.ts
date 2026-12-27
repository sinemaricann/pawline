import {
  addDays,
  ageParts,
  ageText,
  birthFromAge,
  daysBetween,
  isValidISODate,
  relativeDay,
  today,
} from '@bakim-defteri/domain/dates';
import { afterEach, describe, expect, it, vi } from 'vitest';

const REF = '2026-06-15';

afterEach(() => {
  vi.useRealTimers();
});

describe('calendar dates', () => {
  it('uses the local day just after midnight, when UTC is still on the day before', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-06-15T00:30:00+03:00'));
    expect(today()).toBe('2026-06-15');
  });

  it('crosses month, year and leap day boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(daysBetween('2026-12-31', '2027-01-02')).toBe(2);
  });

  it.each([
    ['2028-02-29', true],
    ['2026-02-29', false],
    ['2026-13-01', false],
    ['2026-6-1', false],
    ['', false],
  ])('validates %j as %s', (value, expected) => {
    expect(isValidISODate(value)).toBe(expected);
  });
});

describe('relativeDay', () => {
  it.each([
    ['2026-06-15', 'Bugün'],
    ['2026-06-16', 'Yarın'],
    ['2026-06-14', 'Dün'],
    ['2026-06-20', '5 gün sonra'],
    ['2026-06-10', '5 gün gecikti'],
  ])('describes %s as %s', (date, expected) => {
    expect(relativeDay(date, REF)).toBe(expected);
  });
});

describe('estimated age', () => {
  it.each([
    ['2026-06', '1 aydan küçük'],
    ['2025-07', '11 aylık'],
    ['2025-06', '1 yaş'],
    ['2024-12', '1,5 yaş'],
  ])('describes a birth month of %s as %s', (birth, expected) => {
    expect(ageText(birth, REF)).toBe(expected);
  });

  it('converts between age and birth month without loss', () => {
    expect(birthFromAge(2, 7, REF)).toBe('2023-11');
    expect(ageParts('2023-11', REF)).toEqual({ years: 2, months: 7 });
    // The 31st must not spill into the following month.
    expect(birthFromAge(0, 1, '2026-03-31')).toBe('2026-02');
  });
});
