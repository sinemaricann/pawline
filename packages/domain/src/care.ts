import { createEvent, type Context } from './context';
import { addDays, isValidIsoDate } from './dates';
import { DomainError, type FieldErrors } from './errors';
import { careSchema, parseInput, type CareInput } from './schemas';
import type { Animal, CareRecord, HistoryEvent } from './types';

const MAX_PLANNED_AGE_DAYS = 365;

export interface CareResult {
  care: CareRecord;
  events: HistoryEvent[];
}

function careEvent(
  ctx: Context,
  kind: 'care-planned' | 'care-recorded' | 'care-completed' | 'care-reopened',
  care: CareRecord,
): HistoryEvent {
  const { animalId, type: careType, title } = care;
  return createEvent(ctx, { kind, animalId, careType, title });
}

export function addCare(ctx: Context, animal: Animal, input: CareInput): CareResult {
  const errors: FieldErrors = {};
  if (isValidIsoDate(input.date)) {
    if (input.status === 'completed' && input.date > ctx.today) {
      errors.date = { code: 'future-date' };
    } else if (
      input.status === 'planned' &&
      input.date < addDays(ctx.today, -MAX_PLANNED_AGE_DAYS)
    ) {
      errors.date = { code: 'too-old-date' };
    }
  }
  const details = parseInput(careSchema, input, errors);
  if (animal.closed) throw new DomainError('record-closed');

  const care: CareRecord = {
    ...details,
    ...(details.status === 'completed' ? { completedAt: details.date } : {}),
    id: ctx.newId(),
    animalId: animal.id,
    createdBy: ctx.actor,
    createdAt: ctx.now,
  };
  const kind = care.status === 'planned' ? 'care-planned' : 'care-recorded';
  return { care, events: [careEvent(ctx, kind, care)] };
}

/** Marks planned care as done today. Doing it twice changes nothing. */
export function completeCare(ctx: Context, care: CareRecord): CareResult {
  if (care.status === 'completed') return { care, events: [] };
  const next: CareRecord = {
    ...care,
    status: 'completed',
    completedAt: ctx.today,
    completedBy: ctx.actor,
  };
  return { care: next, events: [careEvent(ctx, 'care-completed', next)] };
}

/** Undoes `completeCare`. Care that was recorded as already done was never planned. */
export function reopenCare(ctx: Context, care: CareRecord): CareResult {
  if (care.status !== 'completed' || !care.completedBy) throw new DomainError('cannot-undo');
  const { completedAt: _completedAt, completedBy: _completedBy, ...rest } = care;
  const next: CareRecord = { ...rest, status: 'planned' };
  return { care: next, events: [careEvent(ctx, 'care-reopened', next)] };
}
