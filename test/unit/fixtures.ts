import { createAnimal } from '@bakim-defteri/domain/animals';
import { createContext, type Context } from '@bakim-defteri/domain/context';
import { DomainError, ValidationError } from '@bakim-defteri/domain/errors';
import type { CareInput, NewAnimalInput } from '@bakim-defteri/domain/schemas';
import { createStockItem } from '@bakim-defteri/domain/stock';
import type { Animal, StockItem } from '@bakim-defteri/domain/types';

/** Midday on 15 June 2026 in Istanbul. */
export const NOW = '2026-06-15T09:00:00.000Z';
export const TODAY = '2026-06-15';
export const TOMORROW = '2026-06-16';

export function contextAt(instant = NOW, name = 'Ayşe'): Context {
  let lastId = 0;
  return createContext({
    instant: new Date(instant),
    timeZone: 'Europe/Istanbul',
    actor: { id: `user-${name}`, name },
    newId: () => `${name}-${++lastId}`,
  });
}

export function animalInput(overrides: Partial<NewAnimalInput> = {}): NewAnimalInput {
  return {
    name: 'Zeytin',
    species: 'dog',
    sex: 'female',
    estimatedBirth: '2024-06',
    intakeDate: '2026-06-01',
    location: 'A bölümü',
    microchip: '',
    sterilized: 'unknown',
    healthStatus: 'healthy',
    adoptionStatus: 'not-ready',
    notes: '',
    art: {
      coat: '#000000',
      accent: '#000000',
      muzzle: '#000000',
      bg: '#000000',
      ears: 'upright',
      marking: 'none',
    },
    ...overrides,
  };
}

export function careInput(overrides: Partial<CareInput> = {}): CareInput {
  return {
    type: 'vaccine',
    title: 'Kuduz aşısı',
    date: TODAY,
    status: 'planned',
    notes: '',
    ...overrides,
  };
}

export function newAnimal(overrides: Partial<NewAnimalInput> = {}): Animal {
  return createAnimal(contextAt(), animalInput(overrides), 1).animal;
}

export function newItem(initialQuantity: number, minLevel = 5): StockItem {
  const input = { name: 'Kuru mama', category: 'food', unit: 'kg', minLevel } as const;
  return createStockItem(contextAt(), { ...input, initialQuantity }, false).item;
}

/** The error codes `fn` reports, by field; or the code of a record-level error. */
export function errorsOf(fn: () => unknown): Record<string, string> | string {
  try {
    fn();
  } catch (e) {
    if (e instanceof ValidationError) {
      return Object.fromEntries(Object.entries(e.fields).map(([f, { code }]) => [f, code]));
    }
    if (e instanceof DomainError) return e.code;
    throw e;
  }
  throw new Error('Expected the rule to refuse.');
}
