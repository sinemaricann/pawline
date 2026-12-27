// Every rule takes the records it needs and returns the records to save plus the
// log entries to write with them. A returned empty `events` means nothing changed.

import { createEvent, type Context } from './context';
import { ageInMonths } from './dates';
import { DomainError, type FieldErrors } from './errors';
import {
  adoptionChangeSchema,
  adoptionRevertSchema,
  animalDetailsSchema,
  closeAnimalSchema,
  newAnimalSchema,
  parseInput,
  type AdoptionChangeInput,
  type AdoptionRevertInput,
  type AnimalDetailsInput,
  type CloseAnimalInput,
  type NewAnimalInput,
} from './schemas';
import type { AdoptionStatus, Animal, AnimalField, HistoryEvent, IsoDate } from './types';

const CODE_PREFIX = 'BD';
const MAX_AGE_MONTHS = 30 * 12 + 11;

export interface AnimalResult {
  animal: Animal;
  events: HistoryEvent[];
}

const detailRules =
  (ctx: Context) =>
  (valid: { intakeDate?: IsoDate; estimatedBirth?: string }): FieldErrors => {
    const errors: FieldErrors = {};
    if (valid.intakeDate && valid.intakeDate > ctx.today) {
      errors.intakeDate = { code: 'future-date' };
    }
    if (valid.estimatedBirth) {
      const age = ageInMonths(valid.estimatedBirth, ctx.today);
      if (age < 0 || age > MAX_AGE_MONTHS) errors.estimatedBirth = { code: 'invalid-age' };
    }
    return errors;
  };

/** `sequence` is the next free number for the intake year, starting at 1. */
export function createAnimal(ctx: Context, input: NewAnimalInput, sequence: number): AnimalResult {
  const details = parseInput(newAnimalSchema, input, detailRules(ctx));
  const year = details.intakeDate.slice(0, 4);
  const animal: Animal = {
    ...details,
    id: ctx.newId(),
    code: `${CODE_PREFIX}-${year}-${String(sequence).padStart(3, '0')}`,
    version: 1,
    createdAt: ctx.now,
    updatedAt: ctx.now,
  };
  const { id: animalId, name, code } = animal;
  return { animal, events: [createEvent(ctx, { kind: 'animal-created', animalId, name, code })] };
}

const LOGGED_FIELDS: readonly AnimalField[] = [
  'name',
  'species',
  'sex',
  'estimatedBirth',
  'intakeDate',
  'location',
  'microchip',
  'sterilized',
  'notes',
  'art',
  'photo',
];

/**
 * Edits the details. Adoption status is left out on purpose: a form opened
 * earlier must not overwrite a status a colleague has changed since.
 */
export function updateAnimal(
  ctx: Context,
  animal: Animal,
  input: AnimalDetailsInput,
  expectedVersion: number,
): AnimalResult {
  const details = parseInput(animalDetailsSchema, input, detailRules(ctx));
  if (animal.version !== expectedVersion) throw new DomainError('stale');
  const next: Animal = {
    ...animal,
    ...details,
    photo: details.photo,
    version: animal.version + 1,
    updatedAt: ctx.now,
  };

  const events: HistoryEvent[] = [];
  const fields = LOGGED_FIELDS.filter(
    (field) => JSON.stringify(animal[field]) !== JSON.stringify(next[field]),
  );
  if (fields.length > 0) {
    events.push(createEvent(ctx, { kind: 'animal-updated', animalId: animal.id, fields }));
  }
  if (animal.healthStatus !== next.healthStatus) {
    events.push(
      createEvent(ctx, {
        kind: 'health-changed',
        animalId: animal.id,
        from: animal.healthStatus,
        to: next.healthStatus,
      }),
    );
  }
  return events.length > 0 ? { animal: next, events } : { animal, events };
}

function withAdoptionStatus(
  ctx: Context,
  animal: Animal,
  kind: 'adoption-changed' | 'adoption-reverted',
  to: AdoptionStatus,
  note: string,
): AnimalResult {
  const event = createEvent(ctx, {
    kind,
    animalId: animal.id,
    from: animal.adoptionStatus,
    to,
    note,
  });
  return { animal: { ...animal, adoptionStatus: to, updatedAt: ctx.now }, events: [event] };
}

export function setAdoptionStatus(
  ctx: Context,
  animal: Animal,
  input: AdoptionChangeInput,
): AnimalResult {
  const { status, note } = parseInput(adoptionChangeSchema, input);
  if (animal.closed) throw new DomainError('record-closed');
  if (animal.adoptionStatus === status) return { animal, events: [] };
  return withAdoptionStatus(ctx, animal, 'adoption-changed', status, note);
}

/** Undoes a change from `previous` to `current`, unless the status has moved on since. */
export function revertAdoptionStatus(
  ctx: Context,
  animal: Animal,
  input: AdoptionRevertInput,
): AnimalResult {
  const change = parseInput(adoptionRevertSchema, input);
  if (animal.closed || animal.adoptionStatus !== change.current) {
    throw new DomainError('cannot-undo');
  }
  return withAdoptionStatus(ctx, animal, 'adoption-reverted', change.previous, '');
}

/** Records are never deleted, only closed. */
export function closeAnimal(ctx: Context, animal: Animal, input: CloseAnimalInput): AnimalResult {
  const closed = parseInput(closeAnimalSchema, input, ({ date }): FieldErrors =>
    date && date > ctx.today ? { date: { code: 'future-date' } } : {},
  );
  if (animal.closed) throw new DomainError('record-closed');
  const { reason, note } = closed;
  return {
    animal: { ...animal, closed, updatedAt: ctx.now },
    events: [createEvent(ctx, { kind: 'animal-closed', animalId: animal.id, reason, note })],
  };
}

export function reopenAnimal(ctx: Context, animal: Animal): AnimalResult {
  if (!animal.closed) return { animal, events: [] };
  const { closed: _closed, ...open } = animal;
  return {
    animal: { ...open, updatedAt: ctx.now },
    events: [createEvent(ctx, { kind: 'animal-reopened', animalId: animal.id })],
  };
}
