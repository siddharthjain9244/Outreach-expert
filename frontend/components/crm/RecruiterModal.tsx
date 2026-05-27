'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, User, Mail, Briefcase, Link2, FileText } from 'lucide-react';

interface RecruiterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: any) => Promise<void>;
  initialData?: any;
  isLoading?: boolean;
}

export default function RecruiterModal({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  isLoading
}: RecruiterModalProps) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    title: '',
    linkedin_url: '',
    notes: ''
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (initialData) {
      setFormData({
        name: initialData.name || '',
        email: initialData.email || '',
        title: initialData.title || '',
        linkedin_url: initialData.linkedin_url || '',
        notes: initialData.notes || ''
      });
    } else {
      setFormData({
        name: '',
        email: '',
        title: '',
        linkedin_url: '',
        notes: ''
      });
    }
  }, [initialData, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit(formData);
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
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-slate-800 rounded-xl shadow-2xl w-full max-w-md max-h-[85vh] overflow-hidden pointer-events-auto flex flex-col"
            >
            <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-4 flex items-center justify-between flex-shrink-0">
              <h2 className="text-xl font-bold text-white">
                {initialData ? '✏️ Edit Recruiter' : '➕ Add New Recruiter'}
              </h2>
              <button
                onClick={onClose}
                className="p-1 hover:bg-blue-500 rounded-lg transition-colors text-white"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto flex-1">
                {/* Name Field */}
                <div>
                  <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2 flex items-center gap-2">
                    <User size={16} className="text-blue-600" />
                    Full Name *
                  </label>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                    The recruiter's full name
                  </p>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Sarah Johnson"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  />
                </div>

                {/* Email Field */}
                <div>
                  <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2 flex items-center gap-2">
                    <Mail size={16} className="text-blue-600" />
                    Email Address
                  </label>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                    Contact email for outreach
                  </p>
                  <input
                    type="email"
                    placeholder="e.g., sarah@company.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  />
                </div>

                {/* Title Field */}
                <div>
                  <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2 flex items-center gap-2">
                    <Briefcase size={16} className="text-blue-600" />
                    Job Title
                  </label>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                    Their role or position
                  </p>
                  <input
                    type="text"
                    placeholder="e.g., Technical Recruiter"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  />
                </div>

                {/* LinkedIn Field */}
                <div>
                  <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2 flex items-center gap-2">
                    <Link2 size={16} className="text-blue-600" />
                    LinkedIn Profile
                  </label>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                    Link to their LinkedIn profile
                  </p>
                  <input
                    type="url"
                    placeholder="e.g., https://linkedin.com/in/sarah-johnson"
                    value={formData.linkedin_url}
                    onChange={(e) => setFormData({ ...formData, linkedin_url: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  />
                </div>

                {/* Notes Field */}
                <div>
                  <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2 flex items-center gap-2">
                    <FileText size={16} className="text-blue-600" />
                    Notes
                  </label>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                    Any additional information or reminders
                  </p>
                  <textarea
                    placeholder="e.g., Specializes in software engineering roles, prefer email contact"
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    rows={2}
                    className="w-full px-4 py-3 border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none text-sm"
                  />
                </div>

            {/* Buttons */}
            <div className="flex gap-3 p-5 border-t border-slate-200 dark:border-slate-700 flex-shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-3 border border-slate-300 dark:border-slate-600 rounded-lg text-slate-700 dark:text-slate-300 font-medium hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || isLoading}
                className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 disabled:from-blue-400 disabled:to-blue-500 text-white font-semibold rounded-lg transition-all shadow-lg hover:shadow-xl disabled:shadow-none"
              >
                {submitting || isLoading ? (
                  <span className="flex items-center justify-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Saving...
                  </span>
                ) : (
                  initialData ? 'Update Recruiter' : 'Add Recruiter'
                )}
              </button>
            </div>
            </form>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}
