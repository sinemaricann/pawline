// Creates a shelter and invites its first administrator. There is no self-signup.
//
//   npm run org:create -- --name "Örnek Barınak" --admin kisi@example.com

import { randomUUID } from 'node:crypto';
import { parseArgs } from 'node:util';
import { createContext } from '@bakim-defteri/domain/context';
import { createInvite } from '@bakim-defteri/domain/members';
import type { Org } from '@bakim-defteri/domain/types';
import { inviteId, orgRefs } from '../functions/src/paths';
import { db, isEmulated } from './admin';

const { values } = parseArgs({
  options: {
    name: { type: 'string' },
    admin: { type: 'string' },
    'time-zone': { type: 'string', default: 'Europe/Istanbul' },
  },
});
if (!values.name?.trim() || !values.admin) {
  throw new Error('Usage: npm run org:create -- --name "Shelter name" --admin person@example.com');
}

const ctx = createContext({
  instant: new Date(),
  timeZone: values['time-zone'],
  actor: { id: 'setup', name: 'Kurulum' },
  newId: randomUUID,
});
const org: Org = {
  id: db.collection('orgs').doc().id,
  name: values.name.trim(),
  timeZone: values['time-zone'],
  createdAt: ctx.now,
};
const invite = createInvite(ctx, { email: values.admin, role: 'admin' });

const refs = orgRefs(db, org.id);
const batch = db.batch();
batch.set(refs.org, org);
batch.set(refs.invites.doc(inviteId(invite.email)), invite);
await batch.commit();

console.log(`Created shelter ${org.id} (${isEmulated ? 'emulator' : 'REAL PROJECT'}).`);
console.log(`The administrator can join until ${invite.expiresAt}.`);
