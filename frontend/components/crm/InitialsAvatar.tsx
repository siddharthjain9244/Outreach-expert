'use client';

interface InitialsAvatarProps {
  name: string;
  size?: 'sm' | 'md' | 'lg';
}

const COLORS = [
  'bg-blue-500',
  'bg-violet-500',
  'bg-emerald-500',
  'bg-amber-500',
  'bg-rose-500',
  'bg-cyan-500',
  'bg-indigo-500',
  'bg-orange-500'
];

export default function InitialsAvatar({ name, size = 'md' }: InitialsAvatarProps) {
  const initials = name
    .split(' ')
    .map((word) => word[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const colorIndex = [...name].reduce((acc, char) => acc + char.charCodeAt(0), 0) % COLORS.length;
  const color = COLORS[colorIndex];

  const sizeClass = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-12 h-12 text-lg'
  }[size];

  return (
    <div
      className={`${sizeClass} ${color} rounded-full flex items-center justify-center text-white font-semibold`}
    >
      {initials}
    </div>
  );
}
