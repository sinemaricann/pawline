import { isoDateIn } from '@bakim-defteri/domain/dates';
import type { IsoDate } from '@bakim-defteri/domain/types';

/** Will come from the shelter's settings once there are accounts (phase 3). */
export const SHELTER_TIME_ZONE = 'Europe/Istanbul';

export function today(): IsoDate {
  return isoDateIn(SHELTER_TIME_ZONE, new Date());
}
