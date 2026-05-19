'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Zap, Loader } from 'lucide-react';
import { outreachApi } from '@/lib/api';

interface GenerateFormProps {
  onSuccess: (data: { emailSubject: string; emailBody: string; id: number; companyName?: string; jobUrl?: string; jobDescription?: string; targetRole?: string }) => void;
  onProcessing?: (step: string) => void;
}

export default function GenerateForm({ onSuccess, onProcessing }: GenerateFormProps) {
  const [jobUrl, setJobUrl] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'url' | 'manual'>('url');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (!targetRole) {
        setError('Target role is required');
        setLoading(false);
        return;
      }

      if (tab === 'url' && !jobUrl) {
        setError('Job URL is required');
        setLoading(false);
        return;
      }

      if (tab === 'manual' && !jobDescription) {
        setError('Job description is required');
        setLoading(false);
        return;
      }

      const payload = {
        jobUrl: tab === 'url' ? jobUrl : undefined,
        jobDescription: tab === 'manual' ? jobDescription : undefined,
        targetRole
      };

      const response = await outreachApi.generate(payload);
      onSuccess({
        ...response.data,
        companyName: response.data.companyName,
        jobUrl: response.data.jobUrl,
        jobDescription: response.data.jobDescription,
        targetRole
      });

      setJobUrl('');
      setJobDescription('');
      setTargetRole('');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to generate email. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.form
      onSubmit={handleSubmit}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-lg overflow-hidden"
    >
      {/* Header */}
      <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-700 bg-gradient-to-r from-blue-50 to-slate-50 dark:from-blue-950/20 dark:to-slate-900/20">
        <div className="flex items-center gap-3">
          <Zap className="w-5 h-5 text-blue-600" />
          <h2 className="font-bold text-slate-900 dark:text-white">Job Details</h2>
        </div>
      </div>

      {/* Content */}
      <div className="p-6 space-y-5">
        {error && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="p-4 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 rounded-lg text-red-800 dark:text-red-300 text-sm">
            {error}
          </motion.div>
        )}

        {/* Target Role */}
        <div>
          <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">Target Job Role *</label>
          <input
            type="text"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            placeholder="e.g., Senior Product Manager"
            className="w-full px-4 py-2.5 border border-slate-300 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 transition-all text-sm"
            required
          />
        </div>

        {/* Tabs */}
        <div className="flex gap-2 bg-slate-100 dark:bg-slate-700/50 p-1 rounded-lg">
          {['url', 'manual'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t as 'url' | 'manual')}
              className={`flex-1 px-3 py-2 rounded-lg font-semibold text-sm transition-all ${
                tab === t
                  ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {t === 'url' ? '🔗 Job URL' : '📝 Description'}
            </button>
          ))}
        </div>

        {/* Job URL Input */}
        {tab === 'url' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-2">
            <input
              type="url"
              value={jobUrl}
              onChange={(e) => setJobUrl(e.target.value)}
              placeholder="https://example.com/jobs/123"
              className="w-full px-4 py-2.5 border border-slate-300 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 transition-all text-sm"
            />
            <p className="text-xs text-slate-600 dark:text-slate-400">We'll scrape job details and fetch company insights</p>
          </motion.div>
        )}

        {/* Job Description Input */}
        {tab === 'manual' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-2">
            <textarea
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste the job description here..."
              rows={6}
              className="w-full px-4 py-2.5 border border-slate-300 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 transition-all text-sm resize-none"
            />
            <p className="text-xs text-slate-600 dark:text-slate-400">Include company name and role details for best results</p>
          </motion.div>
        )}

        {/* Submit Button */}
        <motion.button
          type="submit"
          disabled={loading}
          whileHover={{ scale: loading ? 1 : 1.02 }}
          whileTap={{ scale: loading ? 1 : 0.98 }}
          className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-400 text-white font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 text-sm"
        >
          {loading ? (
            <>
              <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity }}>
                <Loader className="w-4 h-4" />
              </motion.div>
              Generating...
            </>
          ) : (
            <>
              <Zap className="w-4 h-4" />
              Generate Outreach
            </>
          )}
        </motion.button>
      </div>
    </motion.form>
  );
}
