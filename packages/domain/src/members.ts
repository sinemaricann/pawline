import { createEvent, type Context } from './context';
import { DomainError } from './errors';
import { inviteSchema, parseInput, roleSchema, type InviteInput, type RoleInput } from './schemas';
import { cleanText, emailKey } from './text';
import type { HistoryEvent, Invite, Member } from './types';

const INVITE_DAYS = 14;
const DAY_MS = 86_400_000;
const MAX_NAME_LENGTH = 80;

export interface MemberResult {
  member: Member;
  events: HistoryEvent[];
}

function memberEvent(
  ctx: Context,
  kind: 'member-joined' | 'member-role-changed' | 'member-removed',
  { uid, name, role }: Member,
): HistoryEvent {
  return createEvent(ctx, { kind, memberId: uid, memberName: name, role });
}

/** Inviting the same address again replaces the earlier invitation. */
export function createInvite(ctx: Context, input: InviteInput): Invite {
  const { email, role } = parseInput(inviteSchema, input);
  const expiresAt = new Date(Date.parse(ctx.now) + INVITE_DAYS * DAY_MS).toISOString();
  return { email, role, invitedBy: ctx.actor, createdAt: ctx.now, expiresAt };
}

/** The signed-in person, as confirmed by the login provider. */
export interface Account {
  uid: string;
  email: string;
  isEmailVerified: boolean;
  name?: string;
}

/** What to call someone in the app. Falls back to the first part of their email. */
export function accountName({ name, email }: Pick<Account, 'name' | 'email'>): string {
  return (cleanText(name ?? '') || email.split('@')[0]).slice(0, MAX_NAME_LENGTH);
}

export function acceptInvite(
  ctx: Context,
  invite: Invite | undefined,
  account: Account,
): MemberResult {
  const email = emailKey(account.email);
  const isValid = invite && account.isEmailVerified && invite.email === email;
  if (!isValid || invite.expiresAt <= ctx.now) throw new DomainError('no-invite');
  const member: Member = {
    uid: account.uid,
    name: accountName(account),
    email,
    role: invite.role,
    joinedAt: ctx.now,
  };
  return { member, events: [memberEvent(ctx, 'member-joined', member)] };
}

/** `adminCount` is the number of administrators now, before the change. */
export function changeRole(
  ctx: Context,
  member: Member,
  input: RoleInput,
  adminCount: number,
): MemberResult {
  const { role } = parseInput(roleSchema, input);
  if (role === member.role) return { member, events: [] };
  if (member.role === 'admin' && adminCount <= 1) throw new DomainError('last-admin');
  const next: Member = { ...member, role };
  return { member: next, events: [memberEvent(ctx, 'member-role-changed', next)] };
}

/** Checks that a member may be removed and returns the log entry for it. */
export function removeMember(ctx: Context, member: Member, adminCount: number): HistoryEvent[] {
  if (member.role === 'admin' && adminCount <= 1) throw new DomainError('last-admin');
  return [memberEvent(ctx, 'member-removed', member)];
}
