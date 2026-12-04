import React, { useEffect, useState } from 'react';
import { Leaf } from 'lucide-react';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  aspectClassName?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = '',
  aspectClassName = 'aspect-[4/3]',
}) => {
  const [failedSource, setFailedSource] = useState<string>();

  const [resolved, setResolved] = useState<{ path: string; url: string }>();
  const objectPath =
    src && (src.startsWith('listings/') || src.startsWith('collections/')) ? src : undefined;
  useEffect(() => {
    if (!objectPath) return;
    let active = true;
    let objectUrl: string | undefined;
    void import('../lib/storage').then(({ readStoragePhoto }) => readStoragePhoto(objectPath))
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setResolved({ path: objectPath, url: objectUrl });
      }).catch(() => {
        if (active) setFailedSource(objectPath);
      });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [objectPath]);
  const imageSource = objectPath
    ? (resolved?.path === objectPath ? resolved.url : undefined)
    : src;

  if (!imageSource || src === failedSource) {
    return (
      <div
        className={`${aspectClassName} w-full bg-[#EFECE1] border border-[#242D28]/10 flex flex-col items-center justify-center p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Leaf className="w-6 h-6 text-[#287A50]/70 mb-2" aria-hidden="true" />
        <span className="text-xs text-[#55615A] line-clamp-2 max-w-[18ch]">{alt}</span>
      </div>
    );
  }

  return (
    <div className={`${aspectClassName} w-full overflow-hidden bg-[#EFECE1] ${className}`}>
      <img
        src={imageSource}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailedSource(src)}
        decoding="async"
        className="w-full h-full object-cover transition-transform duration-300 ease-out"
      />
    </div>
  );
};
