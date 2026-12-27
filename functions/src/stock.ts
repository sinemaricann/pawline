import type {
  MovementInput,
  NewStockItemInput,
  StockItemInput,
} from '@bakim-defteri/domain/schemas';
import * as rules from '@bakim-defteri/domain/stock';
import { nameKey } from '@bakim-defteri/domain/text';
import { defineCommand, load, type CommandScope } from './command';

async function isNameTaken(
  { tx, refs }: CommandScope,
  name: unknown,
  exceptId?: string,
): Promise<boolean> {
  if (typeof name !== 'string') return false; // The rule refuses it.
  const same = await tx.get(refs.stockItems.where('nameKey', '==', nameKey(name)));
  return same.docs.some((doc) => doc.id !== exceptId);
}

export const createStockItem = defineCommand<NewStockItemInput>(
  'createStockItem',
  async (scope, input) => {
    const { tx, refs, ctx } = scope;
    const { item, movement, events } = rules.createStockItem(
      ctx,
      input,
      await isNameTaken(scope, input.name),
    );
    return {
      events,
      result: { id: item.id },
      save: () => {
        tx.set(refs.stockItems.doc(item.id), item);
        if (movement) tx.set(refs.movements.doc(movement.id), movement);
      },
    };
  },
);

export const updateStockItem = defineCommand<StockItemInput & { itemId: string; version: number }>(
  'updateStockItem',
  async (scope, input) => {
    const { tx, refs, ctx, id } = scope;
    const ref = refs.stockItems.doc(id('itemId'));
    const current = await load(tx, ref);
    const isTaken = await isNameTaken(scope, input.name, current.id);
    const { item, events } = rules.updateStockItem(ctx, current, input, input.version, isTaken);
    return { events, save: () => tx.set(ref, item) };
  },
);

export const addMovement = defineCommand<MovementInput & { itemId: string }>(
  'addMovement',
  async ({ tx, refs, ctx, id }, input) => {
    const ref = refs.stockItems.doc(id('itemId'));
    const { item, movement, events } = rules.addMovement(ctx, await load(tx, ref), input);
    return {
      events,
      result: { id: movement.id },
      save: () => {
        tx.set(ref, item);
        tx.set(refs.movements.doc(movement.id), movement);
      },
    };
  },
);

export const reverseMovement = defineCommand<{ movementId: string }>(
  'reverseMovement',
  async ({ tx, refs, ctx, id }) => {
    const originalRef = refs.movements.doc(id('movementId'));
    const target = await load(tx, originalRef);
    const itemRef = refs.stockItems.doc(target.itemId);
    const reversed = rules.reverseMovement(ctx, await load(tx, itemRef), target);
    return {
      events: reversed.events,
      result: { id: reversed.movement.id },
      save: () => {
        tx.set(itemRef, reversed.item);
        tx.set(originalRef, reversed.original);
        tx.set(refs.movements.doc(reversed.movement.id), reversed.movement);
      },
    };
  },
);
