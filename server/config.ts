import { getAppletFirebaseConfig } from './appletConfig.ts';
import { isAiConfigured } from './security/aiAccess.ts';
import { isValidUpiId } from '../src/lib/payments.ts';

export interface ServerConfigStatus {
  mode: 'public' | 'live';
  firebaseConfigured: boolean;
  firebaseProjectId: string | null;
  firestoreDatabaseId: string | null;
  storageBucket: string | null;
  storageProvider: 'firebase' | 'supabase' | 'disabled';
  namedDatabaseStorageCompatibility: 'supabase_proxy' | 'default_db_rules' | 'named_db_cross_service_limited';
  supabaseConfigured: boolean;
  geminiConfigured: boolean;
  externalUpiEnabled: boolean;
  confirmedUpiConfigured: boolean;
  liveListingsEnabled: boolean;
  liveCollectionsEnabled: boolean;
}

export function getServerConfigStatus(): ServerConfigStatus {
  const applet = getAppletFirebaseConfig();

  const projectId =
    process.env.FIREBASE_PROJECT_ID ||
    process.env.VITE_FIREBASE_PROJECT_ID ||
    applet.projectId ||
    null;
  const firestoreDatabaseId =
    process.env.VITE_FIREBASE_FIRESTORE_DATABASE_ID ||
    applet.firestoreDatabaseId ||
    (projectId ? '(default)' : null);
  const storageBucket =
    process.env.VITE_FIREBASE_STORAGE_BUCKET ||
    applet.storageBucket ||
    null;

  const apiKey = process.env.VITE_FIREBASE_API_KEY || applet.apiKey;
  const authDomain = process.env.VITE_FIREBASE_AUTH_DOMAIN || applet.authDomain;
  const appId = process.env.VITE_FIREBASE_APP_ID || applet.appId;

  const firebaseConfigured = Boolean(projectId && apiKey && authDomain && appId);
  const supabaseConfigured = Boolean(
    process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.SUPABASE_STORAGE_BUCKET
  );
  const supportsFirebaseDefaultStorage =
    firebaseConfigured && firestoreDatabaseId === '(default)' && Boolean(storageBucket);

  const requestedProvider = (process.env.VITE_STORAGE_PROVIDER || '').trim();
  const storageProvider: 'firebase' | 'supabase' | 'disabled' =
    supabaseConfigured && (requestedProvider === 'supabase' || !supportsFirebaseDefaultStorage)
      ? 'supabase'
      : supportsFirebaseDefaultStorage
        ? 'firebase'
        : 'disabled';

  const namedDatabaseStorageCompatibility =
    storageProvider === 'supabase'
      ? 'supabase_proxy'
      : firestoreDatabaseId === '(default)'
        ? 'default_db_rules'
        : 'named_db_cross_service_limited';

  const confirmedVpa = process.env.VITE_CONFIRMED_UPI_VPA || '';
  const externalUpiFlag = process.env.VITE_ENABLE_EXTERNAL_UPI === 'true';

  return {
    mode: process.env.VITE_APP_MODE === 'live' ? 'live' : 'public',
    firebaseConfigured,
    firebaseProjectId: projectId,
    firestoreDatabaseId,
    storageBucket,
    storageProvider,
    namedDatabaseStorageCompatibility,
    supabaseConfigured,
    geminiConfigured: isAiConfigured(),
    externalUpiEnabled: externalUpiFlag,
    confirmedUpiConfigured:
      firebaseConfigured &&
      externalUpiFlag &&
      isValidUpiId(confirmedVpa) &&
      Boolean(process.env.VITE_CONFIRMED_UPI_NAME?.trim() && process.env.VITE_CONFIRMED_UPI_PARTNER_ID?.trim()),
    liveListingsEnabled: firebaseConfigured && process.env.VITE_ENABLE_LIVE_LISTINGS === 'true',
    liveCollectionsEnabled: firebaseConfigured && process.env.VITE_ENABLE_LIVE_COLLECTIONS === 'true',
  };
}
