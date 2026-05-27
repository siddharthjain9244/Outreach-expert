'use client';

import { motion } from 'framer-motion';
import { Sparkles, Edit3, Wand2, Save, RotateCcw, Send, UserCheck, Trash2 } from 'lucide-react';

interface TimelineEventProps {
  event_type: string;
  created_at: string;
  metadata?: any;
  index: number;
}

const EVENT_CONFIG: Record<string, { icon: any; label: string; bgColor: string; iconColor: string; description: (meta: any) => string }> = {
  generated: {
    icon: Sparkles,
    label: 'Generated',
    bgColor: 'bg-emerald-50 dark:bg-emerald-950/30',
    iconColor: 'text-emerald-600 dark:text-emerald-400',
    description: () => 'Outreach template generated'
  },
  edited: {
    icon: Edit3,
    label: 'Edited',
    bgColor: 'bg-blue-50 dark:bg-blue-950/30',
    iconColor: 'text-blue-600 dark:text-blue-400',
    description: () => 'Template edited and saved'
  },
  regenerated: {
    icon: Wand2,
    label: 'Regenerated',
    bgColor: 'bg-purple-50 dark:bg-purple-950/30',
    iconColor: 'text-purple-600 dark:text-purple-400',
    description: () => 'Template regenerated with AI'
  },
  version_saved: {
    icon: Save,
    label: 'Version Saved',
    bgColor: 'bg-cyan-50 dark:bg-cyan-950/30',
    iconColor: 'text-cyan-600 dark:text-cyan-400',
    description: (meta) => `Version ${meta?.version_number || '—'} saved`
  },
  version_restored: {
    icon: RotateCcw,
    label: 'Version Restored',
    bgColor: 'bg-orange-50 dark:bg-orange-950/30',
    iconColor: 'text-orange-600 dark:text-orange-400',
    description: () => 'Previous version restored'
  },
  sent: {
    icon: Send,
    label: 'Sent',
    bgColor: 'bg-indigo-50 dark:bg-indigo-950/30',
    iconColor: 'text-indigo-600 dark:text-indigo-400',
    description: (meta) => `Sent to ${meta?.recipient_email || 'recruiter'}`
  },
  recruiter_linked: {
    icon: UserCheck,
    label: 'Recruiter Linked',
    bgColor: 'bg-green-50 dark:bg-green-950/30',
    iconColor: 'text-green-600 dark:text-green-400',
    description: () => 'Recruiter contact linked'
  },
  recruiter_unlinked: {
    icon: Trash2,
    label: 'Recruiter Unlinked',
    bgColor: 'bg-rose-50 dark:bg-rose-950/30',
    iconColor: 'text-rose-600 dark:text-rose-400',
    description: () => 'Recruiter contact removed'
  }
};

function formatTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export default function TimelineEvent({ event_type, created_at, metadata, index }: TimelineEventProps) {
  const config = EVENT_CONFIG[event_type] || {
    icon: Sparkles,
    label: event_type,
    bgColor: 'bg-slate-50 dark:bg-slate-950/30',
    iconColor: 'text-slate-600 dark:text-slate-400',
    description: () => event_type
  };
  const Icon = config.icon;
  const timeStr = formatTime(created_at);
  const description = config.description(metadata);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.3 }}
      className="flex gap-4"
    >
      <div className="flex flex-col items-center pt-1">
        <div className={`p-2 rounded-full ${config.bgColor} border border-slate-200 dark:border-slate-700`}>
          <Icon size={18} className={config.iconColor} strokeWidth={2.5} />
        </div>
        {index < 999 && <div className="w-0.5 h-12 bg-gradient-to-b from-slate-200 to-slate-100 dark:from-slate-700 dark:to-slate-800 mt-2" />}
      </div>

      <div className="pb-6 pt-0.5 flex-1 min-w-0">
        <div className={`p-4 rounded-lg border border-slate-200 dark:border-slate-700 ${config.bgColor} hover:border-slate-300 dark:hover:border-slate-600 transition-colors`}>
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1">
              <p className="font-semibold text-slate-900 dark:text-white text-sm">
                {config.label}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                {description}
              </p>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-500 whitespace-nowrap font-medium">
              {timeStr}
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
