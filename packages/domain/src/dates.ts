import type { ISODate } from './types';

const pad = (n: number) => String(n).padStart(2, '0');

export function toISODate(d: Date): ISODate {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function today(): ISODate {
  return toISODate(new Date());
}

export function parseISODate(s: ISODate): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(s: ISODate, days: number): ISODate {
  const d = parseISODate(s);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

/** b - a, gün olarak. */
export function daysBetween(a: ISODate, b: ISODate): number {
  const ms = parseISODate(b).getTime() - parseISODate(a).getTime();
  return Math.round(ms / 86_400_000);
}

export function isValidISODate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = parseISODate(s);
  return toISODate(d) === s;
}

const longFmt = new Intl.DateTimeFormat('tr-TR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});
const shortFmt = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short' });
const shortYearFmt = new Intl.DateTimeFormat('tr-TR', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
const weekdayFmt = new Intl.DateTimeFormat('tr-TR', { weekday: 'long' });
const timeFmt = new Intl.DateTimeFormat('tr-TR', { hour: '2-digit', minute: '2-digit' });

export const formatLong = (s: ISODate) => longFmt.format(parseISODate(s));
export const formatWeekday = (s: ISODate) => weekdayFmt.format(parseISODate(s));
export function formatShort(s: ISODate): string {
  const d = parseISODate(s);
  return d.getFullYear() === new Date().getFullYear() ? shortFmt.format(d) : shortYearFmt.format(d);
}
export function formatTimestamp(ts: string): string {
  const d = new Date(ts);
  return `${formatShort(toISODate(d))}, ${timeFmt.format(d)}`;
}

/** Planlı bir tarihi bugüne göre insan diliyle anlatır. */
export function relativeDay(s: ISODate, ref: ISODate = today()): string {
  const diff = daysBetween(ref, s);
  if (diff === 0) return 'Bugün';
  if (diff === 1) return 'Yarın';
  if (diff === -1) return 'Dün';
  if (diff > 1) return `${diff} gün sonra`;
  return `${-diff} gün gecikti`;
}

/** 'YYYY-MM' tahmini doğum ayından okunur yaş metni. */
export function ageText(estimatedBirth: string, ref: ISODate = today()): string {
  const [by, bm] = estimatedBirth.split('-').map(Number);
  const r = parseISODate(ref);
  const months = (r.getFullYear() - by) * 12 + (r.getMonth() + 1 - bm);
  if (months < 1) return '1 aydan küçük';
  if (months < 12) return `${months} aylık`;
  const years = Math.floor(months / 12);
  const rest = months % 12;
  return rest >= 6 ? `${years},5 yaş` : `${years} yaş`;
}

export function birthFromAge(years: number, months: number, ref: ISODate = today()): string {
  const r = parseISODate(ref);
  r.setDate(1);
  r.setMonth(r.getMonth() - (years * 12 + months));
  return `${r.getFullYear()}-${pad(r.getMonth() + 1)}`;
}

export function ageParts(
  estimatedBirth: string,
  ref: ISODate = today(),
): { years: number; months: number } {
  const [by, bm] = estimatedBirth.split('-').map(Number);
  const r = parseISODate(ref);
  const total = Math.max(0, (r.getFullYear() - by) * 12 + (r.getMonth() + 1 - bm));
  return { years: Math.floor(total / 12), months: total % 12 };
}
