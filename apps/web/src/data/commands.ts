// Stands in for the server until phase 3: loads the records a rule needs, runs
// it, and saves what it returns. Cloud Functions will do the same in a transaction.

import * as animalRules from '@bakim-defteri/domain/animals';
import * as careRules from '@bakim-defteri/domain/care';
import { createContext, type Context } from '@bakim-defteri/domain/context';
import { DomainError, ValidationError } from '@bakim-defteri/domain/errors';
import type {
  AdoptionChangeInput,
  AnimalDetailsInput,
  CareInput,
  CloseAnimalInput,
  MovementInput,
  NewAnimalInput,
  NewStockItemInput,
  StockItemInput,
} from '@bakim-defteri/domain/schemas';
import * as stockRules from '@bakim-defteri/domain/stock';
import { cleanText, nameKey } from '@bakim-defteri/domain/text';
import type { AdoptionStatus, Animal, HistoryEvent } from '@bakim-defteri/domain/types';
import { SHELTER_TIME_ZONE } from '../lib/clock';
import type { AppData } from './appData';

interface Created {
  data: AppData;
  id: string;
}

/** Runs a rule as the typed name, reporting a missing name together with other errors. */
function runAs<T>(enteredBy: string, rule: (ctx: Context) => T): T {
  const name = cleanText(enteredBy);
  const missingName = new ValidationError({ enteredBy: { code: 'required' } });
  const ctx = createContext({
    instant: new Date(),
    timeZone: SHELTER_TIME_ZONE,
    actor: { id: 'local', name },
    newId: () => crypto.randomUUID(),
  });
  if (name) return rule(ctx);
  try {
    rule(ctx);
  } catch (e) {
    if (e instanceof ValidationError) {
      throw new ValidationError({ ...missingName.fields, ...e.fields });
    }
    throw e;
  }
  throw missingName;
}

function find<T extends { id: string }>(list: T[], id: string): T {
  const record = list.find((r) => r.id === id);
  if (!record) throw new DomainError('not-found');
  return record;
}

/** Replaces the record with the same ID, or appends it. */
function put<T extends { id: string }>(list: T[], record: T): T[] {
  return list.some((r) => r.id === record.id)
    ? list.map((r) => (r.id === record.id ? record : r))
    : [...list, record];
}

const log = (data: AppData, events: HistoryEvent[]) => [...data.events, ...events];

function saveAnimal(data: AppData, result: animalRules.AnimalResult): AppData {
  if (result.events.length === 0) return data;
  return {
    ...data,
    animals: put(data.animals, result.animal),
    events: log(data, result.events),
  };
}

function saveCare(data: AppData, result: careRules.CareResult): AppData {
  if (result.events.length === 0) return data;
  return { ...data, care: put(data.care, result.care), events: log(data, result.events) };
}

// Animals

function nextSequence(animals: Animal[], intakeDate: string): number {
  const year = intakeDate.slice(0, 4);
  const used = animals
    .map((a) => /-(\d{4})-(\d+)$/.exec(a.code))
    .filter((match) => match?.[1] === year)
    .map((match) => Number(match?.[2]));
  return Math.max(0, ...used) + 1;
}

export function createAnimal(data: AppData, input: NewAnimalInput, by: string): Created {
  const sequence = nextSequence(data.animals, input.intakeDate);
  const result = runAs(by, (ctx) => animalRules.createAnimal(ctx, input, sequence));
  return { data: saveAnimal(data, result), id: result.animal.id };
}

export function updateAnimal(
  data: AppData,
  id: string,
  input: AnimalDetailsInput,
  expectedVersion: number,
  by: string,
): AppData {
  const animal = find(data.animals, id);
  return saveAnimal(
    data,
    runAs(by, (ctx) => animalRules.updateAnimal(ctx, animal, input, expectedVersion)),
  );
}

export function setAdoptionStatus(
  data: AppData,
  id: string,
  input: AdoptionChangeInput,
  by: string,
): AppData {
  const animal = find(data.animals, id);
  return saveAnimal(
    data,
    runAs(by, (ctx) => animalRules.setAdoptionStatus(ctx, animal, input)),
  );
}

export function revertAdoptionStatus(
  data: AppData,
  id: string,
  change: { previous: AdoptionStatus; current: AdoptionStatus },
  by: string,
): AppData {
  const animal = find(data.animals, id);
  return saveAnimal(
    data,
    runAs(by, (ctx) => animalRules.revertAdoptionStatus(ctx, animal, change)),
  );
}

export function closeAnimal(
  data: AppData,
  id: string,
  input: CloseAnimalInput,
  by: string,
): AppData {
  const animal = find(data.animals, id);
  return saveAnimal(
    data,
    runAs(by, (ctx) => animalRules.closeAnimal(ctx, animal, input)),
  );
}

export function reopenAnimal(data: AppData, id: string, by: string): AppData {
  const animal = find(data.animals, id);
  return saveAnimal(
    data,
    runAs(by, (ctx) => animalRules.reopenAnimal(ctx, animal)),
  );
}

// Care

export function addCare(
  data: AppData,
  input: CareInput & { animalId: string },
  by: string,
): AppData {
  const animal = data.animals.find((a) => a.id === input.animalId);
  if (!animal) throw new ValidationError({ animalId: { code: 'required' } });
  return saveCare(
    data,
    runAs(by, (ctx) => careRules.addCare(ctx, animal, input)),
  );
}

export function completeCare(data: AppData, id: string, by: string): AppData {
  const care = find(data.care, id);
  return saveCare(
    data,
    runAs(by, (ctx) => careRules.completeCare(ctx, care)),
  );
}

export function reopenCare(data: AppData, id: string, by: string): AppData {
  const care = find(data.care, id);
  return saveCare(
    data,
    runAs(by, (ctx) => careRules.reopenCare(ctx, care)),
  );
}

// Stock

function isNameTaken(data: AppData, name: string, exceptId?: string): boolean {
  const key = nameKey(name);
  return data.stockItems.some((i) => i.id !== exceptId && i.nameKey === key);
}

export function createStockItem(data: AppData, input: NewStockItemInput, by: string): Created {
  const { item, movement, events } = runAs(by, (ctx) =>
    stockRules.createStockItem(ctx, input, isNameTaken(data, input.name)),
  );
  return {
    id: item.id,
    data: {
      ...data,
      stockItems: put(data.stockItems, item),
      movements: movement ? put(data.movements, movement) : data.movements,
      events: log(data, events),
    },
  };
}

export function updateStockItem(
  data: AppData,
  id: string,
  input: StockItemInput,
  expectedVersion: number,
  by: string,
): AppData {
  const current = find(data.stockItems, id);
  const { item, events } = runAs(by, (ctx) =>
    stockRules.updateStockItem(
      ctx,
      current,
      input,
      expectedVersion,
      isNameTaken(data, input.name, id),
    ),
  );
  return { ...data, stockItems: put(data.stockItems, item), events: log(data, events) };
}

export function addMovement(
  data: AppData,
  itemId: string,
  input: MovementInput,
  by: string,
): Created {
  const current = data.stockItems.find((i) => i.id === itemId);
  if (!current) throw new ValidationError({ itemId: { code: 'required' } });
  const { item, movement, events } = runAs(by, (ctx) =>
    stockRules.addMovement(ctx, current, input),
  );
  return {
    id: movement.id,
    data: {
      ...data,
      stockItems: put(data.stockItems, item),
      movements: put(data.movements, movement),
      events: log(data, events),
    },
  };
}

export function reverseMovement(data: AppData, movementId: string, by: string): AppData {
  const target = find(data.movements, movementId);
  const current = find(data.stockItems, target.itemId);
  const { item, movement, original, events } = runAs(by, (ctx) =>
    stockRules.reverseMovement(ctx, current, target),
  );
  return {
    ...data,
    stockItems: put(data.stockItems, item),
    movements: put(put(data.movements, original), movement),
    events: log(data, events),
  };
}
