import type {
  Animal,
  CareRecord,
  HistoryEvent,
  IsoDate,
  StockItem,
  StockMovement,
} from '@bakim-defteri/domain/types';

/** Everything the browser-only version stores. Replaced by live queries in phase 3. */
export interface AppData {
  version: 2;
  seededOn: IsoDate;
  animals: Animal[];
  care: CareRecord[];
  stockItems: StockItem[];
  movements: StockMovement[];
  events: HistoryEvent[];
}
