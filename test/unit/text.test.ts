import { closeAnimal, setAdoptionStatus } from '@bakim-defteri/domain/animals';
import { DomainError, ValidationError } from '@bakim-defteri/domain/errors';
import { addMovement } from '@bakim-defteri/domain/stock';
import { describe, expect, it } from 'vitest';
import { errorText } from '../../apps/web/src/lib/errorText';
import { eventText } from '../../apps/web/src/lib/eventText';
import { ageText, formatTimestamp, relativeDay } from '../../apps/web/src/lib/format';
import { contextAt, newAnimal, newItem, TODAY } from './fixtures';

const ctx = contextAt();

describe('dates on screen', () => {
  it.each([
    ['2026-06-15', 'Bugün'],
    ['2026-06-16', 'Yarın'],
    ['2026-06-14', 'Dün'],
    ['2026-06-20', '5 gün sonra'],
    ['2026-06-10', '5 gün gecikti'],
  ])('describe %s as %s', (day, expected) => {
    expect(relativeDay(day, TODAY)).toBe(expected);
  });

  it.each([
    ['2026-06', '1 aydan küçük'],
    ['2025-07', '11 aylık'],
    ['2025-06', '1 yaş'],
    ['2024-12', '1,5 yaş'],
  ])('describe a birth month of %s as %s', (birth, expected) => {
    expect(ageText(birth, TODAY)).toBe(expected);
  });

  it('show timestamps in shelter time', () => {
    expect(formatTimestamp('2020-06-14T21:30:00.000Z')).toBe('15 Haz 2020, 00:30');
  });
});

describe('activity log text', () => {
  it('words a return after adoption, with its note', () => {
    const adopted = setAdoptionStatus(ctx, newAnimal(), { status: 'adopted', note: '' }).animal;
    const { events } = setAdoptionStatus(ctx, adopted, { status: 'ready', note: 'Alerji' });
    expect(eventText(events[0])).toBe(
      'Sahiplendirmeden iade: Sahiplendirildi → Sahiplendirmeye hazır. Not: Alerji',
    );
  });

  it('words closing and stock movements', () => {
    const closing = { reason: 'transfer', date: TODAY, note: '' } as const;
    const movement = { type: 'out', quantity: 2.5, date: TODAY, note: '' } as const;
    const { events: closed } = closeAnimal(ctx, newAnimal(), closing);
    const { events: moved } = addMovement(ctx, newItem(10), movement);
    expect(eventText(closed[0])).toBe('Kayıt kapatıldı (Başka kuruma nakil).');
    expect(eventText(moved[0])).toBe('Çıkış: 2,5 kg Kuru mama.');
  });
});

describe('error text', () => {
  it('names the limit or the amount available', () => {
    const error = new ValidationError({
      name: { code: 'too-long', limit: 40 },
      quantity: { code: 'insufficient-stock', limit: 7.5 },
    });
    expect(errorText(error)?.fields).toEqual({
      name: 'En fazla 40 karakter olabilir.',
      quantity: 'Stokta 7,5 var; bundan fazla çıkış yapılamaz.',
    });
  });

  it('explains a conflicting edit, and leaves unknown errors alone', () => {
    expect(errorText(new DomainError('stale'))?.message).toContain('siz düzenlerken');
    expect(errorText(new Error('bug'))).toBeNull();
  });
});
