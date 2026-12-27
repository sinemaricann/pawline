// Who may see and change what. Every refusal here protects one shelter from another.

import {
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import { deleteObject, getBytes, ref, uploadBytes } from 'firebase/storage';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  addMember,
  animalInput,
  createOrg,
  failure,
  openSignedOut,
  signIn,
  stockInput,
  stored,
  type Browser,
} from './backend';

const DENIED = { status: 'permission-denied' };
const READABLE = ['members', 'animals', 'care', 'stockItems', 'movements', 'events'];

let ours: string;
let theirs: string;
let admin: Browser;
let member: Browser;
let outsider: Browser;
let animalId: string;
let itemId: string;

beforeAll(async () => {
  [ours, theirs] = await Promise.all([createOrg(), createOrg()]);
  [admin, member, outsider] = await Promise.all([
    addMember(ours, 'Ayşe', 'admin'),
    addMember(ours, 'Mehmet'),
    addMember(theirs, 'Zehra', 'admin'),
  ]);
  ({ id: animalId } = await member.run('createAnimal', ours, animalInput()));
  ({ id: itemId } = await member.run('createStockItem', ours, stockInput(10)));
});

describe('reading', () => {
  it('lets members read their own shelter', async () => {
    expect((await getDoc(doc(member.db, 'orgs', ours))).exists()).toBe(true);
    for (const name of READABLE) {
      await expect(getDocs(collection(member.db, 'orgs', ours, name))).resolves.toBeDefined();
    }
  });

  it.each(['another shelter', 'nobody'])('refuses %s', async (who) => {
    const { db } = who === 'nobody' ? openSignedOut() : outsider;
    expect(await failure(getDoc(doc(db, 'orgs', ours)))).toEqual(DENIED);
    for (const name of READABLE) {
      expect(await failure(getDocs(collection(db, 'orgs', ours, name))), name).toEqual(DENIED);
    }
    expect(await failure(getDoc(doc(db, 'orgs', ours, 'animals', animalId)))).toEqual(DENIED);
  });

  it('shows invitations to administrators only, and internal records to nobody', async () => {
    await expect(getDocs(collection(admin.db, 'orgs', ours, 'invites'))).resolves.toBeDefined();
    expect(await failure(getDocs(collection(member.db, 'orgs', ours, 'invites')))).toEqual(DENIED);
    for (const name of ['counters', 'commands']) {
      expect(await failure(getDocs(collection(admin.db, 'orgs', ours, name)))).toEqual(DENIED);
    }
  });

  it('lets people find their own shelters, but not who else is where', async () => {
    const members = collectionGroup(member.db, 'members');
    const mine = await getDocs(query(members, where('uid', '==', member.uid)));
    expect(mine.docs.map((d) => d.ref.parent.parent?.id)).toEqual([ours]);
    expect(await failure(getDocs(members))).toEqual(DENIED);
    const others = query(members, where('uid', '==', outsider.uid));
    expect(await failure(getDocs(others))).toEqual(DENIED);
  });
});

describe('writing', () => {
  it('is never possible directly, not even for an administrator', async () => {
    const animal = doc(admin.db, 'orgs', ours, 'animals', animalId);
    expect(await failure(setDoc(animal, { name: 'X' }, { merge: true }))).toEqual(DENIED);
    expect(await failure(deleteDoc(animal))).toEqual(DENIED);
    const self = doc(outsider.db, 'orgs', ours, 'members', outsider.uid);
    expect(await failure(setDoc(self, { uid: outsider.uid, role: 'admin' }))).toEqual(DENIED);
  });

  // One test for each command, as the emulator is slow to start each function. Inputs are
  // functions because the IDs in them exist only after `beforeAll`.
  it.each<[string, () => object]>([
    ['createAnimal', () => animalInput()],
    ['updateAnimal', () => ({ ...animalInput(), animalId, version: 1 })],
    ['setAdoptionStatus', () => ({ animalId, status: 'ready', note: '' })],
    ['revertAdoptionStatus', () => ({ animalId, previous: 'ready', current: 'not-ready' })],
    ['closeAnimal', () => ({ animalId, reason: 'other', date: '2026-06-01', note: '' })],
    ['reopenAnimal', () => ({ animalId })],
    ['addCare', () => ({ animalId })],
    ['completeCare', () => ({ careId: 'x' })],
    ['reopenCare', () => ({ careId: 'x' })],
    ['createStockItem', () => stockInput(1, 'Yeni')],
    ['updateStockItem', () => ({ itemId, version: 1 })],
    ['addMovement', () => ({ itemId, type: 'out', quantity: 1, date: '2026-06-01', note: '' })],
    ['reverseMovement', () => ({ movementId: 'x' })],
    ['inviteMember', () => ({ email: 'x@example.com', role: 'admin' })],
    ['cancelInvite', () => ({ email: 'x@example.com' })],
    ['changeMemberRole', () => ({ memberId: member.uid, role: 'admin' })],
    ['removeMember', () => ({ memberId: member.uid })],
  ])('is refused for other shelters by %s', async (name, input) => {
    const countEvents = async () => (await stored(ours).events.count().get()).data().count;
    const before = await countEvents();
    expect(await failure(outsider.run(name, ours, input()))).toEqual(DENIED);
    const signedOut = failure(openSignedOut().run(name, ours, input()));
    expect(await signedOut).toEqual({ status: 'unauthenticated' });
    expect(await countEvents()).toBe(before);
  });

  it("cannot reach another shelter's record through one's own", async () => {
    const call = outsider.run('reopenAnimal', theirs, { animalId });
    expect(await failure(call)).toEqual({ status: 'not-found', code: 'not-found' });
  });
});

describe('photos', () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff]);
  const type = { contentType: 'image/jpeg' };
  const at = (browser: Pick<Browser, 'storage'>, path: string) => ref(browser.storage, path);

  it('can be added and seen by members only', async () => {
    const path = `orgs/${ours}/photos/first.jpg`;
    await uploadBytes(at(member, path), jpeg, type);
    expect((await getBytes(at(admin, path))).byteLength).toBe(3);
    const refused = { status: 'unauthorized' };
    expect(await failure(getBytes(at(outsider, path)))).toEqual(refused);
    expect(await failure(getBytes(at(openSignedOut(), path)))).toEqual(refused);
    const intrusion = at(outsider, `orgs/${ours}/photos/second.jpg`);
    expect(await failure(uploadBytes(intrusion, jpeg, type))).toEqual(refused);
  });

  it('must be small JPEG files and cannot be replaced or deleted', async () => {
    const refused = { status: 'unauthorized' };
    const path = (name: string) => at(member, `orgs/${ours}/photos/${name}`);
    const html = { contentType: 'text/html' };
    expect(await failure(uploadBytes(path('page.jpg'), jpeg, html))).toEqual(refused);
    const tooBig = new Uint8Array(1024 * 1024);
    expect(await failure(uploadBytes(path('big.jpg'), tooBig, type))).toEqual(refused);

    await uploadBytes(path('kept.jpg'), jpeg, type);
    expect(await failure(uploadBytes(path('kept.jpg'), jpeg, type))).toEqual(refused);
    expect(await failure(deleteObject(path('kept.jpg')))).toEqual(refused);
  });

  it('can only be linked from their own shelter', async () => {
    const link = (photo: string) => member.run('createAnimal', ours, animalInput({ photo }));
    await expect(link(`orgs/${ours}/photos/first.jpg`)).resolves.toHaveProperty('id');
    for (const photo of [`orgs/${theirs}/photos/a.jpg`, 'https://example.com/a.jpg']) {
      expect(await failure(link(photo))).toMatchObject({ fields: { photo: 'invalid-value' } });
    }
  });
});

describe('joining a shelter', () => {
  it('needs an invitation for the same verified address', async () => {
    const orgId = await createOrg();
    const boss = await addMember(orgId, 'Ayşe', 'admin');
    const email = `Ilgin.${crypto.randomUUID()}@Example.com`;
    await boss.run('inviteMember', orgId, { email, role: 'member' });

    const noInvite = { status: 'failed-precondition', code: 'no-invite' };
    const stranger = await signIn('Yabancı');
    expect(await failure(stranger.run('acceptInvite', orgId))).toEqual(noInvite);

    const guest = await signIn('Ilgın', { email });
    expect(await failure(getDoc(doc(guest.db, 'orgs', orgId)))).toEqual(DENIED);
    await guest.run('acceptInvite', orgId);
    expect((await getDoc(doc(guest.db, 'orgs', orgId))).exists()).toBe(true);
    expect((await stored(orgId).members.doc(guest.uid).get()).data()).toMatchObject({
      name: 'Ilgın',
      role: 'member',
    });
    expect((await stored(orgId).invites.get()).empty).toBe(true);
  });

  it('does not work with an expired or cancelled invitation', async () => {
    const orgId = await createOrg();
    const boss = await addMember(orgId, 'Ayşe', 'admin');
    const guest = await signIn('Mehmet');
    const noInvite = { status: 'failed-precondition', code: 'no-invite' };

    const { id } = await boss.run('inviteMember', orgId, { email: guest.email, role: 'member' });
    await stored(orgId).invites.doc(id).update({ expiresAt: '2020-01-01T00:00:00.000Z' });
    expect(await failure(guest.run('acceptInvite', orgId))).toEqual(noInvite);

    await boss.run('inviteMember', orgId, { email: guest.email, role: 'member' });
    await boss.run('cancelInvite', orgId, { email: guest.email });
    expect(await failure(guest.run('acceptInvite', orgId))).toEqual(noInvite);
  });
});

describe('managing members', () => {
  it('is for administrators', async () => {
    const promote = { memberId: member.uid, role: 'admin' };
    expect(await failure(member.run('changeMemberRole', ours, promote))).toEqual(DENIED);
    const invite = { email: 'x@example.com', role: 'admin' };
    expect(await failure(member.run('inviteMember', ours, invite))).toEqual(DENIED);
    expect(await failure(admin.run('inviteMember', ours, { ...invite, email: 'x' }))).toEqual({
      status: 'invalid-argument',
      fields: { email: 'invalid-email' },
    });
  });

  it('takes effect at once when someone is removed', async () => {
    const orgId = await createOrg();
    const [boss, leaver] = await Promise.all([
      addMember(orgId, 'Ayşe', 'admin'),
      addMember(orgId, 'Mehmet'),
    ]);
    await expect(getDoc(doc(leaver.db, 'orgs', orgId))).resolves.toBeDefined();
    await boss.run('removeMember', orgId, { memberId: leaver.uid });
    expect(await failure(getDocs(collection(leaver.db, 'orgs', orgId, 'animals')))).toEqual(DENIED);
    expect(await failure(leaver.run('createAnimal', orgId, animalInput()))).toEqual(DENIED);
  });

  it('always leaves an administrator, even if two resign together', async () => {
    const orgId = await createOrg();
    const admins = await Promise.all([
      addMember(orgId, 'Ayşe', 'admin'),
      addMember(orgId, 'Mehmet', 'admin'),
    ]);
    const results = await Promise.allSettled(
      admins.map((a) => a.run('changeMemberRole', orgId, { memberId: a.uid, role: 'member' })),
    );
    expect(results.map((r) => r.status).sort()).toEqual(['fulfilled', 'rejected']);
    const left = await stored(orgId).members.where('role', '==', 'admin').get();
    expect(left.size).toBe(1);
  });
});
