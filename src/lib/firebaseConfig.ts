import appletConfig from '../../firebase-applet-config.json';

const hasMetaEnv =
  typeof import.meta !== 'undefined' &&
  typeof import.meta.env === 'object' &&
  import.meta.env !== null;

const rawDatabaseId =
  (hasMetaEnv ? import.meta.env.VITE_FIREBASE_FIRESTORE_DATABASE_ID : undefined) ||
  appletConfig.firestoreDatabaseId ||
  '(default)';

export const firestoreDatabaseId = rawDatabaseId.trim() || '(default)';

export const resolvedConfig = {
  apiKey: (hasMetaEnv ? import.meta.env.VITE_FIREBASE_API_KEY : undefined) || appletConfig.apiKey || '',
  authDomain:
    (hasMetaEnv ? import.meta.env.VITE_FIREBASE_AUTH_DOMAIN : undefined) ||
    appletConfig.authDomain ||
    '',
  projectId:
    (hasMetaEnv ? import.meta.env.VITE_FIREBASE_PROJECT_ID : undefined) ||
    appletConfig.projectId ||
    '',
  storageBucket:
    (hasMetaEnv ? import.meta.env.VITE_FIREBASE_STORAGE_BUCKET : undefined) ||
    appletConfig.storageBucket ||
    '',
  messagingSenderId:
    (hasMetaEnv ? import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID : undefined) ||
    appletConfig.messagingSenderId ||
    '',
  appId: (hasMetaEnv ? import.meta.env.VITE_FIREBASE_APP_ID : undefined) || appletConfig.appId || '',
};

export const isFirebaseConfigured = Boolean(
  resolvedConfig.apiKey &&
    resolvedConfig.authDomain &&
    resolvedConfig.projectId &&
    resolvedConfig.appId
);
