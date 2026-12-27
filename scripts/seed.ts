// Fills the emulators with a fictional shelter and two people to sign in as.

import { randomUUID } from 'node:crypto';
import type { Member, Org } from '@bakim-defteri/domain/types';
import { createSeed } from '../apps/web/src/data/seed';
import { orgRefs } from '../functions/src/paths';
import { auth, db, requireEmulators } from './admin';

requireEmulators();

const now = new Date().toISOString();
const org: Org = {
  id: 'sample-shelter',
  name: 'Örnek Barınak',
  timeZone: 'Europe/Istanbul',
  createdAt: now,
};
const people = [
  { uid: 'sample-admin', name: 'Elif Örnek', email: 'elif@example.com', role: 'admin' },
  { uid: 'sample-member', name: 'Mert Örnek', email: 'mert@example.com', role: 'member' },
] as const;

const refs = orgRefs(db, org.id);
await db.recursiveDelete(refs.org);
const writer = db.bulkWriter();
void writer.set(refs.org, org);

for (const { uid, name, email, role } of people) {
  await auth.deleteUser(uid).catch(() => undefined); // Absent on the first run.
  await auth.importUsers([
    {
      uid,
      email,
      emailVerified: true,
      displayName: name,
      providerData: [{ uid: randomUUID(), providerId: 'google.com', email, displayName: name }],
    },
  ]);
  const member: Member = { uid, name, email, role, joinedAt: now };
  void writer.set(refs.members.doc(uid), member);
}

const data = createSeed();
const lastByYear = new Map<string, number>();
for (const animal of data.animals) {
  void writer.set(refs.animals.doc(animal.id), animal);
  const [, year, number] = animal.code.split('-');
  lastByYear.set(year, Math.max(lastByYear.get(year) ?? 0, Number(number)));
}
for (const [year, last] of lastByYear)
  void writer.set(refs.counters.doc(`animals-${year}`), { last });
for (const care of data.care) void writer.set(refs.care.doc(care.id), care);
for (const item of data.stockItems) void writer.set(refs.stockItems.doc(item.id), item);
for (const movement of data.movements) void writer.set(refs.movements.doc(movement.id), movement);
for (const event of data.events) void writer.set(refs.events.doc(event.id), event);
await writer.close();

console.log(`Sample shelter ready. Sign in as ${people.map((p) => p.email).join(' or ')}.`);
