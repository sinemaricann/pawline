import {
  closeAnimal,
  createAnimal,
  reopenAnimal,
  revertAdoptionStatus,
  setAdoptionStatus,
  updateAnimal,
} from '@bakim-defteri/domain/animals';
import { isInShelter } from '@bakim-defteri/domain/selectors';
import { describe, expect, it } from 'vitest';
import { animalInput, contextAt, errorsOf, newAnimal, NOW, TODAY, TOMORROW } from './fixtures';

const ctx = contextAt();
const closing = { reason: 'transfer', date: TODAY, note: '' } as const;

describe('createAnimal', () => {
  it('normalizes text and logs who added it', () => {
    const input = animalInput({ name: '  Kara   Kız ', microchip: '900 000 000 000 001' });
    const { animal, events } = createAnimal(ctx, input, 7);
    expect(animal).toMatchObject({
      name: 'Kara Kız',
      microchip: '900000000000001',
      code: 'BD-2026-007',
      version: 1,
      createdAt: NOW,
    });
    expect(events).toEqual([
      expect.objectContaining({ kind: 'animal-created', animalId: animal.id, by: ctx.actor }),
    ]);
  });

  it('puts the intake year in the record number', () => {
    const { animal } = createAnimal(ctx, animalInput({ intakeDate: '2025-12-31' }), 1);
    expect(animal.code).toBe('BD-2025-001');
  });

  it('accepts an intake today and refuses one tomorrow', () => {
    expect(newAnimal({ intakeDate: TODAY }).intakeDate).toBe(TODAY);
    expect(errorsOf(() => newAnimal({ intakeDate: TOMORROW }))).toEqual({
      intakeDate: 'future-date',
    });
  });

  it('uses the day in Istanbul just after midnight, when it is still yesterday in UTC', () => {
    const justAfterMidnight = contextAt('2026-06-15T21:30:00.000Z');
    expect(justAfterMidnight.today).toBe(TOMORROW);
    const input = animalInput({ intakeDate: TOMORROW });
    expect(() => createAnimal(justAfterMidnight, input, 1)).not.toThrow();
  });

  it.each([
    ['an empty name', { name: '   ' }, { name: 'required' }],
    ['a long name', { name: 'x'.repeat(41) }, { name: 'too-long' }],
    ['an impossible date', { intakeDate: '2026-02-30' }, { intakeDate: 'invalid-date' }],
    ['a missing age', { estimatedBirth: '' }, { estimatedBirth: 'invalid-age' }],
    ['a birth in the future', { estimatedBirth: '2026-07' }, { estimatedBirth: 'invalid-age' }],
    ['an age over 30', { estimatedBirth: '1995-06' }, { estimatedBirth: 'invalid-age' }],
    ['a short microchip', { microchip: '12345' }, { microchip: 'invalid-microchip' }],
    ['long notes', { notes: 'x'.repeat(2001) }, { notes: 'too-long' }],
  ])('refuses %s', (_name, overrides, expected) => {
    expect(errorsOf(() => newAnimal(overrides))).toEqual(expected);
  });

  it('reports every problem at once', () => {
    expect(errorsOf(() => newAnimal({ name: '', intakeDate: TOMORROW }))).toEqual({
      name: 'required',
      intakeDate: 'future-date',
    });
  });

  it('refuses values a form would never send', () => {
    const forged = { species: 'dragon', adoptionStatus: 'adopted' } as object;
    expect(errorsOf(() => newAnimal(forged))).toEqual({
      species: 'invalid-value',
      adoptionStatus: 'invalid-value',
    });
  });

  it('ignores fields that are not part of the input', () => {
    const forged = { ...animalInput(), code: 'BD-1', closed: closing, extra: true };
    const { animal } = createAnimal(ctx, forged, 1);
    expect(animal.code).toBe('BD-2026-001');
    expect(animal).not.toHaveProperty('closed');
    expect(animal).not.toHaveProperty('extra');
  });
});

describe('updateAnimal', () => {
  const animal = newAnimal();

  it('changes nothing when nothing was edited', () => {
    expect(updateAnimal(ctx, animal, animalInput(), 1)).toEqual({ animal, events: [] });
  });

  it('logs edited details and a health change separately', () => {
    const input = animalInput({ location: 'Revir', healthStatus: 'treatment' });
    const { animal: next, events } = updateAnimal(ctx, animal, input, 1);
    expect(next).toMatchObject({ location: 'Revir', code: animal.code, version: 2 });
    expect(events).toEqual([
      expect.objectContaining({ kind: 'animal-updated', fields: ['location'] }),
      expect.objectContaining({ kind: 'health-changed', from: 'healthy', to: 'treatment' }),
    ]);
  });

  it('refuses the second of two people who edited the same version', () => {
    const first = updateAnimal(ctx, animal, animalInput({ name: 'Ada' }), 1).animal;
    const second = () => updateAnimal(ctx, first, animalInput({ name: 'Bora' }), 1);
    expect(errorsOf(second)).toBe('stale');
  });

  it('keeps an adoption status a colleague changed while the form was open', () => {
    const { animal: adopted } = setAdoptionStatus(ctx, animal, { status: 'adopted', note: '' });
    const saved = updateAnimal(ctx, adopted, animalInput({ name: 'Ada' }), 1).animal;
    expect(saved).toMatchObject({ name: 'Ada', adoptionStatus: 'adopted' });
  });

  it('can remove a photo', () => {
    const withPhoto = newAnimal({ photo: 'data:image/jpeg;base64,AA' });
    const { animal: next, events } = updateAnimal(ctx, withPhoto, animalInput(), 1);
    expect(next.photo).toBeUndefined();
    expect(events).toEqual([expect.objectContaining({ fields: ['photo'] })]);
  });
});

describe('adoption', () => {
  const change = { previous: 'not-ready', current: 'adopted' } as const;
  const adopted = setAdoptionStatus(ctx, newAnimal(), { status: 'adopted', note: ' Yeni  aile ' });

  it('logs the change with its note', () => {
    expect(adopted.events).toEqual([
      expect.objectContaining({
        kind: 'adoption-changed',
        from: 'not-ready',
        to: 'adopted',
        note: 'Yeni aile',
      }),
    ]);
  });

  it('can be undone', () => {
    const { animal, events } = revertAdoptionStatus(ctx, adopted.animal, change);
    expect(animal.adoptionStatus).toBe('not-ready');
    expect(events[0].kind).toBe('adoption-reverted');
  });

  it('cannot be undone after a colleague changed it again', () => {
    const later = setAdoptionStatus(ctx, adopted.animal, { status: 'ready', note: '' }).animal;
    expect(errorsOf(() => revertAdoptionStatus(ctx, later, change))).toBe('cannot-undo');
  });
});

describe('closing', () => {
  const animal = newAnimal();
  const { animal: closed } = closeAnimal(ctx, animal, closing);

  it('counts only open animals that were not adopted as in the shelter', () => {
    const { animal: adopted } = setAdoptionStatus(ctx, animal, { status: 'adopted', note: '' });
    expect([animal, adopted, closed].map(isInShelter)).toEqual([true, false, false]);
  });

  it('blocks adoption changes and closing again until it is reopened', () => {
    const change = { status: 'ready', note: '' } as const;
    expect(errorsOf(() => setAdoptionStatus(ctx, closed, change))).toBe('record-closed');
    expect(errorsOf(() => closeAnimal(ctx, closed, closing))).toBe('record-closed');

    const { animal: reopened } = reopenAnimal(ctx, closed);
    expect(reopened).toEqual(animal);
    expect(() => setAdoptionStatus(ctx, reopened, change)).not.toThrow();
  });

  it('refuses a date in the future', () => {
    const run = () => closeAnimal(ctx, animal, { ...closing, date: TOMORROW });
    expect(errorsOf(run)).toEqual({ date: 'future-date' });
  });
});
