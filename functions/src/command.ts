// What every write has in common: who is asking, for which shelter, whether it was
// already done, and saving everything in one transaction.

import { randomUUID } from 'node:crypto';
import { createContext, type Context } from '@bakim-defteri/domain/context';
import { DomainError, ValidationError } from '@bakim-defteri/domain/errors';
import { accountName, type Account } from '@bakim-defteri/domain/members';
import type { HistoryEvent, Member } from '@bakim-defteri/domain/types';
import { getFirestore, type DocumentReference, type Transaction } from 'firebase-admin/firestore';
import { HttpsError, onCall, type CallableRequest } from 'firebase-functions/https';
import * as logger from 'firebase-functions/logger';
import { z } from 'zod';
import { orgRefs, type CommandResult, type OrgRefs } from './paths';

const REMEMBER_COMMANDS_MS = 24 * 60 * 60 * 1000;

const documentId = z.string().regex(/^[\w-]{1,128}$/);
const envelopeSchema = z.object({
  orgId: documentId,
  /** Made up by the client once per user action and sent again on a retry. */
  commandId: z.uuid(),
  input: z.record(z.string(), z.unknown()),
});

export interface CommandScope {
  tx: Transaction;
  refs: OrgRefs;
  orgId: string;
  ctx: Context;
  account: Account;
  /** Parses a document ID out of the input. */
  id: (field: string) => string;
}

export interface CommandOutcome {
  /** Writes to make once all reads are done, as Firestore requires. */
  save?: () => void;
  events: HistoryEvent[];
  result?: CommandResult;
}

/** The rules parse `input` themselves, so its declared type is a promise they check. */
type Handler<Input> = (scope: CommandScope, input: Input) => Promise<CommandOutcome>;

/** Who may run a command. `anyone` is only for people who are not members yet. */
type Access = 'member' | 'admin' | 'anyone';

function requireAccount(request: CallableRequest): Account {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in first.');
  const { uid, token } = request.auth;
  return {
    uid,
    email: token.email ?? '',
    isEmailVerified: token.email_verified === true,
    name: typeof token.name === 'string' ? token.name : undefined,
  };
}

function requireAccess(access: Access, member: Member | undefined): void {
  const isAllowed =
    access === 'anyone' || member?.role === 'admin' || (member && access === 'member');
  // The same answer whether or not the shelter exists, so IDs cannot be probed.
  if (!isAllowed) throw new HttpsError('permission-denied', 'You do not have access.');
}

export function defineCommand<Input extends object>(
  name: string,
  handler: Handler<Input>,
  access: Access = 'member',
) {
  return onCall(async (request): Promise<CommandResult> => {
    const account = requireAccount(request);
    const envelope = envelopeSchema.safeParse(request.data);
    if (!envelope.success) throw new HttpsError('invalid-argument', 'Malformed request.');
    const { orgId, commandId, input } = envelope.data;

    const db = getFirestore();
    const refs = orgRefs(db, orgId);
    const commandRef = refs.commands.doc(commandId);
    const instant = new Date();

    try {
      return await db.runTransaction(async (tx) => {
        const [org, memberDoc, done] = await tx.getAll(
          refs.org as DocumentReference,
          refs.members.doc(account.uid) as DocumentReference,
          commandRef as DocumentReference,
        );
        const member = memberDoc.data() as Member | undefined;
        requireAccess(access, member);
        const timeZone: unknown = org.get('timeZone');
        if (typeof timeZone !== 'string') throw new DomainError('not-found');

        if (done.exists) {
          if (done.get('uid') !== account.uid || done.get('name') !== name) {
            throw new HttpsError('already-exists', 'This command ID is taken.');
          }
          return done.get('result') as CommandResult;
        }

        const ctx = createContext({
          instant,
          timeZone,
          actor: { id: account.uid, name: member?.name ?? accountName(account) },
          newId: randomUUID,
        });
        const id = (field: string) => {
          const parsed = documentId.safeParse(input[field]);
          if (!parsed.success) throw new ValidationError({ [field]: { code: 'required' } });
          return parsed.data;
        };

        const outcome = await handler({ tx, refs, orgId, ctx, account, id }, input as Input);
        const result = outcome.result ?? {};
        outcome.save?.();
        for (const event of outcome.events) tx.set(refs.events.doc(event.id), event);
        const expiresAt = new Date(instant.getTime() + REMEMBER_COMMANDS_MS);
        tx.set(commandRef, { name, uid: account.uid, result, expiresAt });
        return result;
      });
    } catch (e) {
      throw toHttpsError(name, e);
    }
  });
}

/** Sends the client the same codes the rules use; hides anything unexpected. */
function toHttpsError(name: string, error: unknown): HttpsError {
  if (error instanceof HttpsError) return error;
  if (error instanceof ValidationError) {
    return new HttpsError('invalid-argument', 'Invalid input.', { fields: error.fields });
  }
  if (error instanceof DomainError) {
    const status = error.code === 'not-found' ? 'not-found' : 'failed-precondition';
    return new HttpsError(status, 'Not possible.', { code: error.code });
  }
  logger.error('Command failed', { command: name, error });
  return new HttpsError('internal', 'Something went wrong.');
}

/** Loads a record, or fails with the domain's `not-found`. */
export async function load<T>(tx: Transaction, ref: DocumentReference<T>): Promise<T> {
  const data = (await tx.get(ref)).data();
  if (!data) throw new DomainError('not-found');
  return data;
}
