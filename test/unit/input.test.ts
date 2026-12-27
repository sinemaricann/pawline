import { createAnimal } from '@bakim-defteri/domain/animals';
import type { NewAnimalInput } from '@bakim-defteri/domain/schemas';
import { describe, expect, it } from 'vitest';
import { animalInput, contextAt, errorsOf } from './fixtures';

// Input can come straight from the network, whatever its declared type says.
const create = (input: unknown) => () => createAnimal(contextAt(), input as NewAnimalInput, 1);

describe('malformed input', () => {
  it('is refused with an error for each field, never a crash', () => {
    for (const input of [undefined, null, 'text', [], {}]) {
      expect(errorsOf(create(input))).toMatchObject({ name: 'invalid-value' });
    }
  });

  it('does not stop the other fields from being checked', () => {
    const input = { ...animalInput({ name: '', intakeDate: '2999-01-01' }), species: 7 };
    expect(errorsOf(create(input))).toEqual({
      name: 'required',
      intakeDate: 'future-date',
      species: 'invalid-value',
    });
  });

  it('cannot smuggle extra fields into a record', () => {
    const { animal } = create({ ...animalInput(), closed: { reason: 'other' }, code: 'X' })();
    expect(animal).not.toHaveProperty('closed');
    expect(animal.code).toBe('BD-2026-001');
  });
});
