import { describe, expect, it } from 'vitest';
import type { AppData } from '../../apps/web/src/data/appData';
import * as commands from '../../apps/web/src/data/commands';
import { createSeed } from '../../apps/web/src/data/seed';
import { animalInput, errorsOf } from './fixtures';

// Commands read the real clock, so dates here are safely in the past.
const PAST = '2020-05-05';
const seed = createSeed('2026-06-15');

describe('sample data', () => {
  it('has quantities that match its movements', () => {
    for (const item of seed.stockItems) {
      const total = seed.movements
        .filter((m) => m.itemId === item.id)
        .reduce((sum, m) => sum + (m.type === 'in' ? m.quantity : -m.quantity), 0);
      expect(item.quantity, item.name).toBe(total);
    }
  });
});

describe('commands', () => {
  it('give each new animal the next free number of its intake year', () => {
    const input = animalInput({ intakeDate: PAST, estimatedBirth: '2019-01' });
    const add = (data: AppData) => commands.createAnimal(data, input, 'Ayşe').data;
    const { animals } = add(add(seed));
    expect(animals.slice(-2).map((a) => a.code)).toEqual(['BD-2020-001', 'BD-2020-002']);
  });

  it('report a missing name together with the other problems', () => {
    const valid = animalInput({ intakeDate: PAST, estimatedBirth: '2019-01' });
    const run = (input: typeof valid) => () => commands.createAnimal(seed, input, ' ');
    expect(errorsOf(run({ ...valid, name: '' }))).toEqual({
      enteredBy: 'required',
      name: 'required',
    });
    expect(errorsOf(run(valid))).toEqual({ enteredBy: 'required' });
  });

  it('refuse a second stock item with the same name', () => {
    const input = { category: 'food', unit: 'kg', minLevel: 1, initialQuantity: 0 } as const;
    const { name } = seed.stockItems[0];
    const run = () => commands.createStockItem(seed, { ...input, name }, 'Ayşe');
    expect(errorsOf(run)).toEqual({ name: 'duplicate-name' });
  });

  it('undo one change without losing a later one', () => {
    const planned = seed.care.find((c) => c.status === 'planned');
    if (!planned) throw new Error('The sample data has no planned care.');
    const item = seed.stockItems[0];
    const delivery = { type: 'in', quantity: 5, date: PAST, note: '' } as const;

    const completed = commands.completeCare(seed, planned.id, 'Ayşe');
    const { data: moved } = commands.addMovement(completed, item.id, delivery, 'Mehmet');
    const undone = commands.reopenCare(moved, planned.id, 'Ayşe');

    expect(undone.care.find((c) => c.id === planned.id)?.status).toBe('planned');
    expect(undone.stockItems[0].quantity).toBe(item.quantity + 5);
  });
});
