import { criticalItems } from '@bakim-defteri/domain/selectors';
import {
  addMovement,
  createStockItem,
  reverseMovement,
  updateStockItem,
} from '@bakim-defteri/domain/stock';
import { nameKey } from '@bakim-defteri/domain/text';
import type { MovementType, StockItem } from '@bakim-defteri/domain/types';
import { describe, expect, it } from 'vitest';
import { contextAt, errorsOf, newItem, TODAY, TOMORROW } from './fixtures';

const ctx = contextAt();
const input = { name: 'Kuru mama', category: 'food', unit: 'kg', minLevel: 5 } as const;

function move(item: StockItem, type: MovementType, quantity: number, date = TODAY) {
  return addMovement(ctx, item, { type, quantity, date, note: '' });
}

describe('stock items', () => {
  it('records the starting quantity as a movement', () => {
    const opening = { ...input, initialQuantity: 12.5 };
    const { item, movement, events } = createStockItem(ctx, opening, false);
    expect(item).toMatchObject({ quantity: 12.5, hasMovements: true });
    expect(movement).toMatchObject({ itemId: item.id, quantity: 12.5, isOpening: true });
    expect(events.map((e) => e.kind)).toEqual(['stock-item-created', 'stock-moved']);
  });

  it('can start empty, without a movement', () => {
    const result = createStockItem(ctx, { ...input, initialQuantity: 0 }, false);
    expect(result.item).toMatchObject({ quantity: 0, hasMovements: false });
    expect(result.movement).toBeUndefined();
  });

  it('refuses a name that is taken, and compares names by Turkish letter case', () => {
    const run = () => createStockItem(ctx, { ...input, initialQuantity: 0 }, true);
    expect(errorsOf(run)).toEqual({ name: 'duplicate-name' });
    expect(nameKey(' İLAÇ  ılık')).toBe(nameKey('ilaç ILIK'));
  });

  it('refuses negative or missing amounts', () => {
    const bad = { ...input, minLevel: Number.NaN, initialQuantity: -1 };
    expect(errorsOf(() => createStockItem(ctx, bad, false))).toEqual({
      minLevel: 'negative',
      initialQuantity: 'negative',
    });
  });

  it('locks the unit once there are movements', () => {
    const change = { ...input, unit: 'pack' } as const;
    const run = () => updateStockItem(ctx, newItem(10), change, 1, false);
    expect(errorsOf(run)).toEqual({ unit: 'unit-locked' });
    expect(updateStockItem(ctx, newItem(0), change, 1, false).item.unit).toBe('pack');
  });

  it('refuses the second of two people who edited the same version', () => {
    const { item } = updateStockItem(ctx, newItem(10), { ...input, minLevel: 8 }, 1, false);
    expect(errorsOf(() => updateStockItem(ctx, item, input, 1, false))).toBe('stale');
  });

  it('is not made stale by a movement, and keeps the new quantity', () => {
    const { item } = move(newItem(10), 'out', 4);
    const saved = updateStockItem(ctx, item, { ...input, minLevel: 8 }, 1, false).item;
    expect(saved).toMatchObject({ minLevel: 8, quantity: 6 });
  });

  it('is critical at the minimum level, not only below it', () => {
    const atMinimum = newItem(5, 5);
    const nearlyEmpty = newItem(1, 5);
    const items = [atMinimum, newItem(5.01, 5), nearlyEmpty];
    expect(criticalItems(items)).toEqual([nearlyEmpty, atMinimum]);
  });
});

describe('stock movements', () => {
  it('can empty the stock but never take it below zero', () => {
    const item = newItem(10);
    const { item: empty } = move(item, 'out', 10);
    expect(empty.quantity).toBe(0);
    expect(errorsOf(() => move(item, 'out', 10.01))).toEqual({ quantity: 'insufficient-stock' });
    expect(errorsOf(() => move(empty, 'out', 0.01))).toEqual({ quantity: 'insufficient-stock' });
  });

  it('adds decimals without floating point drift', () => {
    expect(move(newItem(0.1), 'in', 0.2).item.quantity).toBe(0.3);
  });

  it.each([
    [0, 'not-positive'],
    [-1, 'not-positive'],
    [Number.NaN, 'not-positive'],
    [Number.POSITIVE_INFINITY, 'not-positive'],
    [1.005, 'too-many-decimals'],
  ])('refuses a quantity of %s', (quantity, expected) => {
    expect(errorsOf(() => move(newItem(10), 'in', quantity))).toEqual({ quantity: expected });
  });

  it('refuses a date in the future', () => {
    expect(errorsOf(() => move(newItem(10), 'in', 1, TOMORROW))).toEqual({ date: 'future-date' });
  });
});

describe('undoing a movement', () => {
  it('adds the opposite movement and keeps what colleagues did since', () => {
    const mine = move(newItem(10), 'out', 4);
    const theirs = move(mine.item, 'in', 20);
    const undone = reverseMovement(ctx, theirs.item, mine.movement);
    expect(undone.item.quantity).toBe(30);
    expect(undone.movement).toMatchObject({
      type: 'in',
      quantity: 4,
      reversalOf: mine.movement.id,
    });
    expect(undone.original.reversedBy).toBe(undone.movement.id);
  });

  it('works only once, and not on a correction', () => {
    const { item, movement } = move(newItem(10), 'out', 4);
    const undone = reverseMovement(ctx, item, movement);
    const again = () => reverseMovement(ctx, undone.item, undone.original);
    const redo = () => reverseMovement(ctx, undone.item, undone.movement);
    expect([errorsOf(again), errorsOf(redo)]).toEqual(['cannot-undo', 'cannot-undo']);
  });

  it('refuses when some of what came in has been used', () => {
    const delivery = move(newItem(0), 'in', 10);
    const { item } = move(delivery.item, 'out', 3);
    const run = () => reverseMovement(ctx, item, delivery.movement);
    expect(errorsOf(run)).toEqual({ quantity: 'insufficient-stock' });
  });
});
