import * as rules from '@bakim-defteri/domain/animals';
import { isValidIsoDate } from '@bakim-defteri/domain/dates';
import { ValidationError } from '@bakim-defteri/domain/errors';
import type {
  AdoptionChangeInput,
  AdoptionRevertInput,
  AnimalDetailsInput,
  CloseAnimalInput,
  NewAnimalInput,
} from '@bakim-defteri/domain/schemas';
import { defineCommand, load, type CommandOutcome, type CommandScope } from './command';

type WithId = { animalId: string };

/** Photos are uploaded to the shelter's own folder first; records only refer to them. */
function checkPhoto(orgId: string, photo: unknown): void {
  if (photo === undefined) return;
  const isOwnPhoto =
    typeof photo === 'string' &&
    photo.startsWith(`orgs/${orgId}/photos/`) &&
    /\/photos\/[\w-]+\.jpg$/.test(photo);
  if (!isOwnPhoto) throw new ValidationError({ photo: { code: 'invalid-value' } });
}

const change =
  <Input extends object>(
    rule: (
      ctx: CommandScope['ctx'],
      animal: Parameters<typeof rules.reopenAnimal>[1],
      input: Input,
    ) => rules.AnimalResult,
  ) =>
  async ({ tx, refs, ctx, id }: CommandScope, input: Input): Promise<CommandOutcome> => {
    const ref = refs.animals.doc(id('animalId'));
    const { animal, events } = rule(ctx, await load(tx, ref), input);
    return { events, save: () => tx.set(ref, animal) };
  };

export const createAnimal = defineCommand<NewAnimalInput>(
  'createAnimal',
  async ({ tx, refs, orgId, ctx }, input) => {
    checkPhoto(orgId, input.photo);
    // If the date is invalid, the rule refuses the input and the counter is not used.
    const year = isValidIsoDate(String(input.intakeDate)) ? input.intakeDate.slice(0, 4) : 'none';
    const counterRef = refs.counters.doc(`animals-${year}`);
    const sequence = ((await tx.get(counterRef)).data()?.last ?? 0) + 1;
    const { animal, events } = rules.createAnimal(ctx, input, sequence);
    return {
      events,
      result: { id: animal.id },
      save: () => {
        tx.set(refs.animals.doc(animal.id), animal);
        tx.set(counterRef, { last: sequence });
      },
    };
  },
);

export const updateAnimal = defineCommand<AnimalDetailsInput & WithId & { version: number }>(
  'updateAnimal',
  (scope, input) => {
    checkPhoto(scope.orgId, input.photo);
    return change<typeof input>((ctx, animal, details) =>
      rules.updateAnimal(ctx, animal, details, details.version),
    )(scope, input);
  },
);

export const setAdoptionStatus = defineCommand<AdoptionChangeInput & WithId>(
  'setAdoptionStatus',
  change(rules.setAdoptionStatus),
);

export const revertAdoptionStatus = defineCommand<AdoptionRevertInput & WithId>(
  'revertAdoptionStatus',
  change(rules.revertAdoptionStatus),
);

export const closeAnimal = defineCommand<CloseAnimalInput & WithId>(
  'closeAnimal',
  change(rules.closeAnimal),
);

export const reopenAnimal = defineCommand<WithId>('reopenAnimal', change(rules.reopenAnimal));
