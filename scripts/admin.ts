// Admin access for scripts. Uses the emulators when their environment variables are set.

import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const projectId = process.env.GCLOUD_PROJECT ?? 'demo-bakim-defteri';
export const isEmulated = Boolean(process.env.FIRESTORE_EMULATOR_HOST);

const app = initializeApp({ projectId });
export const auth = getAuth(app);
export const db = getFirestore(app);
db.settings({ ignoreUndefinedProperties: true });

/** Sample data must never reach a real project. */
export function requireEmulators(): void {
  if (!isEmulated || !process.env.FIREBASE_AUTH_EMULATOR_HOST) {
    throw new Error('This script only runs against the emulators.');
  }
}
