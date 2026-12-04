import { getServerConfigStatus } from '../config.ts';
import { verifyFirebaseBearerToken } from '../security/aiAccess.ts';
import { checkSingleInstanceRateLimit, createRequestId } from '../security/rateLimit.ts';

const STORAGE_PATH_REGEX =
  /^(listings|collections)\/([A-Za-z0-9_-]{1,128})\/([A-Za-z0-9_-]{1,128})\/([A-Za-z0-9_-]{1,100})\.(jpg|webp)$/;
const MAX_OBJECT_BYTES = 5 * 1024 * 1024;

function getSupabaseEnv() {
  const url = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const bucket = (process.env.SUPABASE_STORAGE_BUCKET || '').trim();
  if (!url || !key || !bucket) return null;
  return { url, key, bucket };
}

function parseStoragePath(rawPath: string) {
  const match = rawPath.match(STORAGE_PATH_REGEX);
  if (!match) return null;
  return {
    fullPath: rawPath,
    scope: match[1] as 'listings' | 'collections',
    ownerUid: match[2],
    entityId: match[3],
    fileName: `${match[4]}.${match[5]}`,
    ext: match[5],
  };
}

function decodeFirestoreValue(value: Record<string, unknown> | undefined): unknown {
  if (!value) return undefined;
  if ('stringValue' in value) return String(value.stringValue);
  if ('booleanValue' in value) return Boolean(value.booleanValue);
  if ('integerValue' in value) return Number(value.integerValue);
  if ('doubleValue' in value) return Number(value.doubleValue);
  if ('nullValue' in value) return null;
  if ('arrayValue' in value) {
    const arr = value.arrayValue as { values?: Record<string, unknown>[] };
    return (arr.values || []).map((entry) => decodeFirestoreValue(entry));
  }
  if ('mapValue' in value) {
    const map = value.mapValue as { fields?: Record<string, Record<string, unknown>> };
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(map.fields || {})) {
      out[k] = decodeFirestoreValue(v);
    }
    return out;
  }
  return undefined;
}

async function fetchFirestoreDocument(
  collectionPath: string,
  bearerToken?: string
): Promise<Record<string, unknown> | null> {
  const cfg = getServerConfigStatus();
  if (!cfg.firebaseProjectId || !cfg.firestoreDatabaseId) return null;
  const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    cfg.firebaseProjectId
  )}/databases/${encodeURIComponent(cfg.firestoreDatabaseId)}/documents/${collectionPath}`;
  const res = await fetch(endpoint, {
    headers: bearerToken ? { Authorization: `Bearer ${bearerToken}` } : undefined,
  });
  if (!res.ok) return null;
  const docJson = (await res.json()) as { fields?: Record<string, Record<string, unknown>> };
  if (!docJson.fields) return null;
  const decoded: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(docJson.fields)) {
    decoded[key] = decodeFirestoreValue(val);
  }
  return decoded;
}

export async function handleStorageUpload(params: {
  authorization: string | undefined;
  body: unknown;
}) {
  const supa = getSupabaseEnv();
  if (!supa) {
    return {
      status: 503,
      body: {
        ok: false,
        requestId: createRequestId(),
        message: 'Compatible proxy object storage is not configured on this server.',
      },
    };
  }

  const verified = await verifyFirebaseBearerToken(params.authorization);
  if (!verified.ok) {
    return {
      status: verified.status,
      body: { ok: false, requestId: createRequestId(), message: verified.message },
    };
  }

  if (!checkSingleInstanceRateLimit(`upload:${verified.user.uid}`, 20, 60_000).allowed) {
    return {
      status: 429,
      body: {
        ok: false,
        requestId: createRequestId(),
        message: 'Upload rate limit reached. Try again in a minute.',
      },
    };
  }

  const payload =
    params.body && typeof params.body === 'object' ? (params.body as Record<string, unknown>) : {};
  const rawPath = typeof payload.path === 'string' ? payload.path.trim() : '';
  const mimeType = typeof payload.mimeType === 'string' ? payload.mimeType.trim() : '';
  const dataBase64 = typeof payload.dataBase64 === 'string' ? payload.dataBase64.trim() : '';

  const parsed = parseStoragePath(rawPath);
  if (!parsed || parsed.ownerUid !== verified.user.uid) {
    return {
      status: 403,
      body: {
        ok: false,
        requestId: createRequestId(),
        message: 'Storage uploads must be scoped to your signed-in account.',
      },
    };
  }
  if (mimeType !== 'image/webp' && mimeType !== 'image/jpeg') {
    return {
      status: 400,
      body: { ok: false, requestId: createRequestId(), message: 'Only JPEG or WebP images are permitted.' },
    };
  }
  if (!dataBase64 || dataBase64.length > 7_500_000) {
    return {
      status: 400,
      body: { ok: false, requestId: createRequestId(), message: 'Invalid or oversized image payload.' },
    };
  }

  const buffer = Buffer.from(dataBase64, 'base64');
  if (buffer.length === 0 || buffer.length > MAX_OBJECT_BYTES) {
    return {
      status: 400,
      body: { ok: false, requestId: createRequestId(), message: 'Image must be between 1 byte and 5 MB.' },
    };
  }

  const targetUrl = `${supa.url}/storage/v1/object/${encodeURIComponent(supa.bucket)}/${parsed.fullPath}`;
  const upRes = await fetch(targetUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${supa.key}`,
      apikey: supa.key,
      'Content-Type': mimeType,
      'x-upsert': 'false',
    },
    body: buffer,
  });

  if (!upRes.ok) {
    return {
      status: 502,
      body: {
        ok: false,
        requestId: createRequestId(),
        message: 'Object storage backend rejected the image upload.',
      },
    };
  }

  return {
    status: 201,
    body: {
      ok: true,
      requestId: createRequestId(),
      path: parsed.fullPath,
      bytes: buffer.length,
    },
  };
}

export async function handleStorageObjectRead(params: {
  authorization: string | undefined;
  rawPath: string;
}) {
  const supa = getSupabaseEnv();
  if (!supa) {
    return { status: 503, message: 'Object storage proxy is not configured.' };
  }

  const parsed = parseStoragePath(params.rawPath.trim());
  if (!parsed) {
    return { status: 400, message: 'Invalid object path.' };
  }

  let callerUid: string | null = null;
  let callerToken: string | undefined;
  if (params.authorization) {
    const verified = await verifyFirebaseBearerToken(params.authorization);
    if (verified.ok) {
      callerUid = verified.user.uid;
      callerToken = verified.user.token;
    }
  }

  const isOwner = Boolean(callerUid && callerUid === parsed.ownerUid);

  if (!isOwner) {
    if (parsed.scope === 'listings') {
      const listing = await fetchFirestoreDocument(`listings/${parsed.entityId}`, callerToken);
      const urls = Array.isArray(listing?.imageUrls) ? listing.imageUrls : [];
      const authorized =
        listing &&
        listing.ownerUid === parsed.ownerUid &&
        listing.status === 'active' &&
        listing.isDemoData === false &&
        urls.includes(parsed.fullPath);
      if (!authorized) {
        return { status: 403, message: 'Access to unpublished or private listing media is denied.' };
      }
    } else {
      if (!callerUid || !callerToken) {
        return { status: 401, message: 'Sign in with an authorized account to view collection evidence.' };
      }
      const pickup = await fetchFirestoreDocument(`pickupRequests/${parsed.entityId}`, callerToken);
      const urls = Array.isArray(pickup?.photoUrls) ? pickup.photoUrls : [];
      if (
        !pickup ||
        pickup.citizenUid !== parsed.ownerUid ||
        pickup.isDemoData !== false ||
        !urls.includes(parsed.fullPath)
      ) {
        return { status: 403, message: 'Access to private collection evidence is denied.' };
      }
      const [staffDoc, adminDoc] = await Promise.all([
        fetchFirestoreDocument(`staff/${callerUid}`, callerToken),
        fetchFirestoreDocument(`admins/${callerUid}`, callerToken),
      ]);
      const isCollector =
        staffDoc?.active === true &&
        staffDoc?.role === 'collector' &&
        pickup.collectorUid === callerUid;
      const isPartner =
        staffDoc?.active === true &&
        staffDoc?.role === 'partner' &&
        pickup.partnerId === staffDoc?.partnerId;
      if (pickup.citizenUid !== callerUid && !adminDoc && !isCollector && !isPartner) {
        return { status: 403, message: 'Only assigned participants may access collection photos.' };
      }
    }
  }

  const downloadUrl = `${supa.url}/storage/v1/object/${encodeURIComponent(supa.bucket)}/${parsed.fullPath}`;
  const res = await fetch(downloadUrl, {
    headers: {
      Authorization: `Bearer ${supa.key}`,
      apikey: supa.key,
    },
  });
  if (!res.ok) {
    return { status: res.status === 404 ? 404 : 502, message: 'Photo could not be retrieved.' };
  }
  const bytes = Buffer.from(await res.arrayBuffer());
  const contentType =
    res.headers.get('content-type') || (parsed.ext === 'jpg' ? 'image/jpeg' : 'image/webp');
  return { status: 200, bytes, contentType };
}

export async function handleStorageObjectDelete(params: {
  authorization: string | undefined;
  rawPath: string;
}) {
  const supa = getSupabaseEnv();
  if (!supa) {
    return {
      status: 503,
      body: { ok: false, requestId: createRequestId(), message: 'Object storage proxy is not configured.' },
    };
  }
  const verified = await verifyFirebaseBearerToken(params.authorization);
  if (!verified.ok) {
    return {
      status: verified.status,
      body: { ok: false, requestId: createRequestId(), message: verified.message },
    };
  }
  const parsed = parseStoragePath(params.rawPath.trim());
  if (!parsed || parsed.ownerUid !== verified.user.uid) {
    return {
      status: 403,
      body: { ok: false, requestId: createRequestId(), message: 'Only the photo owner can delete this file.' },
    };
  }
  const delUrl = `${supa.url}/storage/v1/object/${encodeURIComponent(supa.bucket)}/${parsed.fullPath}`;
  const res = await fetch(delUrl, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${supa.key}`,
      apikey: supa.key,
    },
  });
  if (!res.ok && res.status !== 404) {
    return {
      status: 502,
      body: { ok: false, requestId: createRequestId(), message: 'Failed to delete object from storage.' },
    };
  }
  return { status: 200, body: { ok: true, requestId: createRequestId() } };
}
