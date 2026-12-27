// The data model. It knows nothing about storage or display: stored values are
// English codes, and the UI turns them into words.

/** A calendar day in the shelter's timezone, 'YYYY-MM-DD'. */
export type IsoDate = string;
/** An instant in UTC, as produced by `Date.toISOString()`. */
export type Timestamp = string;

export const SPECIES_VALUES = ['dog', 'cat'] as const;
export const SEX_VALUES = ['female', 'male', 'unknown'] as const;
export const HEALTH_VALUES = ['healthy', 'observation', 'treatment', 'chronic'] as const;
export const ADOPTION_VALUES = ['not-ready', 'ready', 'in-review', 'adopted'] as const;
export const YES_NO_UNKNOWN_VALUES = ['yes', 'no', 'unknown'] as const;
export const CLOSE_REASON_VALUES = ['transfer', 'deceased', 'other'] as const;
export const EAR_VALUES = ['upright', 'floppy', 'semi'] as const;
export const MARKING_VALUES = ['none', 'eye', 'forehead'] as const;
export const CARE_TYPE_VALUES = ['exam', 'vaccine', 'treatment', 'care', 'checkup'] as const;
export const CARE_STATUS_VALUES = ['planned', 'completed'] as const;
export const STOCK_CATEGORY_VALUES = ['food', 'medicine', 'cleaning', 'supplies'] as const;
export const STOCK_UNIT_VALUES = ['kg', 'piece', 'box', 'pack', 'liter'] as const;
export const MOVEMENT_VALUES = ['in', 'out'] as const;

export type Species = (typeof SPECIES_VALUES)[number];
export type Sex = (typeof SEX_VALUES)[number];
export type HealthStatus = (typeof HEALTH_VALUES)[number];
export type AdoptionStatus = (typeof ADOPTION_VALUES)[number];
export type YesNoUnknown = (typeof YES_NO_UNKNOWN_VALUES)[number];
export type CloseReason = (typeof CLOSE_REASON_VALUES)[number];
export type EarShape = (typeof EAR_VALUES)[number];
export type Marking = (typeof MARKING_VALUES)[number];
export type CareType = (typeof CARE_TYPE_VALUES)[number];
export type CareStatus = (typeof CARE_STATUS_VALUES)[number];
export type StockCategory = (typeof STOCK_CATEGORY_VALUES)[number];
export type StockUnit = (typeof STOCK_UNIT_VALUES)[number];
export type MovementType = (typeof MOVEMENT_VALUES)[number];

/** `admin` also manages members. */
export const ROLE_VALUES = ['admin', 'member'] as const;
export type Role = (typeof ROLE_VALUES)[number];

export interface Org {
  id: string;
  name: string;
  /** IANA name, e.g. 'Europe/Istanbul'. Decides what "today" means. */
  timeZone: string;
  createdAt: Timestamp;
}

export interface Member {
  /** Also the document ID. Stored so that people can look up their own shelters. */
  uid: string;
  name: string;
  email: string;
  role: Role;
  joinedAt: Timestamp;
}

export interface Invite {
  /** In lower case. Only someone signed in with this verified address can accept. */
  email: string;
  role: Role;
  invitedBy: Actor;
  createdAt: Timestamp;
  expiresAt: Timestamp;
}

/** Who did something. The name is a copy, so history stays readable after they leave. */
export interface Actor {
  id: string;
  name: string;
}

/** Parameters of the drawing shown when an animal has no photo. Colours are '#RRGGBB'. */
export interface AnimalArt {
  coat: string;
  accent: string;
  muzzle: string;
  bg: string;
  ears: EarShape;
  marking: Marking;
}

export interface ClosedInfo {
  reason: CloseReason;
  date: IsoDate;
  note: string;
}

export interface Animal {
  id: string;
  /** The number people use, e.g. BD-2026-014. */
  code: string;
  name: string;
  species: Species;
  sex: Sex;
  /** Estimated month of birth, 'YYYY-MM'. Age is derived from it, so it never goes stale. */
  estimatedBirth: string;
  intakeDate: IsoDate;
  location: string;
  microchip: string;
  sterilized: YesNoUnknown;
  healthStatus: HealthStatus;
  adoptionStatus: AdoptionStatus;
  notes: string;
  art: AnimalArt;
  photo?: string;
  closed?: ClosedInfo;
  /** Goes up each time the details are edited. Used to detect conflicting edits. */
  version: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface CareRecord {
  id: string;
  animalId: string;
  type: CareType;
  title: string;
  /** The planned day, or the day it was done if it was recorded afterwards. */
  date: IsoDate;
  status: CareStatus;
  completedAt?: IsoDate;
  /** Set only when planned care was marked as done. */
  completedBy?: Actor;
  notes: string;
  createdBy: Actor;
  createdAt: Timestamp;
}

export interface StockItem {
  id: string;
  name: string;
  /** The name in lower case. Two items may not share it. */
  nameKey: string;
  category: StockCategory;
  unit: StockUnit;
  minLevel: number;
  /** Current amount. Only stock movements change it. */
  quantity: number;
  /** Once true, the unit can no longer change. */
  hasMovements: boolean;
  /** Goes up each time the details are edited. Movements do not change it. */
  version: number;
  createdAt: Timestamp;
}

export interface StockMovement {
  id: string;
  itemId: string;
  type: MovementType;
  quantity: number;
  date: IsoDate;
  note: string;
  /** The starting amount entered when the item was created. */
  isOpening?: true;
  /** Set on a correction: the movement it cancels. */
  reversalOf?: string;
  /** Set on a cancelled movement: the correction that cancelled it. */
  reversedBy?: string;
  createdBy: Actor;
  createdAt: Timestamp;
}

/** Animal details whose changes are listed in the activity log. */
export type AnimalField =
  | 'name'
  | 'species'
  | 'sex'
  | 'estimatedBirth'
  | 'intakeDate'
  | 'location'
  | 'microchip'
  | 'sterilized'
  | 'notes'
  | 'art'
  | 'photo';

interface CareEventData {
  animalId: string;
  careType: CareType;
  title: string;
}

interface StockEventData {
  itemId: string;
  itemName: string;
  unit: StockUnit;
  movement: MovementType;
  quantity: number;
}

/** What happened, as data. The UI words it. */
export type EventData =
  | { kind: 'animal-created'; animalId: string; name: string; code: string }
  | { kind: 'animal-updated'; animalId: string; fields: AnimalField[] }
  | { kind: 'health-changed'; animalId: string; from: HealthStatus; to: HealthStatus }
  | {
      kind: 'adoption-changed' | 'adoption-reverted';
      animalId: string;
      from: AdoptionStatus;
      to: AdoptionStatus;
      note: string;
    }
  | { kind: 'animal-closed'; animalId: string; reason: CloseReason; note: string }
  | { kind: 'animal-reopened'; animalId: string }
  | ({
      kind: 'care-planned' | 'care-recorded' | 'care-completed' | 'care-reopened';
    } & CareEventData)
  | { kind: 'stock-item-created' | 'stock-item-updated'; itemId: string; itemName: string }
  | ({ kind: 'stock-moved' | 'stock-reversed' } & StockEventData)
  | {
      kind: 'member-joined' | 'member-role-changed' | 'member-removed';
      memberId: string;
      memberName: string;
      role: Role;
    };

/** One line of the activity log. Every change writes at least one. */
export type HistoryEvent = EventData & { id: string; at: Timestamp; by: Actor };
