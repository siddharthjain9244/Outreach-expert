'use client';

import { motion } from 'framer-motion';
import { Mail, Edit2, Link as LinkIcon, CheckCircle2, Clock } from 'lucide-react';
import InitialsAvatar from './InitialsAvatar';

interface RecruiterCardProps {
  id: number;
  name: string;
  email?: string;
  title?: string;
  linkedin_url?: string;
  last_contacted?: string;
  onEdit: () => void;
}

export default function RecruiterCard({
  id,
  name,
  email,
  title,
  linkedin_url,
  last_contacted,
  onEdit
}: RecruiterCardProps) {
  const hasBeenContacted = !!last_contacted;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -2 }}
      className={`relative p-4 rounded-xl border transition-all duration-200 ${
        hasBeenContacted
          ? 'bg-white dark:bg-slate-800 border-emerald-200 dark:border-emerald-800 hover:border-emerald-300 dark:hover:border-emerald-700 shadow-sm hover:shadow-md'
          : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-600 shadow-sm hover:shadow-md'
      }`}
    >
      {/* Status Badge */}
      <div className="absolute top-3 right-3">
        {hasBeenContacted ? (
          <div className="flex items-center gap-1 px-2 py-1 bg-emerald-50 dark:bg-emerald-900/20 rounded-full border border-emerald-200 dark:border-emerald-800">
            <CheckCircle2 size={12} className="text-emerald-600 dark:text-emerald-400" />
            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">Contacted</span>
          </div>
        ) : (
          <div className="flex items-center gap-1 px-2 py-1 bg-slate-100 dark:bg-slate-700 rounded-full border border-slate-200 dark:border-slate-600">
            <Clock size={12} className="text-slate-500 dark:text-slate-400" />
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Pending</span>
          </div>
        )}
      </div>

      <div className="flex items-start gap-3">
        <InitialsAvatar name={name} size="md" />
        <div className="flex-1 min-w-0 pr-20">
          <h3 className="font-semibold text-slate-900 dark:text-white truncate text-sm">{name}</h3>
          {title && <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{title}</p>}

          <div className="flex flex-col gap-1.5 mt-2">
            {email && (
              <a
                href={`mailto:${email}`}
                className="inline-flex items-center gap-1.5 text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors"
                onClick={(e) => e.stopPropagation()}
              >
                <Mail size={13} />
                <span className="truncate">{email}</span>
              </a>
            )}
            {linkedin_url && (
              <a
                href={linkedin_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors"
                onClick={(e) => e.stopPropagation()}
              >
                <LinkIcon size={13} />
                <span>LinkedIn Profile</span>
              </a>
            )}
          </div>

          {last_contacted && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-3 pt-2 border-t border-slate-200 dark:border-slate-700">
              Last contacted: <span className="font-medium text-slate-700 dark:text-slate-300">{new Date(last_contacted).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
            </p>
          )}
        </div>
      </div>

      <div className="flex gap-2 mt-4 pt-3 border-t border-slate-200 dark:border-slate-700">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onEdit();
          }}
          className="flex-1 flex items-center justify-center gap-1.5 px-2 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded transition-colors"
        >
          <Edit2 size={13} />
          Edit
        </button>
      </div>
    </motion.div>
  );
}
