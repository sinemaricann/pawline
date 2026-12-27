// The item carries its current quantity. Save the item and the movement in the
// same transaction, or two people could take out the same stock.

import { createEvent, type Context } from './context';
import { DomainError, type FieldErrors, ValidationError } from './errors';
import {
  movementSchema,
  newStockItemSchema,
  parseInput,
  stockItemSchema,
  type MovementInput,
  type NewStockItemInput,
  type StockItemInput,
} from './schemas';
import { nameKey, roundQuantity } from './text';
import type { HistoryEvent, StockItem, StockMovement } from './types';

export interface StockItemResult {
  item: StockItem;
  events: HistoryEvent[];
}

export interface MovementResult extends StockItemResult {
  movement: StockMovement;
}

const signed = (m: Pick<StockMovement, 'type' | 'quantity'>) =>
  m.type === 'in' ? m.quantity : -m.quantity;

/** `isNameTaken`: whether another item already has this `nameKey`. */
export function createStockItem(
  ctx: Context,
  input: NewStockItemInput,
  isNameTaken: boolean,
): StockItemResult & { movement?: StockMovement } {
  const { initialQuantity, ...details } = parseInput(newStockItemSchema, input, (): FieldErrors =>
    isNameTaken ? { name: { code: 'duplicate-name' } } : {},
  );
  const item: StockItem = {
    ...details,
    id: ctx.newId(),
    nameKey: nameKey(details.name),
    quantity: 0,
    hasMovements: false,
    version: 1,
    createdAt: ctx.now,
  };
  const created = createEvent(ctx, {
    kind: 'stock-item-created',
    itemId: item.id,
    itemName: item.name,
  });
  if (initialQuantity === 0) return { item, events: [created] };

  const opening = addMovement(ctx, item, {
    type: 'in',
    quantity: initialQuantity,
    date: ctx.today,
    note: '',
  });
  return {
    ...opening,
    movement: { ...opening.movement, isOpening: true },
    events: [created, ...opening.events],
  };
}

export function updateStockItem(
  ctx: Context,
  item: StockItem,
  input: StockItemInput,
  expectedVersion: number,
  isNameTaken: boolean,
): StockItemResult {
  const details = parseInput(stockItemSchema, input, ({ unit }) => {
    const errors: FieldErrors = {};
    if (isNameTaken) errors.name = { code: 'duplicate-name' };
    if (item.hasMovements && unit !== item.unit) errors.unit = { code: 'unit-locked' };
    return errors;
  });
  if (item.version !== expectedVersion) throw new DomainError('stale');
  const next: StockItem = {
    ...item,
    ...details,
    nameKey: nameKey(details.name),
    version: item.version + 1,
  };
  const event = createEvent(ctx, {
    kind: 'stock-item-updated',
    itemId: item.id,
    itemName: next.name,
  });
  return { item: next, events: [event] };
}

export function addMovement(ctx: Context, item: StockItem, input: MovementInput): MovementResult {
  const details = parseInput(movementSchema, input, ({ type, quantity, date }) => {
    const errors: FieldErrors = {};
    if (date && date > ctx.today) errors.date = { code: 'future-date' };
    if (type === 'out' && quantity !== undefined && quantity > item.quantity) {
      errors.quantity = { code: 'insufficient-stock', limit: item.quantity };
    }
    return errors;
  });
  const movement: StockMovement = {
    ...details,
    id: ctx.newId(),
    itemId: item.id,
    createdBy: ctx.actor,
    createdAt: ctx.now,
  };
  return applyMovement(ctx, item, movement, 'stock-moved');
}

/** Cancels a movement by adding its opposite, so the history shows both. */
export function reverseMovement(
  ctx: Context,
  item: StockItem,
  original: StockMovement,
): MovementResult & { original: StockMovement } {
  if (original.reversedBy || original.reversalOf) throw new DomainError('cannot-undo');
  if (original.type === 'in' && original.quantity > item.quantity) {
    // Some of what came in has already been used.
    throw new ValidationError({ quantity: { code: 'insufficient-stock', limit: item.quantity } });
  }
  const movement: StockMovement = {
    id: ctx.newId(),
    itemId: item.id,
    type: original.type === 'in' ? 'out' : 'in',
    quantity: original.quantity,
    date: ctx.today,
    note: '',
    reversalOf: original.id,
    createdBy: ctx.actor,
    createdAt: ctx.now,
  };
  return {
    ...applyMovement(ctx, item, movement, 'stock-reversed'),
    original: { ...original, reversedBy: movement.id },
  };
}

function applyMovement(
  ctx: Context,
  item: StockItem,
  movement: StockMovement,
  kind: 'stock-moved' | 'stock-reversed',
): MovementResult {
  const event = createEvent(ctx, {
    kind,
    itemId: item.id,
    itemName: item.name,
    unit: item.unit,
    movement: movement.type,
    quantity: movement.quantity,
  });
  return {
    item: {
      ...item,
      quantity: roundQuantity(item.quantity + signed(movement)),
      hasMovements: true,
    },
    movement,
    events: [event],
  };
}
