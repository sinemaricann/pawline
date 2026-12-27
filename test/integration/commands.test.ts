// What happens when people work at the same time, connections drop and input is bad.

import { randomUUID } from 'node:crypto';
import { isoDateIn } from '@bakim-defteri/domain/dates';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  addMember,
  animalInput,
  createOrg,
  failure,
  stockInput,
  stored,
  type Browser,
} from './backend';

const DAY = '2026-06-01';

let orgId: string;
let ayse: Browser;
let mehmet: Browser;

beforeAll(async () => {
  orgId = await createOrg();
  [ayse, mehmet] = await Promise.all([addMember(orgId, 'Ayşe'), addMember(orgId, 'Mehmet')]);
});

const withdraw = (who: Browser, itemId: string, quantity: number) =>
  who.run('addMovement', orgId, { itemId, type: 'out', quantity, date: DAY, note: '' });

describe('two people at the same time', () => {
  it('cannot take out more stock than there is', async () => {
    const { id } = await ayse.run('createStockItem', orgId, stockInput(10, 'Ortak mama'));
    const results = await Promise.allSettled([
      withdraw(ayse, id, 7),
      withdraw(mehmet, id, 7),
      withdraw(ayse, id, 7),
    ]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect((await stored(orgId).stockItems.doc(id).get()).data()?.quantity).toBe(3);
    const movements = await stored(orgId).movements.where('itemId', '==', id).get();
    expect(movements.size).toBe(2);
  });

  it('get different record numbers', async () => {
    const input = animalInput({ intakeDate: '2025-03-01' });
    const people = [ayse, mehmet, ayse, mehmet];
    const created = await Promise.all(people.map((p) => p.run('createAnimal', orgId, input)));
    const codes = await Promise.all(
      created.map(async ({ id }) => (await stored(orgId).animals.doc(id).get()).data()?.code),
    );
    expect(codes.sort()).toEqual(['BD-2025-001', 'BD-2025-002', 'BD-2025-003', 'BD-2025-004']);
  });

  it('cannot both create the same stock item', async () => {
    const create = (p: Browser) => p.run('createStockItem', orgId, stockInput(0, 'Tek ürün'));
    const results = await Promise.allSettled([create(ayse), create(mehmet)]);
    expect(results.map((r) => r.status).sort()).toEqual(['fulfilled', 'rejected']);
  });

  it('cannot overwrite each other in an edit form', async () => {
    const { id: animalId } = await ayse.run('createAnimal', orgId, animalInput());
    const edit = (p: Browser, name: string) =>
      p.run('updateAnimal', orgId, { ...animalInput({ name }), animalId, version: 1 });
    await edit(ayse, 'Ada');
    expect(await failure(edit(mehmet, 'Bora'))).toEqual({
      status: 'failed-precondition',
      code: 'stale',
    });
    expect((await stored(orgId).animals.doc(animalId).get()).data()?.name).toBe('Ada');
  });
});

describe('a repeated request', () => {
  it('is carried out once and gets the same answer', async () => {
    const { id } = await ayse.run('createStockItem', orgId, stockInput(10, 'Tekrar mama'));
    const commandId = randomUUID();
    const input = { itemId: id, type: 'out', quantity: 4, date: DAY, note: '' };
    const send = () => ayse.run('addMovement', orgId, input, commandId);
    const [first, second] = await Promise.all([send(), send()]);
    expect(second).toEqual(first);
    expect(await send()).toEqual(first);
    expect((await stored(orgId).stockItems.doc(id).get()).data()?.quantity).toBe(6);
  });

  it("cannot reveal another person's result", async () => {
    const commandId = randomUUID();
    await ayse.run('createAnimal', orgId, animalInput(), commandId);
    const copy = mehmet.run('createAnimal', orgId, animalInput(), commandId);
    expect(await failure(copy)).toEqual({ status: 'already-exists' });
  });
});

describe('the server', () => {
  it('uses the signed-in user and its own clock, whatever the request says', async () => {
    const forged = { ...animalInput(), createdAt: '2000', by: { id: 'x', name: 'Başkası' } };
    const { id } = await ayse.run('createAnimal', orgId, forged);
    const events = await stored(orgId).events.where('animalId', '==', id).get();
    const [event] = events.docs.map((d) => d.data());
    expect(event.by).toEqual({ id: ayse.uid, name: 'Ayşe' });
    expect(Math.abs(Date.now() - Date.parse(event.at))).toBeLessThan(60_000);
  });

  it("decides what is today by the shelter's timezone", async () => {
    // These two are 25 hours apart, so today in one is always the future in the other.
    const [ahead, behind] = await Promise.all([
      createOrg('Pacific/Kiritimati'),
      createOrg('Pacific/Niue'),
    ]);
    const [early, late] = await Promise.all([addMember(ahead, 'Ayşe'), addMember(behind, 'Can')]);
    const input = animalInput({ intakeDate: isoDateIn('Pacific/Kiritimati', new Date()) });
    await expect(early.run('createAnimal', ahead, input)).resolves.toHaveProperty('id');
    expect(await failure(late.run('createAnimal', behind, input))).toMatchObject({
      fields: { intakeDate: 'future-date' },
    });
  });

  it('explains bad input field by field, and survives nonsense', async () => {
    const bad = { ...animalInput({ name: ' ' }), species: 7, intakeDate: null, art: 'x' };
    expect(await failure(ayse.run('createAnimal', orgId, bad))).toEqual({
      status: 'invalid-argument',
      fields: {
        name: 'required',
        species: 'invalid-value',
        intakeDate: 'invalid-value',
        art: 'invalid-value',
      },
    });
    const { status, fields } = await failure(ayse.run('createStockItem', orgId, {}));
    expect(status).toBe('invalid-argument');
    expect(Object.keys(fields ?? {})).toHaveLength(5);
    const path = { careId: '../../members/x' };
    expect(await failure(ayse.run('completeCare', orgId, path))).toMatchObject({
      status: 'invalid-argument',
    });
    const malformed = ayse.run('createAnimal', 'a/b', animalInput());
    expect(await failure(malformed)).toEqual({ status: 'invalid-argument' });
  });
});

describe('a working day', () => {
  it('plans, completes and undoes care, and logs every step', async () => {
    const { id: animalId } = await ayse.run('createAnimal', orgId, animalInput());
    const plan = { type: 'vaccine', title: 'Kuduz aşısı', status: 'planned', notes: '' };
    const date = isoDateIn('Europe/Istanbul', new Date());
    const { id: careId } = await ayse.run('addCare', orgId, { ...plan, date, animalId });
    await mehmet.run('completeCare', orgId, { careId });
    const done = (await stored(orgId).care.doc(careId).get()).data();
    expect(done).toMatchObject({ status: 'completed', completedBy: { name: 'Mehmet' } });

    await mehmet.run('reopenCare', orgId, { careId });
    const reopened = (await stored(orgId).care.doc(careId).get()).data();
    expect(reopened).toMatchObject({ status: 'planned' });
    expect(reopened).not.toHaveProperty('completedBy');

    const events = await stored(orgId).events.where('animalId', '==', animalId).get();
    expect(events.docs.map((d) => d.data().kind).sort()).toEqual([
      'animal-created',
      'care-completed',
      'care-planned',
      'care-reopened',
    ]);
  });

  it('adopts, reverts, closes and reopens an animal', async () => {
    const { id: animalId } = await ayse.run('createAnimal', orgId, animalInput());
    const current = async () => (await stored(orgId).animals.doc(animalId).get()).data();
    await ayse.run('setAdoptionStatus', orgId, { animalId, status: 'adopted', note: '' });
    expect((await current())?.adoptionStatus).toBe('adopted');
    const undo = { animalId, previous: 'not-ready', current: 'adopted' };
    await ayse.run('revertAdoptionStatus', orgId, undo);
    expect((await current())?.adoptionStatus).toBe('not-ready');
    await ayse.run('closeAnimal', orgId, { animalId, reason: 'transfer', date: DAY, note: '' });
    expect((await current())?.closed).toMatchObject({ reason: 'transfer' });
    await ayse.run('reopenAnimal', orgId, { animalId });
    expect(await current()).not.toHaveProperty('closed');
  });

  it('edits a stock item and reverses a movement', async () => {
    const { id: itemId } = await ayse.run('createStockItem', orgId, stockInput(10, 'Düzeltme'));
    const { initialQuantity: _initial, ...details } = stockInput(0, 'Düzeltme 2');
    await ayse.run('updateStockItem', orgId, { ...details, itemId, version: 1 });
    const { id: movementId } = await withdraw(ayse, itemId, 4);
    await mehmet.run('reverseMovement', orgId, { movementId });
    const item = (await stored(orgId).stockItems.doc(itemId).get()).data();
    expect(item).toMatchObject({ name: 'Düzeltme 2', quantity: 10 });
    const again = mehmet.run('reverseMovement', orgId, { movementId });
    expect(await failure(again)).toMatchObject({ code: 'cannot-undo' });
  });
});
