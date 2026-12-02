/**
 * Firebase web config for the Pantheon project (free Spark plan). Not a secret: it identifies the project.
 * Data is protected by Google sign-in, the Firestore security rules (firestore.rules) and the
 * authorized-domain list in Firebase Authentication.
 */
export const firebaseConfig = {
  apiKey: 'AIzaSyCVA5cKXo6exWoJDHG1GSH9NZIIasNTPoI',
  authDomain: 'project-pantheon-ad834.firebaseapp.com',
  projectId: 'project-pantheon-ad834',
  storageBucket: 'project-pantheon-ad834.firebasestorage.app',
  messagingSenderId: '696782206001',
  appId: '1:696782206001:web:489eee0d66db7f8c1a5110',
} as const;

/** Firestore batches hold at most 500 writes; stay under it. */
export const PUSH_BATCH = 400;
/** Pull a little before the last cursor: server timestamps from concurrent writes can land slightly out of order. */
export const PULL_OVERLAP_MS = 60_000;
