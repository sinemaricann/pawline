import {
  addCare,
  addMovement,
  addStockItem,
  closeAnimal,
  completeCare,
  createAnimal,
  criticalItems,
  isInShelter,
  pendingCare,
  recentEvents,
  reopenAnimal,
  setAdoptionStatus,
  stockQuantity,
  upcomingCare,
  updateAnimal,
  updateStockItem,
  ValidationError,
} from '@bakim-defteri/domain/ops';
import type { AppData } from '@bakim-defteri/domain/types';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { animalInput, careInput, emptyData, NOW, TODAY, USER } from './fixtures';

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

/** Runs `fn` and returns the names of the fields it rejected. */
function rejectedFields(fn: () => unknown): string[] {
  try {
    fn();
  } catch (e) {
    if (e instanceof ValidationError) return Object.keys(e.fields).sort();
    throw e;
  }
  throw new Error('Expected a ValidationError.');
}

function withAnimal(overrides = {}) {
  return createAnimal(emptyData(), animalInput(overrides), USER);
}

function withStock(initialQty: number, minLevel = 5) {
  return addStockItem(
    emptyData(),
    { name: 'Kuru mama', category: 'mama', unit: 'kg', minLevel },
    initialQty,
    USER,
  );
}

describe('createAnimal', () => {
  it('normalizes text and writes one log entry', () => {
    const { data, id } = createAnimal(
      emptyData(),
      animalInput({ name: '  Kara   Kız ', microchip: '900 000 000 000 001' }),
      `  ${USER} `,
    );
    expect(data.animals[0]).toMatchObject({ id, name: 'Kara Kız', microchip: '900000000000001' });
    expect(data.events).toHaveLength(1);
    expect(data.events[0]).toMatchObject({ kind: 'hayvan-kaydi', animalId: id, enteredBy: USER });
  });

  it('numbers records per intake year', () => {
    let data = emptyData();
    for (const intakeDate of ['2026-01-10', '2026-02-10', '2025-12-31']) {
      data = createAnimal(data, animalInput({ intakeDate }), USER).data;
    }
    expect(data.animals.map((a) => a.code)).toEqual(['BD-2026-001', 'BD-2026-002', 'BD-2025-001']);
  });

  it('accepts an intake today and rejects one tomorrow', () => {
    expect(() => withAnimal({ intakeDate: TODAY })).not.toThrow();
    expect(rejectedFields(() => withAnimal({ intakeDate: '2026-06-16' }))).toEqual(['intakeDate']);
  });

  it.each([
    ['empty name', { name: '   ' }, 'name'],
    ['long name', { name: 'x'.repeat(41) }, 'name'],
    ['impossible date', { intakeDate: '2026-02-30' }, 'intakeDate'],
    ['negative age', { ageYears: -1 }, 'age'],
    ['twelve months', { ageMonths: 12 }, 'age'],
    ['short microchip', { microchip: '12345' }, 'microchip'],
    ['long notes', { notes: 'x'.repeat(2001) }, 'notes'],
  ])('rejects %s', (_name, overrides, field) => {
    expect(rejectedFields(() => withAnimal(overrides))).toEqual([field]);
  });

  it('reports every invalid field at once', () => {
    const run = () => createAnimal(emptyData(), animalInput({ name: '' }), ' ');
    expect(rejectedFields(run)).toEqual(['enteredBy', 'name']);
  });
});

describe('updateAnimal', () => {
  it('returns the same data when nothing changed', () => {
    const { data, id } = withAnimal();
    expect(updateAnimal(data, id, animalInput(), USER)).toBe(data);
  });

  it('logs details, health and adoption changes separately', () => {
    const { data, id } = withAnimal();
    const next = updateAnimal(
      data,
      id,
      animalInput({ location: 'Revir', healthStatus: 'tedavide', adoptionStatus: 'hazir' }),
      USER,
    );
    expect(next.events.slice(1).map((e) => e.kind)).toEqual([
      'hayvan-duzenleme',
      'saglik-durumu',
      'sahiplendirme-durumu',
    ]);
  });

  it('keeps the record number and does not mutate its input', () => {
    const { data, id } = withAnimal();
    const before = structuredClone(data);
    const next = updateAnimal(data, id, animalInput({ name: 'Yeni' }), USER);
    expect(next.animals[0].code).toBe(data.animals[0].code);
    expect(data).toEqual(before);
  });
});

describe('adoption and closing', () => {
  it('logs a return after adoption', () => {
    const { data, id } = withAnimal();
    const adopted = setAdoptionStatus(data, id, 'sahiplendirildi', '', USER);
    const returned = setAdoptionStatus(adopted, id, 'hazir', 'Alerji', USER);
    expect(returned.events.at(-1)?.text).toContain('Sahiplendirmeden iade');
    expect(returned.events.at(-1)?.text).toContain('Not: Alerji');
  });

  it('counts only open, unadopted animals as in the shelter', () => {
    const { data, id } = withAnimal();
    const adopted = setAdoptionStatus(data, id, 'sahiplendirildi', '', USER);
    const closed = closeAnimal(data, id, 'nakil', TODAY, '', USER);
    expect([data, adopted, closed].map((d) => isInShelter(d.animals[0]))).toEqual([
      true,
      false,
      false,
    ]);
  });

  it('blocks adoption changes and new care on a closed record until it is reopened', () => {
    const { data, id } = withAnimal();
    const closed = closeAnimal(data, id, 'nakil', TODAY, '', USER);
    expect(() => setAdoptionStatus(closed, id, 'hazir', '', USER)).toThrow(ValidationError);
    expect(() => addCare(closed, careInput(id), USER)).toThrow(ValidationError);
    const reopened = reopenAnimal(closed, id, USER);
    expect(reopened.animals[0].closed).toBeUndefined();
    expect(() => addCare(reopened, careInput(id), USER)).not.toThrow();
  });

  it('rejects a closing date in the future', () => {
    const { data, id } = withAnimal();
    const run = () => closeAnimal(data, id, 'vefat', '2026-06-16', '', USER);
    expect(rejectedFields(run)).toEqual(['date']);
  });
});

describe('care', () => {
  it('does not allow completed care in the future', () => {
    const { data, id } = withAnimal();
    const input = careInput(id, { status: 'tamamlandi', date: '2026-06-16' });
    expect(rejectedFields(() => addCare(data, input, USER))).toEqual(['date']);
  });

  it('completes planned care once, recording who and when', () => {
    const { data, id } = withAnimal();
    const planned = addCare(data, careInput(id, { date: '2026-06-10', notes: 'İlk doz' }), USER);
    const done = completeCare(planned, planned.care[0].id, 'Ayşe', 'Sorunsuz');
    expect(done.care[0]).toMatchObject({
      status: 'tamamlandi',
      date: '2026-06-10',
      completedAt: TODAY,
      completedBy: 'Ayşe',
      notes: 'İlk doz\nSorunsuz',
    });
    expect(completeCare(done, done.care[0].id, 'Mehmet')).toBe(done);
  });

  it('splits planned care into pending and upcoming, ignoring closed records', () => {
    const { data, id } = withAnimal();
    let next: AppData = data;
    for (const date of ['2026-06-29', '2026-06-15', '2026-06-30', '2026-06-14', '2026-06-16']) {
      next = addCare(next, careInput(id, { date }), USER);
    }
    expect(pendingCare(next).map((c) => c.date)).toEqual(['2026-06-14', '2026-06-15']);
    expect(upcomingCare(next, 14).map((c) => c.date)).toEqual(['2026-06-16', '2026-06-29']);

    const closed = closeAnimal(next, id, 'diger', TODAY, '', USER);
    expect(pendingCare(closed)).toEqual([]);
    expect(upcomingCare(closed, 14)).toEqual([]);
  });
});

describe('stock', () => {
  it('records the starting quantity as a movement', () => {
    const { data, id } = withStock(12.5);
    expect(data.movements).toHaveLength(1);
    expect(stockQuantity(data, id)).toBe(12.5);
    expect(withStock(0).data.movements).toHaveLength(0);
  });

  it('can be emptied but never goes below zero', () => {
    const { data, id } = withStock(10);
    const takeOut = (qty: number) => addMovement(data, id, 'cikis', qty, TODAY, '', USER);
    expect(stockQuantity(takeOut(10), id)).toBe(0);
    expect(rejectedFields(() => takeOut(10.01))).toEqual(['quantity']);
  });

  it('adds decimals without floating point drift', () => {
    const { data, id } = withStock(0.1);
    const next = addMovement(data, id, 'giris', 0.2, TODAY, '', USER);
    expect(stockQuantity(next, id)).toBe(0.3);
  });

  it.each([0, -1, Number.NaN, 1.005])('rejects a quantity of %s', (qty) => {
    const { data, id } = withStock(10);
    const run = () => addMovement(data, id, 'giris', qty, TODAY, '', USER);
    expect(rejectedFields(run)).toEqual(['quantity']);
  });

  it('is critical at the minimum level, not only below it', () => {
    expect(criticalItems(withStock(5, 5).data)).toHaveLength(1);
    expect(criticalItems(withStock(5.01, 5).data)).toHaveLength(0);
  });

  it('treats product names as equal regardless of Turkish letter case', () => {
    const input = { category: 'ilac', unit: 'kutu', minLevel: 0 } as const;
    const { data } = addStockItem(emptyData(), { ...input, name: 'İLAÇ ılık' }, 0, USER);
    const run = () => addStockItem(data, { ...input, name: 'ilaç ILIK' }, 0, USER);
    expect(rejectedFields(run)).toEqual(['name']);
  });

  it('locks the unit once there are movements', () => {
    const { data, id } = withStock(10);
    const input = { name: 'Kuru mama', category: 'mama', unit: 'paket', minLevel: 5 } as const;
    expect(rejectedFields(() => updateStockItem(data, id, input, USER))).toEqual(['unit']);

    const unused = withStock(0);
    expect(updateStockItem(unused.data, unused.id, input, USER).stockItems[0].unit).toBe('paket');
  });
});

describe('recentEvents', () => {
  it('returns the newest entries first', () => {
    const { data, id } = withAnimal();
    vi.setSystemTime(new Date(NOW.getTime() + 60_000));
    const next = addCare(data, careInput(id), USER);
    expect(recentEvents(next, 1).map((e) => e.kind)).toEqual(['bakim-planlandi']);
  });
});
