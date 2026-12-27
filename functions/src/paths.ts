// Where each kind of record lives. Everything is under its shelter.

import type { Invite, Member } from '@bakim-defteri/domain/types';
import type {
  Animal,
  CareRecord,
  HistoryEvent,
  Org,
  StockItem,
  StockMovement,
} from '@bakim-defteri/domain/types';
import type { CollectionReference, Firestore } from 'firebase-admin/firestore';

/** The number last given to an animal in one intake year. */
export interface Counter {
  last: number;
}

/** Remembers a finished command, so a repeated request is not carried out twice. */
export interface CommandRecord {
  name: string;
  uid: string;
  result: CommandResult;
  /** Firestore deletes the record after this time. */
  expiresAt: Date;
}

export type CommandResult = Record<string, string>;

export function orgRefs(db: Firestore, orgId: string) {
  const org = db.collection('orgs').doc(orgId);
  // Only the functions and the seed scripts write here, always with these types.
  const typed = <T>(name: string) => org.collection(name) as CollectionReference<T>;
  return {
    org: org as FirebaseFirestore.DocumentReference<Org>,
    members: typed<Member>('members'),
    /** Keyed by email address, so there is at most one invitation per person. */
    invites: typed<Invite>('invites'),
    animals: typed<Animal>('animals'),
    care: typed<CareRecord>('care'),
    stockItems: typed<StockItem>('stockItems'),
    movements: typed<StockMovement>('movements'),
    events: typed<HistoryEvent>('events'),
    counters: typed<Counter>('counters'),
    commands: typed<CommandRecord>('commands'),
  };
}

export type OrgRefs = ReturnType<typeof orgRefs>;

/** Email addresses may contain characters that document IDs may not. */
export const inviteId = (email: string) => encodeURIComponent(email);
