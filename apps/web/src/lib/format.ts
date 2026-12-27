// Turns domain values into Turkish text for the screen.

import { ageInMonths, daysBetween, toUtcDate } from '@bakim-defteri/domain/dates';
import type { IsoDate, Timestamp } from '@bakim-defteri/domain/types';
import { SHELTER_TIME_ZONE, today } from './clock';

const LOCALE = 'tr-TR';

/** Calendar days are UTC midnights; timestamps are shown in the shelter's time. */
const formatter = (options: Intl.DateTimeFormatOptions, timeZone = 'UTC') =>
  new Intl.DateTimeFormat(LOCALE, { ...options, timeZone });

const longDay = formatter({ day: 'numeric', month: 'long', year: 'numeric' });
const shortDay = formatter({ day: 'numeric', month: 'short' });
const shortDayWithYear = formatter({ day: 'numeric', month: 'short', year: 'numeric' });
const weekday = formatter({ weekday: 'long' });
const time = formatter({ hour: '2-digit', minute: '2-digit' }, SHELTER_TIME_ZONE);
const timestampDay = formatter({ day: 'numeric', month: 'short' }, SHELTER_TIME_ZONE);
const timestampDayWithYear = formatter(
  { day: 'numeric', month: 'short', year: 'numeric' },
  SHELTER_TIME_ZONE,
);
const year = formatter({ year: 'numeric' }, SHELTER_TIME_ZONE);

export const formatLong = (day: IsoDate) => longDay.format(toUtcDate(day));
export const formatWeekday = (day: IsoDate) => weekday.format(toUtcDate(day));

export function formatShort(day: IsoDate): string {
  const isThisYear = day.slice(0, 4) === today().slice(0, 4);
  return (isThisYear ? shortDay : shortDayWithYear).format(toUtcDate(day));
}

export function formatTimestamp(timestamp: Timestamp): string {
  const date = new Date(timestamp);
  const isThisYear = year.format(date) === today().slice(0, 4);
  return `${(isThisYear ? timestampDay : timestampDayWithYear).format(date)}, ${time.format(date)}`;
}

/** Describes a planned day relative to today, e.g. "3 gün gecikti". */
export function relativeDay(day: IsoDate, ref: IsoDate = today()): string {
  const diff = daysBetween(ref, day);
  if (diff === 0) return 'Bugün';
  if (diff === 1) return 'Yarın';
  if (diff === -1) return 'Dün';
  if (diff > 1) return `${diff} gün sonra`;
  return `${-diff} gün gecikti`;
}

export function ageText(estimatedBirth: string, ref: IsoDate = today()): string {
  const months = ageInMonths(estimatedBirth, ref);
  if (months < 1) return '1 aydan küçük';
  if (months < 12) return `${months} aylık`;
  const years = Math.floor(months / 12);
  return months % 12 >= 6 ? `${years},5 yaş` : `${years} yaş`;
}

export function formatQty(n: number): string {
  return n.toLocaleString(LOCALE, { maximumFractionDigits: 2 });
}
