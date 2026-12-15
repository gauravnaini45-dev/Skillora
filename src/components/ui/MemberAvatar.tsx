import { useState } from 'react';
import { Member } from '../../types/skillswap';

interface MemberAvatarProps {
  member: Pick<Member, 'name' | 'avatarUrl' | 'initials' | 'accentColor'>;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES: Record<NonNullable<MemberAvatarProps['size']>, string> = {
  xs: 'h-6 w-6 text-[11px]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-12 w-12 text-base',
};

export function MemberAvatar({ member, size = 'md' }: MemberAvatarProps) {
  const [failed, setFailed] = useState(false);

  if (member.avatarUrl && !failed) {
    return (
      <img
        src={member.avatarUrl}
        alt={`Portrait of ${member.name}`}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className={`${SIZE_CLASSES[size]} shrink-0 rounded-full object-cover ring-1 ring-slate-200 dark:ring-slate-700`}
      />
    );
  }

  return (
    <span
      aria-label={member.name}
      style={{ backgroundColor: member.accentColor }}
      className={`${SIZE_CLASSES[size]} inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ring-1 ring-black/5`}
    >
      {member.initials}
    </span>
  );
}
