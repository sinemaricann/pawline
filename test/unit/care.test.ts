import { closeAnimal } from '@bakim-defteri/domain/animals';
import { addCare, completeCare, reopenCare } from '@bakim-defteri/domain/care';
import { pendingCare, upcomingCare } from '@bakim-defteri/domain/selectors';
import { describe, expect, it } from 'vitest';
import { careInput, contextAt, errorsOf, newAnimal, TODAY, TOMORROW } from './fixtures';

const ctx = contextAt();
const animal = newAnimal();
const closed = closeAnimal(ctx, animal, { reason: 'other', date: TODAY, note: '' }).animal;

describe('addCare', () => {
  it('distinguishes planned care from care already done', () => {
    const planned = addCare(ctx, animal, careInput({ date: TOMORROW }));
    const done = addCare(ctx, animal, careInput({ status: 'completed', date: '2026-06-01' }));
    expect(planned.events[0].kind).toBe('care-planned');
    expect(planned.care).not.toHaveProperty('completedAt');
    expect(done.events[0].kind).toBe('care-recorded');
    expect(done.care.completedAt).toBe('2026-06-01');
  });

  it.each([
    ['done in the future', { status: 'completed', date: TOMORROW }, { date: 'future-date' }],
    ['planned over a year ago', { date: '2025-06-14' }, { date: 'too-old-date' }],
    ['without a title', { title: ' ' }, { title: 'required' }],
  ] as const)('refuses care %s', (_name, overrides, expected) => {
    expect(errorsOf(() => addCare(ctx, animal, careInput(overrides)))).toEqual(expected);
  });

  it('refuses care for a closed record', () => {
    expect(errorsOf(() => addCare(ctx, closed, careInput()))).toBe('record-closed');
  });
});

describe('completing care', () => {
  const { care: planned } = addCare(ctx, animal, careInput({ date: '2026-06-10' }));
  const { care: done } = completeCare(contextAt(undefined, 'Mehmet'), planned);

  it('records who did it and when, keeping the planned day', () => {
    expect(done).toMatchObject({
      status: 'completed',
      date: '2026-06-10',
      completedAt: TODAY,
      completedBy: { name: 'Mehmet' },
      createdBy: { name: 'Ayşe' },
    });
  });

  it('keeps the first person when two people tap it', () => {
    expect(completeCare(ctx, done)).toEqual({ care: done, events: [] });
  });

  it('can be undone, leaving no trace on the record', () => {
    const { care, events } = reopenCare(ctx, done);
    expect(care).toEqual(planned);
    expect(events[0].kind).toBe('care-reopened');
    expect(errorsOf(() => reopenCare(ctx, care))).toBe('cannot-undo');
  });

  it('cannot turn care recorded as done into planned care', () => {
    const { care } = addCare(ctx, animal, careInput({ status: 'completed' }));
    expect(errorsOf(() => reopenCare(ctx, care))).toBe('cannot-undo');
  });
});

describe('care lists', () => {
  const days = ['2026-06-29', '2026-06-15', '2026-06-30', '2026-06-14', '2026-06-16'];
  const care = days.map((date) => addCare(ctx, animal, careInput({ date })).care);

  it('splits planned care into pending and upcoming, in date order', () => {
    const data = { animals: [animal], care };
    expect(pendingCare(data, TODAY).map((c) => c.date)).toEqual(['2026-06-14', '2026-06-15']);
    expect(upcomingCare(data, 14, TODAY).map((c) => c.date)).toEqual(['2026-06-16', '2026-06-29']);
  });

  it('leaves out closed records', () => {
    const data = { animals: [closed], care };
    expect([...pendingCare(data, TODAY), ...upcomingCare(data, 14, TODAY)]).toEqual([]);
  });
});
