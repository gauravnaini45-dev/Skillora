import { useState } from 'react';
import { Member } from '../../types/skillswap';

interface MemberAvatarProps {
  member: Pick<Member, 'name' | 'avatarUrl' | 'initials' | 'accentColor'>;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

const SIZE_MAP: Record<
  NonNullable<MemberAvatarProps['size']>,
  { cls: string; px: number }
> = {
  xs: { cls: 'h-6 w-6 text-[11px]', px: 24 },
  sm: { cls: 'h-8 w-8 text-xs', px: 32 },
  md: { cls: 'h-10 w-10 text-sm', px: 40 },
  lg: { cls: 'h-12 w-12 text-base', px: 48 },
};

export function MemberAvatar({ member, size = 'md' }: MemberAvatarProps) {
  const [failed, setFailed] = useState(false);
  const spec = SIZE_MAP[size];

  if (member.avatarUrl && !failed) {
    const webpUrl = member.avatarUrl.endsWith('.jpg')
      ? member.avatarUrl.replace(/\.jpg$/, '.webp')
      : null;

    return (
      <picture className="shrink-0">
        {webpUrl && <source type="image/webp" srcSet={webpUrl} />}
        <img
          src={member.avatarUrl}
          alt={`Portrait of ${member.name}`}
          width={spec.px}
          height={spec.px}
          referrerPolicy="no-referrer"
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className={`${spec.cls} shrink-0 rounded-full object-cover ring-1 ring-slate-200 dark:ring-slate-700`}
        />
      </picture>
    );
  }

  return (
    <span
      aria-label={member.name}
      style={{ backgroundColor: member.accentColor }}
      className={`${spec.cls} inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ring-1 ring-black/5`}
    >
      {member.initials}
    </span>
  );
}
