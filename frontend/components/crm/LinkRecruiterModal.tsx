'use client';

import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Search } from 'lucide-react';
import InitialsAvatar from './InitialsAvatar';

interface Recruiter {
  id: number;
  name: string;
  email?: string;
  title?: string;
}

interface LinkRecruiterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLink: (recruiterId: number) => Promise<void>;
  recruiters: Recruiter[];
  isLoading?: boolean;
  versionNumber?: number;
  emailSubject?: string;
  emailBody?: string;
}

export default function LinkRecruiterModal({
  isOpen,
  onClose,
  onLink,
  recruiters,
  isLoading,
  versionNumber = 1,
  emailSubject,
  emailBody
}: LinkRecruiterModalProps) {
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [expandedBodyPreview, setExpandedBodyPreview] = useState(false);

  const filtered = useMemo(
    () =>
      recruiters.filter(
        (r) =>
          r.name.toLowerCase().includes(search.toLowerCase()) ||
          r.email?.toLowerCase().includes(search.toLowerCase())
      ),
    [search, recruiters]
  );

  const handleLink = async () => {
    if (!selectedId) return;
    setSubmitting(true);
    try {
      await onLink(selectedId);
      setSearch('');
      setSelectedId(null);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 z-40"
          />
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md z-50 max-h-96 overflow-y-auto"
          >
            <div className="bg-white dark:bg-slate-800 rounded-lg shadow-xl p-6 max-h-[85vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Send to Existing Recruiter</h2>
                <button
                  onClick={onClose}
                  className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded"
                >
                  <X size={18} />
                </button>
              </div>

              {emailSubject && emailBody && (
                <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded p-4 space-y-3 mb-4">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold px-2 py-1 bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 rounded">
                      Version {versionNumber}
                    </span>
                    <span className="text-xs text-slate-600 dark:text-slate-400">
                      Version to be sent
                    </span>
                  </div>

                  <div>
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-white mb-1">
                      Subject
                    </h4>
                    <p className="text-sm text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-700 p-2 rounded">
                      {emailSubject}
                    </p>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                        Body {!expandedBodyPreview ? '(Preview)' : ''}
                      </h4>
                      <button
                        onClick={() => setExpandedBodyPreview(!expandedBodyPreview)}
                        className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium"
                      >
                        {expandedBodyPreview ? 'Show less' : 'Show more'}
                      </button>
                    </div>
                    <p className={`text-sm text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-700 p-2 rounded whitespace-pre-wrap ${!expandedBodyPreview ? 'line-clamp-3' : 'max-h-96 overflow-y-auto'}`}>
                      {emailBody}
                    </p>
                  </div>
                </div>
              )}

              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
                Select a recruiter to send this to:
              </p>

              <div className="mb-4 relative">
                <Search size={16} className="absolute left-3 top-3 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search recruiters..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-10 pr-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div className="space-y-2 mb-4 max-h-48 overflow-y-auto">
                {filtered.map((recruiter) => (
                  <button
                    key={recruiter.id}
                    onClick={() => setSelectedId(recruiter.id)}
                    className={`w-full p-3 rounded-lg text-left transition-colors flex items-center gap-3 ${
                      selectedId === recruiter.id
                        ? 'bg-blue-50 dark:bg-blue-900 border border-blue-300'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-700'
                    }`}
                  >
                    <InitialsAvatar name={recruiter.name} size="sm" />
                    <div className="flex-1">
                      <div className="font-medium text-slate-900 dark:text-white">{recruiter.name}</div>
                      {recruiter.title && (
                        <div className="text-xs text-slate-600 dark:text-slate-400">{recruiter.title}</div>
                      )}
                      {recruiter.email && (
                        <div className="text-xs text-slate-500 dark:text-slate-400">{recruiter.email}</div>
                      )}
                    </div>
                  </button>
                ))}
              </div>

              <div className="flex gap-3 pt-4 border-t border-slate-200 dark:border-slate-700">
                <button
                  onClick={onClose}
                  className="flex-1 px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleLink}
                  disabled={!selectedId || submitting || isLoading}
                  className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white rounded-lg transition-colors font-medium"
                >
                  {submitting || isLoading ? 'Sending...' : 'Send Email'}
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
