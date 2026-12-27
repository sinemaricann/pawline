import {
  acceptInvite,
  accountName,
  changeRole,
  createInvite,
  removeMember,
  type Account,
} from '@bakim-defteri/domain/members';
import type { Member } from '@bakim-defteri/domain/types';
import { describe, expect, it } from 'vitest';
import { contextAt, errorsOf, NOW } from './fixtures';

const invite = createInvite(contextAt(), { email: ' ILGIN@Example.com ', role: 'member' });
const ilgin: Account = {
  uid: 'uid-ilgin',
  email: 'Ilgin@example.com',
  isEmailVerified: true,
  name: 'Ilgın',
};
const admin: Member = {
  uid: 'uid-ayse',
  name: 'Ayşe',
  email: 'ayse@example.com',
  role: 'admin',
  joinedAt: NOW,
};

describe('an invitation', () => {
  it('matches the address whatever its case, without Turkish letter rules', () => {
    expect(invite.email).toBe('ilgin@example.com');
    const { member, events } = acceptInvite(contextAt(), invite, ilgin);
    expect(member).toEqual({
      uid: 'uid-ilgin',
      name: 'Ilgın',
      email: 'ilgin@example.com',
      role: 'member',
      joinedAt: NOW,
    });
    expect(events).toMatchObject([{ kind: 'member-joined', memberName: 'Ilgın' }]);
  });

  it('works for 14 days and not a moment longer', () => {
    const accept = (instant: string) => () => acceptInvite(contextAt(instant), invite, ilgin);
    expect(accept('2026-06-29T08:59:59.999Z')).not.toThrow();
    expect(errorsOf(accept('2026-06-29T09:00:00.000Z'))).toBe('no-invite');
  });

  it('is useless to anyone else, and to an unverified address', () => {
    const accept = (account: Account) => () => acceptInvite(contextAt(), invite, account);
    expect(errorsOf(accept({ ...ilgin, email: 'other@example.com' }))).toBe('no-invite');
    expect(errorsOf(accept({ ...ilgin, isEmailVerified: false }))).toBe('no-invite');
    expect(errorsOf(() => acceptInvite(contextAt(), undefined, ilgin))).toBe('no-invite');
  });

  it('needs a valid address and role', () => {
    const input = { email: 'not an address', role: 'owner' as 'admin' };
    expect(errorsOf(() => createInvite(contextAt(), input))).toEqual({
      email: 'invalid-email',
      role: 'invalid-value',
    });
  });
});

describe('a name', () => {
  it('falls back to the first part of the address', () => {
    expect(accountName({ name: '  ', email: 'mehmet@example.com' })).toBe('mehmet');
  });
});

describe('the last administrator', () => {
  it('can neither step down nor be removed', () => {
    const stepDown = () => changeRole(contextAt(), admin, { role: 'member' }, 1);
    expect(errorsOf(stepDown)).toBe('last-admin');
    expect(errorsOf(() => removeMember(contextAt(), admin, 1))).toBe('last-admin');
  });

  it('can do both once there is another one', () => {
    const { member, events } = changeRole(contextAt(), admin, { role: 'member' }, 2);
    expect(member.role).toBe('member');
    expect(events).toMatchObject([{ kind: 'member-role-changed', role: 'member' }]);
    expect(removeMember(contextAt(), admin, 2)).toMatchObject([{ kind: 'member-removed' }]);
  });
});

describe('choosing the role someone already has', () => {
  it('changes and logs nothing', () => {
    const same = changeRole(contextAt(), admin, { role: 'admin' }, 1);
    expect(same).toEqual({ member: admin, events: [] });
  });
});
