import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { setGlobalOptions } from 'firebase-functions';

// `maxInstances` also limits what a flood of requests can cost.
setGlobalOptions({ region: 'europe-west1', maxInstances: 10 });

initializeApp();
getFirestore().settings({ ignoreUndefinedProperties: true });
