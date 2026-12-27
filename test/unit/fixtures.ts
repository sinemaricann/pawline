import type { AnimalInput, CareInput } from '@bakim-defteri/domain/ops';
import type { AppData } from '@bakim-defteri/domain/types';

/** Midday on 15 June 2026, Istanbul time. */
export const NOW = new Date('2026-06-15T12:00:00+03:00');
export const TODAY = '2026-06-15';
export const USER = 'Test Kullanıcısı';

export function emptyData(): AppData {
  return {
    version: 1,
    seededOn: TODAY,
    animals: [],
    care: [],
    stockItems: [],
    movements: [],
    events: [],
  };
}

export function animalInput(overrides: Partial<AnimalInput> = {}): AnimalInput {
  return {
    name: 'Zeytin',
    species: 'kopek',
    sex: 'disi',
    ageYears: 2,
    ageMonths: 0,
    estimatedBirth: '2024-06',
    intakeDate: '2026-06-01',
    location: 'A bölümü',
    microchip: '',
    sterilized: 'bilinmiyor',
    healthStatus: 'saglikli',
    adoptionStatus: 'hazir-degil',
    notes: '',
    art: {
      coat: '#000000',
      accent: '#000000',
      muzzle: '#000000',
      bg: '#000000',
      ears: 'dik',
      marking: 'yok',
    },
    ...overrides,
  };
}

export function careInput(animalId: string, overrides: Partial<CareInput> = {}): CareInput {
  return {
    animalId,
    type: 'asi',
    title: 'Kuduz aşısı',
    date: TODAY,
    status: 'planlandi',
    notes: '',
    ...overrides,
  };
}
