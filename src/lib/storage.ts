import {
  deleteObject,
  getBlob,
  ref,
  uploadBytesResumable,
  type UploadTask,
} from 'firebase/storage';
import { auth, firestoreDatabaseId, storage } from './firebase';

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export const MAX_RAW_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB raw limit
export const MAX_UPLOADED_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB compressed limit

let activeProvider: 'firebase' | 'supabase' | 'disabled' =
  firestoreDatabaseId === '(default)' && storage ? 'firebase' : 'disabled';

export function setActiveStorageProvider(provider: 'firebase' | 'supabase' | 'disabled') {
  activeProvider = provider;
}

export function getActiveStorageProvider(): 'firebase' | 'supabase' | 'disabled' {
  return activeProvider;
}

export interface ProcessedImageResult {
  blob: Blob;
  mimeType: 'image/webp' | 'image/jpeg';
  width: number;
  height: number;
  bytes: number;
  exifStripped: true;
}

/**
 * Re-encodes image onto an HTML5 Canvas to strip EXIF & embedded GPS metadata
 * and compress to <= 1600px max edge without blocking UI interaction.
 */
export async function processAndStripImageExif(file: Blob): Promise<ProcessedImageResult> {
  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
    throw new Error(
      `Unsupported image type "${file.type || 'unknown'}". Please upload JPEG, PNG, or WebP.`
    );
  }
  if (file.size > MAX_RAW_IMAGE_BYTES) {
    throw new Error('Image exceeds the 10 MB maximum file size.');
  }

  const bitmap = await createImageBitmap(file);
  try {
    if (bitmap.width * bitmap.height > 48_000_000) {
      throw new Error('Image resolution exceeds 48 megapixels. Choose a smaller photo.');
    }
    const maxEdge = 1600;
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
    const targetW = Math.max(1, Math.round(bitmap.width * scale));
    const targetH = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context unavailable for image sanitization.');
    }
    ctx.drawImage(bitmap, 0, 0, targetW, targetH);

    const outputMime: 'image/webp' | 'image/jpeg' = 'image/webp';
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => {
          if (result && result.size > 0) {
            resolve(result);
          } else {
            canvas.toBlob(
              (jpegFallback) => {
                if (jpegFallback) resolve(jpegFallback);
                else reject(new Error('Failed to encode sanitized image.'));
              },
              'image/jpeg',
              0.84
            );
          }
        },
        outputMime,
        0.84
      );
    });

    if (blob.size > MAX_UPLOADED_IMAGE_BYTES) {
      throw new Error('Compressed image still exceeds 5 MB upload ceiling.');
    }

    return {
      blob,
      mimeType: blob.type === 'image/jpeg' ? 'image/jpeg' : 'image/webp',
      width: targetW,
      height: targetH,
      bytes: blob.size,
      exifStripped: true,
    };
  } finally {
    bitmap.close();
  }
}

export interface UploadedImageHandle {
  id: string;
  storagePath: string;
  downloadUrl: string;
  mimeType: string;
  bytes: number;
  persistedInCloud: boolean;
}

export interface UploadController {
  cancel: () => void;
  promise: Promise<UploadedImageHandle>;
}

async function blobToBase64(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export function uploadPersistedImage(params: {
  processed: ProcessedImageResult;
  scope: 'listings' | 'collections';
  entityId: string;
  onProgress?: (percent: number) => void;
}): UploadController {
  let activeTask: UploadTask | null = null;
  let abortController: AbortController | null = null;
  let cancelled = false;

  const promise = (async () => {
    const currentUser = auth?.currentUser;
    if (!currentUser) {
      throw new Error(
        'Sign in with Google before uploading to persistent cloud object storage.'
      );
    }

    const { processed } = params;
    if (cancelled) {
      throw new Error('Upload cancelled by user.');
    }

    const objectId =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const ext = processed.mimeType === 'image/jpeg' ? 'jpg' : 'webp';
    const storagePath = `${params.scope}/${currentUser.uid}/${params.entityId}/${objectId}.${ext}`;

    if (activeProvider === 'supabase') {
      abortController = new AbortController();
      params.onProgress?.(20);
      const idToken = await currentUser.getIdToken();
      const dataBase64 = await blobToBase64(processed.blob);
      if (cancelled) throw new Error('Upload cancelled.');
      params.onProgress?.(65);
      const response = await fetch('/api/storage/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          path: storagePath,
          mimeType: processed.mimeType,
          dataBase64,
        }),
        signal: abortController.signal,
      });
      if (!response.ok) {
        const errBody = (await response.json().catch(() => null)) as { message?: string } | null;
        throw new Error(errBody?.message || 'Compatible object storage upload failed.');
      }
      params.onProgress?.(100);
      return {
        id: objectId,
        storagePath,
        downloadUrl: storagePath,
        mimeType: processed.mimeType,
        bytes: processed.bytes,
        persistedInCloud: true,
      };
    }

    if (!storage) {
      throw new Error(
        'Persistent object storage is currently unconfigured. Enable Firebase Storage or configure compatible Supabase proxy storage.'
      );
    }

    if (firestoreDatabaseId !== '(default)' && activeProvider === 'disabled') {
      throw new Error(
        `Firebase Storage cross-service Firestore checks require the (default) database or compatible proxy storage (current database: ${firestoreDatabaseId}).`
      );
    }

    const storageRef = ref(storage, storagePath);

    activeTask = uploadBytesResumable(storageRef, processed.blob, {
      contentType: processed.mimeType,
      customMetadata: {
        ownerUid: currentUser.uid,
        exifStripped: 'true',
      },
    });

    await new Promise<void>((resolve, reject) => {
      activeTask!.on(
        'state_changed',
        (snapshot) => {
          if (snapshot.totalBytes > 0 && params.onProgress) {
            params.onProgress(
              Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100)
            );
          }
        },
        (error) => {
          const code =
            typeof error === 'object' && error !== null && 'code' in error
              ? String((error as { code: unknown }).code)
              : '';
          if (code === 'storage/canceled') {
            reject(new Error('Upload cancelled.'));
          } else if (
            code === 'storage/unauthorized' ||
            code === 'storage/bucket-not-found' ||
            code === 'storage/unknown'
          ) {
            reject(
              new Error(
                'Persistent object storage upload was blocked. Ensure Firebase Storage bucket & rules are active in Firebase Console (or configure Supabase proxy storage).'
              )
            );
          } else {
            reject(new Error(error.message || 'Cloud storage upload failed.'));
          }
        },
        () => resolve()
      );
    });

    return {
      id: objectId,
      storagePath,
      downloadUrl: storagePath,
      mimeType: processed.mimeType,
      bytes: processed.bytes,
      persistedInCloud: true,
    };
  })();

  return {
    cancel: () => {
      cancelled = true;
      activeTask?.cancel();
      abortController?.abort();
    },
    promise,
  };
}

export async function deletePersistedImage(storagePath: string): Promise<void> {
  if (!storagePath) return;
  if (activeProvider === 'supabase') {
    const token = await auth?.currentUser?.getIdToken().catch(() => null);
    if (!token) return;
    await fetch(`/api/storage/object?path=${encodeURIComponent(storagePath)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    return;
  }
  if (!storage) return;
  const storageRef = ref(storage, storagePath);
  await deleteObject(storageRef);
}

export async function readStoragePhoto(storagePath: string): Promise<Blob> {
  if (
    !/^(listings|collections)\/[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+\.(jpg|webp)$/.test(
      storagePath
    )
  ) {
    throw new Error('This photo is unavailable.');
  }
  if (activeProvider === 'supabase') {
    const token = await auth?.currentUser?.getIdToken().catch(() => null);
    const res = await fetch(`/api/storage/object?path=${encodeURIComponent(storagePath)}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    if (!res.ok) {
      throw new Error('This photo is unavailable.');
    }
    return res.blob();
  }
  if (!storage) {
    throw new Error('This photo is unavailable.');
  }
  return getBlob(ref(storage, storagePath), MAX_UPLOADED_IMAGE_BYTES);
}
