import { createRemoteJWKSet, jwtVerify } from 'jose';
import { getAppletFirebaseConfig } from '../appletConfig.ts';
import { checkSingleInstanceRateLimit } from './rateLimit.ts';

const keys = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')
);

export function getServerFirebaseProjectId(): string {
  const applet = getAppletFirebaseConfig();
  return (
    process.env.FIREBASE_PROJECT_ID ||
    process.env.VITE_FIREBASE_PROJECT_ID ||
    applet.projectId ||
    ''
  ).trim();
}

export function isAiConfigured() {
  return Boolean(
    process.env.RELOOP_ENABLE_AI === 'true' &&
      getServerFirebaseProjectId() &&
      process.env.GEMINI_API_KEY?.trim()
  );
}

export interface VerifiedFirebaseUser {
  uid: string;
  emailVerified: boolean;
  token: string;
}

export async function verifyFirebaseBearerToken(
  authorization: string | undefined
): Promise<
  | { ok: true; user: VerifiedFirebaseUser }
  | { ok: false; status: 401 | 403 | 503; message: string }
> {
  const project = getServerFirebaseProjectId();
  if (!project) {
    return { ok: false, status: 503, message: 'Firebase project verification is not configured.' };
  }
  const token = authorization?.match(/^Bearer ([\w.-]{1,4096})$/)?.[1];
  if (!token) {
    return { ok: false, status: 401, message: 'Sign in with Google before performing this action.' };
  }
  try {
    const { payload } = await jwtVerify(token, keys, {
      issuer: `https://securetoken.google.com/${project}`,
      audience: project,
      algorithms: ['RS256'],
      requiredClaims: ['exp', 'iat', 'sub', 'auth_time'],
    });
    if (payload.email_verified !== true || !payload.sub) {
      return { ok: false, status: 403, message: 'A verified Google account is required.' };
    }
    return {
      ok: true,
      user: {
        uid: String(payload.sub),
        emailVerified: true,
        token,
      },
    };
  } catch {
    return { ok: false, status: 401, message: 'Session expired. Sign in again to continue.' };
  }
}

export async function authorizeItemAssistant(authorization: string | undefined) {
  if (!isAiConfigured()) return { status: 503, message: 'Item suggestions are currently unavailable.' };
  const verified = await verifyFirebaseBearerToken(authorization);
  if (!verified.ok) {
    return {
      status: verified.status,
      message:
        verified.status === 401
          ? 'Sign in to request item suggestions.'
          : verified.message,
    };
  }
  if (!checkSingleInstanceRateLimit(`ai:${verified.user.uid}`, 10, 60_000).allowed) {
    return { status: 429, message: 'Item suggestion limit reached. Try again in a minute.' };
  }
  return null;
}
