import Image from 'next/image';
import { cn, initials } from '@/lib/utils';

const sizes = {
  xs: { px: 24, className: 'h-6 w-6 text-[9px]' },
  sm: { px: 32, className: 'h-8 w-8 text-[11px]' },
  md: { px: 40, className: 'h-10 w-10 text-xs' },
  lg: { px: 56, className: 'h-14 w-14 text-sm' },
  xl: { px: 96, className: 'h-24 w-24 text-xl' },
} as const;

export type AvatarSize = keyof typeof sizes;

export function Avatar({
  src,
  name,
  size = 'md',
  className,
}: {
  src?: string | null;
  name: string;
  size?: AvatarSize;
  className?: string;
}) {
  const conf = sizes[size];
  return (
    <span
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-gradient-to-br from-brand-500/70 via-indigo-500/60 to-cyan-500/60 font-semibold text-white',
        conf.className,
        className,
      )}
    >
      {src ? (
        <Image
          src={src}
          alt={`${name}'s avatar`}
          width={conf.px * 2}
          height={conf.px * 2}
          unoptimized
          className="h-full w-full object-cover"
        />
      ) : (
        <span aria-hidden>{initials(name)}</span>
      )}
    </span>
  );
}
