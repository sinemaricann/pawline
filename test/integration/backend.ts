// Talks to the emulators the way the app will: as a signed-in browser. Shelters are
// set up directly in the database, with new IDs so that tests cannot affect each other.

import { randomUUID } from 'node:crypto';
import type { FieldErrors } from '@bakim-defteri/domain/errors';
import type { NewAnimalInput } from '@bakim-defteri/domain/schemas';
import type { Role } from '@bakim-defteri/domain/types';
import { initializeApp as initializeAdmin } from 'firebase-admin/app';
import { getFirestore as getAdminFirestore } from 'firebase-admin/firestore';
import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  connectAuthEmulator,
  getAuth,
  GoogleAuthProvider,
  signInWithCredential,
} from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore, type Firestore } from 'firebase/firestore';
import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions';
import { connectStorageEmulator, getStorage, type FirebaseStorage } from 'firebase/storage';
import { orgRefs } from '../../functions/src/paths';

const PROJECT = 'demo-bakim-defteri';
const HOST = '127.0.0.1';

const adminDb = getAdminFirestore(initializeAdmin({ projectId: PROJECT }));

export type CallError = { status: string; code?: string; fields?: Record<string, string> };

export interface Browser {
  uid: string;
  email: string;
  db: Firestore;
  storage: FirebaseStorage;
  /** Runs a command. Pass `commandId` to repeat an earlier one. */
  run: (name: string, orgId: string, input?: object, commandId?: string) => Promise<{ id: string }>;
}

function connect(app: FirebaseApp) {
  const auth = getAuth(app);
  const db = getFirestore(app);
  const functions = getFunctions(app, 'europe-west1');
  const storage = getStorage(app);
  connectAuthEmulator(auth, `http://${HOST}:9099`, { disableWarnings: true });
  connectFirestoreEmulator(db, HOST, 8080);
  connectFunctionsEmulator(functions, HOST, 5001);
  connectStorageEmulator(storage, HOST, 9199);

  const run: Browser['run'] = async (name, orgId, input = {}, commandId = randomUUID()) => {
    const result = await httpsCallable(functions, name)({ orgId, commandId, input });
    return result.data as { id: string };
  };
  return { auth, db, storage, run };
}

const newApp = () =>
  initializeApp(
    { projectId: PROJECT, apiKey: 'emulator', storageBucket: `${PROJECT}.appspot.com` },
    randomUUID(),
  );

export function openSignedOut(): Omit<Browser, 'uid' | 'email'> {
  const { db, storage, run } = connect(newApp());
  return { db, storage, run };
}

/** Signs in with a made-up Google account. */
export async function signIn(name: string, options: { email?: string; isVerified?: boolean } = {}) {
  const { auth, db, storage, run } = connect(newApp());
  const email = options.email ?? `${randomUUID()}@example.com`;
  const token = { sub: randomUUID(), email, email_verified: options.isVerified ?? true, name };
  const credential = GoogleAuthProvider.credential(JSON.stringify(token));
  const { user } = await signInWithCredential(auth, credential);
  return { uid: user.uid, email, db, storage, run } satisfies Browser;
}

export async function createOrg(timeZone = 'Europe/Istanbul'): Promise<string> {
  const id = randomUUID();
  const createdAt = new Date().toISOString();
  await orgRefs(adminDb, id).org.set({ id, name: 'Test Barınağı', timeZone, createdAt });
  return id;
}

export async function addMember(orgId: string, name: string, role: Role = 'member') {
  const browser = await signIn(name);
  const { uid, email } = browser;
  const member = { uid, name, email, role, joinedAt: new Date().toISOString() };
  await orgRefs(adminDb, orgId).members.doc(uid).set(member);
  return browser;
}

/** Everything stored for a shelter, read without security rules. */
export const stored = (orgId: string) => orgRefs(adminDb, orgId);

/** Waits for a call to fail and returns what the app would see. */
export async function failure(call: Promise<unknown>): Promise<CallError> {
  try {
    await call;
  } catch (e) {
    const { code = '', details } = e as {
      code?: string;
      details?: { code?: string; fields?: FieldErrors };
    };
    const fields = details?.fields;
    return {
      status: code.replace(/^\w+\//, ''),
      ...(details?.code ? { code: details.code } : {}),
      ...(fields
        ? { fields: Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, v.code])) }
        : {}),
    };
  }
  throw new Error('Expected the call to be refused.');
}

export function animalInput(overrides: Partial<NewAnimalInput> = {}): NewAnimalInput {
  const color = '#000000';
  return {
    name: 'Zeytin',
    species: 'dog',
    sex: 'female',
    estimatedBirth: '2024-06',
    intakeDate: '2026-06-01',
    location: '',
    microchip: '',
    sterilized: 'unknown',
    healthStatus: 'healthy',
    adoptionStatus: 'not-ready',
    notes: '',
    art: { coat: color, accent: color, muzzle: color, bg: color, ears: 'semi', marking: 'none' },
    ...overrides,
  };
}

export const stockInput = (initialQuantity: number, name = 'Kuru mama') =>
  ({ name, category: 'food', unit: 'kg', minLevel: 5, initialQuantity }) as const;
