import { addDays } from './dates';
import type { Animal, CareRecord, HistoryEvent, IsoDate, StockItem } from './types';

interface CareData {
  animals: readonly Animal[];
  care: readonly CareRecord[];
}

export const isInShelter = (a: Animal) => !a.closed && a.adoptionStatus !== 'adopted';

export const isCritical = (item: StockItem) => item.quantity <= item.minLevel;

export function openAnimalIds(animals: readonly Animal[]): Set<string> {
  return new Set(animals.filter((a) => !a.closed).map((a) => a.id));
}

function plannedCare(data: CareData, isDue: (date: IsoDate) => boolean): CareRecord[] {
  const open = openAnimalIds(data.animals);
  return data.care
    .filter((c) => c.status === 'planned' && isDue(c.date) && open.has(c.animalId))
    .sort((a, b) => a.date.localeCompare(b.date));
}

/** Planned care that is due today or overdue, oldest first. Skips closed records. */
export function pendingCare(data: CareData, today: IsoDate): CareRecord[] {
  return plannedCare(data, (date) => date <= today);
}

/** Planned care due after today, up to and including `days` from now. */
export function upcomingCare(data: CareData, days: number, today: IsoDate): CareRecord[] {
  const until = addDays(today, days);
  return plannedCare(data, (date) => date > today && date <= until);
}

/** Items at or below their minimum, the most depleted first. */
export function criticalItems(items: readonly StockItem[]): StockItem[] {
  const ratio = (item: StockItem) => item.quantity / (item.minLevel || 1);
  return items.filter(isCritical).sort((a, b) => ratio(a) - ratio(b));
}

export function recentEvents(events: readonly HistoryEvent[], count: number): HistoryEvent[] {
  return [...events].sort((a, b) => b.at.localeCompare(a.at)).slice(0, count);
}
