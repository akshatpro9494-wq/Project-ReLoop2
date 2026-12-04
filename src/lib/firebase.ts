import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  reauthenticateWithPopup,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  memoryLocalCache,
  type Firestore,
} from 'firebase/firestore';
import { getStorage, type FirebaseStorage } from 'firebase/storage';
import { firestoreDatabaseId, isFirebaseConfigured, resolvedConfig } from './firebaseConfig';

let app: FirebaseApp | undefined;
let db: Firestore;
let auth: Auth | undefined;
let storage: FirebaseStorage | undefined;

async function testConnection(database: Firestore) {
  try {
    await getDocFromServer(doc(database, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

if (isFirebaseConfigured) {
  app = getApps()[0] ?? initializeApp(resolvedConfig);
  try {
    db = initializeFirestore(
      app,
      {
        ignoreUndefinedProperties: true,
        localCache: memoryLocalCache(),
      },
      firestoreDatabaseId
    );
  } catch {
    db = getFirestore(app, firestoreDatabaseId);
  }
  auth = getAuth(app);
  if (resolvedConfig.storageBucket) {
    storage = getStorage(app);
  }
  if (typeof window !== 'undefined') {
    void testConnection(db);
  }
}

export { app, db, auth, storage, firestoreDatabaseId };

export async function signInWithGoogle() {
  if (!auth) throw new Error('Google sign-in requires a configured Firebase project.');
  const googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: 'select_account' });
  try {
    return await signInWithPopup(auth, googleProvider);
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code: unknown }).code)
        : '';
    if (code === 'auth/popup-blocked') {
      await signInWithRedirect(auth, googleProvider);
      return null;
    }
    throw err;
  }
}

export async function signOutFirebase() {
  if (auth) await signOut(auth);
}

export function reauthenticateAccount(user: User) {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  return reauthenticateWithPopup(user, provider);
}
