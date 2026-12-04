import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  RefreshCw,
  RotateCcw,
  Trash2,
  Upload,
  ArrowLeft,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import { MediaDialog } from '../../components/MediaDialog';
import { useReLoop } from '../../context/ReLoopContext';
import {
  deletePersistedImage,
  processAndStripImageExif,
  uploadPersistedImage,
  type UploadController,
} from '../../lib/storage';

export interface UploadedPhotoItem {
  id: string;
  previewUrl: string;
  storagePath?: string;
  downloadUrl: string;
  status: 'processing' | 'uploading' | 'uploaded' | 'demo_local' | 'failed';
  progress: number;
  error?: string;
  rawFile?: Blob;
}

interface CameraImageUploaderProps {
  scope: 'listings' | 'collections';
  entityId: string;
  photos: UploadedPhotoItem[];
  onChange: React.Dispatch<React.SetStateAction<UploadedPhotoItem[]>>;
  maxPhotos?: number;
}

function isTouchMobileDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /android|iphone|ipad|ipod/i.test(navigator.userAgent);
}

export const CameraImageUploader: React.FC<CameraImageUploaderProps> = ({
  scope,
  entityId,
  photos,
  onChange,
  maxPhotos = 5,
}) => {
  const { t, demoMode, firebaseUser } = useReLoop();
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [capturedPreviewUrl, setCapturedPreviewUrl] = useState<string | null>(null);
  const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [previewPhoto, setPreviewPhoto] = useState<string>();
  const [cameraReady, setCameraReady] = useState(false);
  const [photoError, setPhotoError] = useState<string>();
  const requestGeneration = useRef(0);
  const mounted = useRef(false);
  const photoCount = useRef(photos.length);
  photoCount.current = photos.length;
  const capturedUrlRef = useRef<string | undefined>(undefined);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const controllersRef = useRef(new Map<string, { cancel: () => void }>());
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement | null>(null);

  const stopAllTracks = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    const controllers = controllersRef.current;
    function stopWhenHidden() {
      if (!document.hidden) return;
      requestGeneration.current++;
      stopAllTracks();
      setCameraReady(false);
      setCameraOpen(false);
      setCapturedBlob(null);
      setCapturedPreviewUrl(null);
      if (capturedUrlRef.current) URL.revokeObjectURL(capturedUrlRef.current);
      capturedUrlRef.current = undefined;
    }
    document.addEventListener('visibilitychange', stopWhenHidden);
    return () => {
      mounted.current = false;
      requestGeneration.current++;
      stopAllTracks();
      if (capturedUrlRef.current) URL.revokeObjectURL(capturedUrlRef.current);
      document.removeEventListener('visibilitychange', stopWhenHidden);
      controllers.forEach((controller) => controller.cancel());
      controllers.clear();
    };
  }, [stopAllTracks]);

  const startCameraStream = useCallback(
    async (overrideDeviceId?: string, overrideFacing?: 'environment' | 'user') => {
      const generation = ++requestGeneration.current;
      setCameraReady(false);
      setCameraError(null);
      stopAllTracks();

      if (typeof window !== 'undefined' && !window.isSecureContext) {
        setCameraError('Live camera requires an HTTPS connection or localhost.');
        return;
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(t.camera.noCameraTitle);
        return;
      }

      const mobile = isTouchMobileDevice();
      const targetFacing = overrideFacing ?? facingMode;
      const constraints: MediaStreamConstraints = {
        audio: false,
        video: overrideDeviceId
          ? { deviceId: { exact: overrideDeviceId }, width: { ideal: 1280 }, height: { ideal: 720 } }
          : mobile
          ? { facingMode: { ideal: targetFacing }, width: { ideal: 1280 }, height: { ideal: 720 } }
          : { width: { ideal: 1280 }, height: { ideal: 720 } },
      };

      try {
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        if (generation !== requestGeneration.current) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
        const allDevices = await navigator.mediaDevices.enumerateDevices();
        if (generation !== requestGeneration.current) return;
        const videoInputs = allDevices.filter((d) => d.kind === 'videoinput');
        setDevices(videoInputs);
        const activeTrack = stream.getVideoTracks()[0];
        const activeSettings = activeTrack?.getSettings();
        if (activeSettings?.deviceId) {
          setSelectedDeviceId(activeSettings.deviceId);
        }
      } catch (err) {
        if (generation !== requestGeneration.current) return;
        stopAllTracks();
        const name =
          typeof err === 'object' && err !== null && 'name' in err
            ? String((err as { name: unknown }).name)
            : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setCameraError(
            `${t.camera.deniedTitle}. Enable camera access in browser settings or use Upload Files.`
          );
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          setCameraError(`${t.camera.noCameraTitle}. Use Upload Files to attach photos.`);
        } else if (name === 'NotReadableError') {
          setCameraError('Camera is currently in use by another application.');
        } else {
          setCameraError('Unable to access camera hardware. Use Upload Files as fallback.');
        }
      }
    },
    [facingMode, stopAllTracks, t.camera.deniedTitle, t.camera.noCameraTitle]
  );

  const openCamera = () => {
    setCapturedBlob(null);
    if (capturedPreviewUrl) {
      URL.revokeObjectURL(capturedPreviewUrl);
      setCapturedPreviewUrl(null);
    }
    setCameraOpen(true);
    void startCameraStream();
  };

  const closeCamera = useCallback(() => {
    requestGeneration.current++;
    setCameraReady(false);
    stopAllTracks();
    setCameraOpen(false);
    setCameraError(null);
    if (capturedPreviewUrl) {
      URL.revokeObjectURL(capturedPreviewUrl);
      setCapturedPreviewUrl(null);
    }
    capturedUrlRef.current = undefined;
    setCapturedBlob(null);
  }, [capturedPreviewUrl, stopAllTracks]);

  const handleCaptureFrame = async () => {
    const generation = requestGeneration.current;
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.9)
    );
    if (!blob || generation !== requestGeneration.current) return;
    requestGeneration.current++;

    stopAllTracks();
    const preview = URL.createObjectURL(blob);
    capturedUrlRef.current = preview;
    setCapturedBlob(blob);
    setCapturedPreviewUrl(preview);
  };

  const handleRetake = () => {
    if (capturedPreviewUrl) {
      URL.revokeObjectURL(capturedPreviewUrl);
      setCapturedPreviewUrl(null);
    }
    setCapturedBlob(null);
    void startCameraStream(selectedDeviceId || undefined, facingMode);
  };

  const processAndAddFile = useCallback(async (rawFile: Blob) => {
    if (!mounted.current || photoCount.current >= maxPhotos) return;
    const id = crypto.randomUUID();
    photoCount.current++;
    onChange((current) => [...current, {
      id, previewUrl: '', downloadUrl: '', status: 'processing', progress: 0, rawFile,
    }]);
    // The form owns the photo list across steps. A removed photo must not be resurrected.
    const update = (patch: Partial<UploadedPhotoItem>) =>
      onChange((current) => current.map((item) => item.id === id ? { ...item, ...patch } : item));
    let cancelled = false;
    let upload: UploadController | undefined;
    controllersRef.current.set(id, { cancel: () => { cancelled = true; upload?.cancel(); } });
    try {
      const sanitized = await processAndStripImageExif(rawFile);
      if (cancelled || !mounted.current) return;
      const localUrl = URL.createObjectURL(sanitized.blob);
      if (__RELOOP_FIXTURES__ && (demoMode || !firebaseUser)) {
        update({ previewUrl: localUrl, downloadUrl: localUrl, status: 'demo_local', progress: 100 });
        return;
      }
      update({ previewUrl: localUrl, status: 'uploading', rawFile: sanitized.blob });
      upload = uploadPersistedImage({
        processed: sanitized,
        scope,
        entityId,
        onProgress: (progress) => update({ progress }),
      });
      const result = await upload.promise;
      if (cancelled || !mounted.current) {
        await deletePersistedImage(result.storagePath);
        return;
      }
      update({ storagePath: result.storagePath, downloadUrl: result.downloadUrl, previewUrl: localUrl, status: 'uploaded', progress: 100 });
    } catch (error) {
      if (mounted.current && !cancelled) update({ status: 'failed', error: error instanceof Error ? error.message : 'Image processing failed.' });
    } finally {
      controllersRef.current.delete(id);
    }
  }, [demoMode, entityId, firebaseUser, maxPhotos, onChange, scope]);

  const confirmCapturedPhoto = async () => {
    if (!capturedBlob) return;
    const blob = capturedBlob;
    closeCamera();
    await processAndAddFile(blob);
  };

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList) return;
    const remaining = Math.max(0, maxPhotos - photos.length);
    const slice = Array.from(fileList).slice(0, remaining);
    for (const file of slice) {
      await processAndAddFile(file);
    }
  };

  const handleRemovePhoto = async (item: UploadedPhotoItem) => {
    setPhotoError(undefined);
    controllersRef.current.get(item.id)?.cancel();
    controllersRef.current.delete(item.id);
    if (item.storagePath) {
      try {
        await deletePersistedImage(item.storagePath);
      } catch {
        setPhotoError('The image could not be deleted from storage. Try again.');
        return;
      }
    }
    if (item.previewUrl.startsWith('blob:')) URL.revokeObjectURL(item.previewUrl);
    photoCount.current = Math.max(0, photoCount.current - 1);
    onChange((prev) => prev.filter((p) => p.id !== item.id));
  };

  const handleRetryPhoto = async (item: UploadedPhotoItem) => {
    if (!item.rawFile) return;
    const file = item.rawFile;
    await handleRemovePhoto(item);
    await processAndAddFile(file);
  };

  return (
    <div className="space-y-4">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          void handleFilesSelected(e.dataTransfer.files);
        }}
        className={`rounded-xl border border-dashed p-5 transition-colors ${
          dragOver
            ? 'border-[#287A50] bg-[#CDE89A]/20'
            : 'border-[#242D28]/25 bg-white'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-sm font-medium text-[#163D2B]">
              Photos ({photos.length}/{maxPhotos})
            </p>
            <p className="text-xs text-[#55615A]">{t.camera.exifNotice}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={openCamera}
              disabled={photos.length >= maxPhotos}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg bg-[#163D2B] text-[#F7F6EF] text-sm font-medium hover:bg-[#287A50] disabled:opacity-50 transition-colors"
            >
              <Camera className="w-4 h-4" aria-hidden="true" />
              <span>{t.camera.openCamera}</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={photos.length >= maxPhotos}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg border border-[#242D28]/20 bg-[#F7F6EF] text-[#163D2B] text-sm font-medium hover:bg-[#EFECE1] disabled:opacity-50 transition-colors"
            >
              <Upload className="w-4 h-4" aria-hidden="true" />
              <span>{t.camera.uploadFiles}</span>
            </button>
          </div>
        </div>

        <p className="mt-3 text-xs text-[#55615A]">{t.camera.dropHint}</p>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="hidden"
          onChange={(e) => {
            void handleFilesSelected(e.target.files);
            e.target.value = '';
          }}
        />
        <input
          ref={nativeCameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => {
            void handleFilesSelected(e.target.files);
            e.target.value = '';
          }}
        />
      </div>

      {/* Live Camera Modal */}
      {cameraOpen && (
        <MediaDialog title="Live camera capture" closeLabel={t.camera.closeCamera} onClose={closeCamera}>
            <div className="p-4 space-y-4">
              {cameraError ? (
                <div className="p-5 rounded-xl bg-white border border-[#242D28]/15 space-y-3">
                  <div className="flex items-start gap-2.5 text-[#163D2B]">
                    <AlertCircle className="w-5 h-5 shrink-0 text-[#92785C] mt-0.5" />
                    <p className="text-sm leading-relaxed">{cameraError}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        closeCamera();
                        fileInputRef.current?.click();
                      }}
                      className="px-4 py-2 rounded-lg bg-[#163D2B] text-white text-sm font-medium"
                    >
                      {t.camera.uploadFiles}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        closeCamera();
                        nativeCameraInputRef.current?.click();
                      }}
                      className="px-4 py-2 rounded-lg border border-[#242D28]/20 text-sm font-medium"
                    >
                      Device Camera Picker
                    </button>
                  </div>
                </div>
              ) : capturedPreviewUrl ? (
                <div className="space-y-4">
                  <div className="aspect-[4/3] w-full rounded-xl overflow-hidden bg-black">
                    <img
                      src={capturedPreviewUrl}
                      alt="Captured preview"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={handleRetake}
                      className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg border border-[#242D28]/20 text-sm font-medium text-[#242D28]"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>{t.camera.retake}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void confirmCapturedPhoto()}
                      className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-lg bg-[#287A50] text-white text-sm font-medium"
                    >
                      <Check className="w-4 h-4" />
                      <span>Use Photo</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="aspect-[4/3] w-full rounded-xl overflow-hidden bg-[#163D2B] relative">
                    <video
                      ref={videoRef}
                      onCanPlay={() => setCameraReady(true)}
                      playsInline
                      muted
                      autoPlay
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    {devices.length > 1 ? (
                      <div className="flex items-center gap-2">
                        <label htmlFor="camera-device-select" className="sr-only">
                          Select Camera
                        </label>
                        <select
                          id="camera-device-select"
                          value={selectedDeviceId}
                          onChange={(e) => {
                            setSelectedDeviceId(e.target.value);
                            void startCameraStream(e.target.value);
                          }}
                          className="bg-white border border-[#242D28]/20 rounded-lg px-2.5 py-2 text-xs text-[#242D28] max-w-[200px]"
                        >
                          {devices.map((d, idx) => (
                            <option key={d.deviceId || idx} value={d.deviceId}>
                              {d.label || `Camera ${idx + 1}`}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => {
                            const nextFacing = facingMode === 'environment' ? 'user' : 'environment';
                            setFacingMode(nextFacing);
                            void startCameraStream(undefined, nextFacing);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#242D28]/20 text-xs font-medium bg-white"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>{t.camera.switchCamera}</span>
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-[#55615A]">
                        {cameraReady ? 'Live preview' : 'Waiting for camera…'}
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => void handleCaptureFrame()}
                      disabled={!cameraReady}
                      className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-lg bg-[#163D2B] text-[#F7F6EF] text-sm font-medium hover:bg-[#287A50]"
                    >
                      <Camera className="w-4 h-4" />
                      <span>{t.camera.capture}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
        </MediaDialog>
      )}
      {previewPhoto && (
        <MediaDialog title="Photo preview" closeLabel="Close preview" onClose={() => setPreviewPhoto(undefined)}>
          <img src={previewPhoto} alt="Selected photo" className="w-full max-h-[72vh] object-contain bg-forest-deep" />
        </MediaDialog>
      )}
      {photoError && <p role="alert" className="text-sm text-red-800">{photoError}</p>}

      {/* Uploaded / Preview Grid */}
      {photos.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {photos.map((item, index) => (
            <div
              key={item.id}
              className="rounded-xl border border-[#242D28]/15 bg-white overflow-hidden flex flex-col"
            >
              <div className="aspect-[4/3] bg-[#EFECE1] relative">
                {item.previewUrl ? (
                  <button type="button" className="w-full h-full" aria-label={`Preview photo ${index + 1}`} onClick={() => setPreviewPhoto(item.previewUrl)}>
                    <img src={item.previewUrl} alt="" className="w-full h-full object-cover" />
                  </button>
                ) : (
                  <div className="w-full h-full flex items-center justify-center p-3 text-center text-xs text-[#55615A]">
                    Preview unavailable
                  </div>
                )}
              </div>

              <div className="p-2.5 space-y-1.5 text-xs">
                {item.status === 'processing' && <p role="status">Preparing photo…</p>}
                {item.status === 'uploading' && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-[#55615A] tabular-nums">
                      <span>Uploading...</span>
                      <span>{item.progress}%</span>
                    </div>
                    <progress value={item.progress} max={100} aria-label={`Photo ${index + 1} upload`} className="w-full accent-emerald" />
                  </div>
                )}

                {item.status === 'uploaded' && (
                  <p className="text-[#287A50] font-medium">Persisted to cloud storage</p>
                )}

                {__RELOOP_FIXTURES__ && item.status === 'demo_local' && (
                  <p className="text-[#92785C] font-medium">
                    Demo preview only (sign in for cloud upload)
                  </p>
                )}

                {item.status === 'failed' && (
                  <div className="space-y-1">
                    <p className="text-red-700 leading-snug">{item.error || 'Upload failed'}</p>
                    {item.rawFile && (
                      <button
                        type="button"
                        onClick={() => void handleRetryPhoto(item)}
                        className="text-[#163D2B] underline font-medium"
                      >
                        Retry Upload
                      </button>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-1">
                  {[-1, 1].map((offset) => (
                    <button key={offset} type="button" className="market-icon" disabled={!photos[index + offset]} aria-label={`Move photo ${index + 1} ${offset < 0 ? 'earlier' : 'later'}`} onClick={() => onChange((current) => {
                      const next = [...current];
                      const from = next.findIndex((photo) => photo.id === item.id);
                      const to = from + offset;
                      if (from < 0 || !next[to]) return current;
                      [next[from], next[to]] = [next[to], next[from]];
                      return next;
                    })}>{offset < 0 ? <ArrowLeft size={15} /> : <ArrowRight size={15} />}</button>
                  ))}
                <button
                  type="button"
                  onClick={() => void handleRemovePhoto(item)}
                  aria-label="Remove photo"
                  className="inline-flex items-center gap-1 text-[#55615A] hover:text-red-700 pt-1"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{item.status === 'uploading' ? 'Cancel upload' : 'Remove'}</span>
                </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
