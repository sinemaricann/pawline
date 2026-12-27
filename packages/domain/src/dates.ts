// Calendar arithmetic. Days are handled as UTC midnights, so results never
// depend on the timezone of the machine. Only `isoDateIn` needs a timezone.

import type { IsoDate } from './types';

const DAY_MS = 86_400_000;
const pad = (n: number) => String(n).padStart(2, '0');

/** The calendar day it is in `timeZone` at the given instant. */
export function isoDateIn(timeZone: string, instant: Date): IsoDate {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(instant);
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

/** UTC midnight of a calendar day. Format it with `timeZone: 'UTC'`. */
export function toUtcDate(day: IsoDate): Date {
  return new Date(`${day}T00:00:00Z`);
}

function fromUtcDate(date: Date): IsoDate {
  return date.toISOString().slice(0, 10);
}

export function addDays(day: IsoDate, days: number): IsoDate {
  return fromUtcDate(new Date(toUtcDate(day).getTime() + days * DAY_MS));
}

/** Days from `from` to `to`; negative when `to` is earlier. */
export function daysBetween(from: IsoDate, to: IsoDate): number {
  return Math.round((toUtcDate(to).getTime() - toUtcDate(from).getTime()) / DAY_MS);
}

export function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = toUtcDate(value);
  // An impossible day such as 30 February is either invalid or rolls over.
  return !Number.isNaN(date.getTime()) && fromUtcDate(date) === value;
}

const monthIndex = (yearMonth: string) =>
  Number(yearMonth.slice(0, 4)) * 12 + Number(yearMonth.slice(5, 7)) - 1;

/** Whole months from a birth month 'YYYY-MM' to the given day. */
export function ageInMonths(estimatedBirth: string, today: IsoDate): number {
  return monthIndex(today) - monthIndex(estimatedBirth);
}

export function ageParts(
  estimatedBirth: string,
  today: IsoDate,
): { years: number; months: number } {
  const total = Math.max(0, ageInMonths(estimatedBirth, today));
  return { years: Math.floor(total / 12), months: total % 12 };
}

/** The birth month for an age, or '' if the age is not a whole 0–30 years and 0–11 months. */
export function birthFromAge(years: number, months: number, today: IsoDate): string {
  const isValid =
    Number.isInteger(years) &&
    years >= 0 &&
    years <= 30 &&
    Number.isInteger(months) &&
    months >= 0 &&
    months <= 11;
  if (!isValid) return '';
  const birth = monthIndex(today) - (years * 12 + months);
  return `${Math.floor(birth / 12)}-${pad((birth % 12) + 1)}`;
}
