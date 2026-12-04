export function BrandMark({ variant = 'dark', className = 'size-7' }: {
  variant?: 'light' | 'dark' | 'mono';
  className?: string;
}) {
  const primary = variant === 'mono' ? 'currentColor' : variant === 'light' ? '#F7F6EF' : '#163D2B';
  const accent = variant === 'mono' ? 'currentColor' : variant === 'light' ? '#CDE89A' : '#287A50';

  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
      <path d="M31 38C19 44 8 38 8 28c0-8 6-14 14-14 8 0 12 5 16 11l7 10" stroke={primary} strokeWidth="6" strokeLinecap="round" />
      <path d="M33 26c12-6 23 0 23 10 0 8-6 14-14 14-8 0-12-5-16-11l-7-10" stroke={accent} strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}
