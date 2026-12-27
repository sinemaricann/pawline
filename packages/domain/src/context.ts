import { isoDateIn } from './dates';
import type { Actor, EventData, HistoryEvent, IsoDate, Timestamp } from './types';

/**
 * Everything a rule needs from the outside world. Rules never read the clock or
 * the signed-in user themselves, so they behave the same on a server and in a test.
 */
export interface Context {
  now: Timestamp;
  /** Today in the shelter's timezone, which may differ from the server's. */
  today: IsoDate;
  actor: Actor;
  newId: () => string;
}

export function createContext(options: {
  instant: Date;
  timeZone: string;
  actor: Actor;
  newId: () => string;
}): Context {
  return {
    now: options.instant.toISOString(),
    today: isoDateIn(options.timeZone, options.instant),
    actor: options.actor,
    newId: options.newId,
  };
}

export function createEvent(ctx: Context, data: EventData): HistoryEvent {
  return { ...data, id: ctx.newId(), at: ctx.now, by: ctx.actor };
}
