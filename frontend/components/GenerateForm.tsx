'use client';

import { useState } from 'react';
import { outreachApi } from '@/lib/api';

interface GenerateFormProps {
  onSuccess: (data: { emailSubject: string; emailBody: string; id: number }) => void;
}

export default function GenerateForm({ onSuccess }: GenerateFormProps) {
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
      onSuccess(response.data);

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
    <form onSubmit={handleSubmit} className="relative bg-white dark:bg-slate-800 rounded-2xl shadow-2xl p-8 space-y-6 border border-slate-200 dark:border-slate-700">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
          <span className="text-white font-bold">✨</span>
        </div>
        <h2 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-cyan-600 dark:from-blue-400 dark:to-cyan-400 bg-clip-text text-transparent">
          Generate Cold Email
        </h2>
      </div>

      {error && (
        <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-800 dark:text-red-300 flex items-start gap-3">
          <span className="text-xl">⚠️</span>
          <span>{error}</span>
        </div>
      )}

      <div>
        <label className="block text-sm font-semibold mb-3 text-slate-900 dark:text-white">Target Job Role *</label>
        <div className="relative">
          <input
            type="text"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            placeholder="e.g., Senior Full Stack Engineer"
            className="w-full px-4 py-3 border-2 border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition"
            required
          />
          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400">💼</span>
        </div>
      </div>

      {/* Modern Tabs */}
      <div className="bg-slate-100 dark:bg-slate-700/50 rounded-lg p-1 flex gap-1 w-fit">
        <button
          type="button"
          onClick={() => setTab('url')}
          className={`px-6 py-2 rounded-md font-semibold transition-all ${
            tab === 'url'
              ? 'bg-white dark:bg-slate-800 text-blue-600 shadow-md'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          🔗 Job URL
        </button>
        <button
          type="button"
          onClick={() => setTab('manual')}
          className={`px-6 py-2 rounded-md font-semibold transition-all ${
            tab === 'manual'
              ? 'bg-white dark:bg-slate-800 text-blue-600 shadow-md'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          📝 Description
        </button>
      </div>

      {/* Job URL Input */}
      {tab === 'url' && (
        <div className="space-y-3 animate-in fade-in">
          <label className="block text-sm font-semibold text-slate-900 dark:text-white">Paste Job URL *</label>
          <input
            type="url"
            value={jobUrl}
            onChange={(e) => setJobUrl(e.target.value)}
            placeholder="https://example.com/jobs/123"
            className="w-full px-4 py-3 border-2 border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition"
          />
          <div className="flex items-start gap-2 p-3 bg-blue-50 dark:bg-blue-950/30 rounded-lg">
            <span className="text-lg mt-1">💡</span>
            <p className="text-sm text-blue-900 dark:text-blue-300">
              We'll automatically scrape job details, extract company name, and fetch latest company news
            </p>
          </div>
        </div>
      )}

      {/* Manual Job Description Input */}
      {tab === 'manual' && (
        <div className="space-y-3 animate-in fade-in">
          <label className="block text-sm font-semibold text-slate-900 dark:text-white">Job Description *</label>
          <textarea
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste the complete job description here..."
            rows={8}
            className="w-full px-4 py-3 border-2 border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition resize-none"
          />
          <p className="text-xs text-slate-600 dark:text-slate-400">Include company name, role details, and requirements for best results</p>
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full py-3 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 disabled:from-slate-400 disabled:to-slate-400 text-white font-bold rounded-lg transition-all duration-200 disabled:opacity-50 shadow-lg hover:shadow-xl hover:shadow-blue-500/30 flex items-center justify-center gap-2"
      >
        {loading ? (
          <>
            <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
            Generating Magic...
          </>
        ) : (
          <>
            <span>✨ Generate Email</span>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
            </svg>
          </>
        )}
      </button>
    </form>
  );
}
