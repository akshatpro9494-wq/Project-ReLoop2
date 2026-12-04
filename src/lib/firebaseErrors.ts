import { auth } from './firebase';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const currentUser = auth?.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid,
      email: currentUser?.email,
      emailVerified: currentUser?.emailVerified,
      isAnonymous: currentUser?.isAnonymous,
      tenantId: currentUser?.tenantId,
      providerInfo:
        currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo), { cause: error });
}

export function formatUserError(error: unknown, fallback = 'Operation could not be completed.'): string {
  if (!(error instanceof Error)) return fallback;
  const raw = error.message || '';
  if (raw.startsWith('{') && raw.includes('"operationType"')) {
    try {
      const parsed = JSON.parse(raw) as Partial<FirestoreErrorInfo>;
      const inner = (parsed.error || '').toLowerCase();
      if (inner.includes('permission') || inner.includes('insufficient')) {
        return 'Your account does not have permission for this action.';
      }
      if (inner.includes('unavailable') || inner.includes('offline')) {
        return 'The database is currently unreachable. Check your connection and try again.';
      }
      if (inner.includes('already-exists') || inner.includes('already_exists')) {
        return 'This record or reservation slot is already taken.';
      }
      if (inner.includes('not-found') || inner.includes('not_found')) {
        return 'The requested record could not be found.';
      }
      return `Could not complete the database ${parsed.operationType || 'write'} operation.`;
    } catch {
      return fallback;
    }
  }
  return raw || fallback;
}

export interface AuthErrorDetail {
  code: string;
  message: string;
  unauthorizedDomainHost?: string;
}

export function formatFirebaseAuthError(error: unknown): AuthErrorDetail {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : 'auth/unknown';

  if (code === 'auth/unauthorized-domain') {
    const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
    return {
      code,
      unauthorizedDomainHost: host,
      message: `Domain "${host}" is not authorized for Firebase Google Sign-In. Add "${host}" in Firebase Console -> Authentication -> Settings -> Authorized domains.`,
    };
  }
  if (code === 'auth/popup-closed-by-user') {
    return {
      code,
      message: 'Google Sign-In window was closed before completing authentication.',
    };
  }
  if (code === 'auth/popup-blocked') {
    return {
      code,
      message: 'Sign-In popup was blocked by the browser. Allow popups or try redirect sign-in.',
    };
  }
  return {
    code,
    message: error instanceof Error ? error.message : 'Unable to complete Google Sign-In.',
  };
}
