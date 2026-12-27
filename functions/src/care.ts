import * as rules from '@bakim-defteri/domain/care';
import type { CareInput } from '@bakim-defteri/domain/schemas';
import { defineCommand, load, type CommandOutcome, type CommandScope } from './command';

const change =
  (rule: typeof rules.completeCare) =>
  async ({ tx, refs, ctx, id }: CommandScope): Promise<CommandOutcome> => {
    const ref = refs.care.doc(id('careId'));
    const { care, events } = rule(ctx, await load(tx, ref));
    return { events, save: () => tx.set(ref, care) };
  };

export const addCare = defineCommand<CareInput & { animalId: string }>(
  'addCare',
  async ({ tx, refs, ctx, id }, input) => {
    const animal = await load(tx, refs.animals.doc(id('animalId')));
    const { care, events } = rules.addCare(ctx, animal, input);
    return {
      events,
      result: { id: care.id },
      save: () => tx.set(refs.care.doc(care.id), care),
    };
  },
);

export const completeCare = defineCommand<{ careId: string }>(
  'completeCare',
  change(rules.completeCare),
);

export const reopenCare = defineCommand<{ careId: string }>('reopenCare', change(rules.reopenCare));
