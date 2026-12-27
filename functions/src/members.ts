import * as rules from '@bakim-defteri/domain/members';
import type { InviteInput, RoleInput } from '@bakim-defteri/domain/schemas';
import { emailKey } from '@bakim-defteri/domain/text';
import { defineCommand, load, type CommandScope } from './command';
import { inviteId } from './paths';

async function countAdmins({ tx, refs }: CommandScope): Promise<number> {
  return (await tx.get(refs.members.where('role', '==', 'admin'))).size;
}

/** Sends no email: the administrator passes the link on. */
export const inviteMember = defineCommand<InviteInput>(
  'inviteMember',
  async ({ tx, refs, ctx }, input) => {
    const invite = rules.createInvite(ctx, input);
    const id = inviteId(invite.email);
    return { events: [], result: { id }, save: () => tx.set(refs.invites.doc(id), invite) };
  },
  'admin',
);

export const cancelInvite = defineCommand<{ email: string }>(
  'cancelInvite',
  async ({ tx, refs }, { email }) => {
    const ref = refs.invites.doc(inviteId(emailKey(String(email))) || '-');
    return { events: [], save: () => tx.delete(ref) };
  },
  'admin',
);

export const acceptInvite = defineCommand<Record<string, never>>(
  'acceptInvite',
  async ({ tx, refs, ctx, account }) => {
    const memberRef = refs.members.doc(account.uid);
    if ((await tx.get(memberRef)).exists) return { events: [] };
    const inviteRef = refs.invites.doc(inviteId(emailKey(account.email)) || '-');
    const invite = (await tx.get(inviteRef)).data();
    const { member, events } = rules.acceptInvite(ctx, invite, account);
    return {
      events,
      save: () => {
        tx.set(memberRef, member);
        tx.delete(inviteRef);
      },
    };
  },
  'anyone',
);

export const changeMemberRole = defineCommand<RoleInput & { memberId: string }>(
  'changeMemberRole',
  async (scope, input) => {
    const ref = scope.refs.members.doc(scope.id('memberId'));
    const current = await load(scope.tx, ref);
    const { member, events } = rules.changeRole(
      scope.ctx,
      current,
      input,
      await countAdmins(scope),
    );
    return { events, save: () => scope.tx.set(ref, member) };
  },
  'admin',
);

export const removeMember = defineCommand<{ memberId: string }>(
  'removeMember',
  async (scope) => {
    const ref = scope.refs.members.doc(scope.id('memberId'));
    const member = await load(scope.tx, ref);
    const events = rules.removeMember(scope.ctx, member, await countAdmins(scope));
    return { events, save: () => scope.tx.delete(ref) };
  },
  'admin',
);
