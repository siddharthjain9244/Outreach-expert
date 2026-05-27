'use client';

import { LucideIcon } from 'lucide-react';

type IconType = LucideIcon | (() => React.ReactNode);

interface StatBadgeProps {
  icon: IconType;
  label: string;
  count: number;
  className?: string;
}

export default function StatBadge({
  icon,
  label,
  count,
  className = ''
}: StatBadgeProps) {
  const renderIcon = () => {
    if (typeof icon === 'function' && 'displayName' in icon) {
      const Icon = icon as LucideIcon;
      return <Icon size={14} className="flex-shrink-0" />;
    }
    return <div className="flex-shrink-0 w-3.5 h-3.5">{(icon as () => React.ReactNode)()}</div>;
  };

  return (
    <div
      className={`
        ${className}
        inline-flex items-center gap-1.5
        px-2.5 py-1
        bg-slate-100 dark:bg-slate-800
        text-slate-700 dark:text-slate-300
        rounded-full
        text-xs font-medium
      `}
    >
      {renderIcon()}
      <span>{count} {label}</span>
    </div>
  );
}
