'use client';

import { useState } from 'react';

interface EmailCardProps {
  subject: string;
  body: string;
  onRegenerate: () => void;
  regenerating?: boolean;
}

export default function EmailCard({ subject, body, onRegenerate, regenerating = false }: EmailCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const text = `Subject: ${subject}\n\n${body}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  return (
    <div className="relative bg-white dark:bg-slate-800 rounded-2xl shadow-2xl p-8 space-y-6 border border-slate-200 dark:border-slate-700 overflow-hidden">
      {/* Gradient overlay */}
      <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-green-500/10 to-emerald-500/10 rounded-full blur-3xl"></div>

      <div className="relative z-10">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center">
            <span className="text-white font-bold">✓</span>
          </div>
          <h3 className="text-3xl font-bold bg-gradient-to-r from-green-600 to-emerald-600 dark:from-green-400 dark:to-emerald-400 bg-clip-text text-transparent">
            Generated Email
          </h3>
        </div>

        <div className="space-y-6">
          {/* Subject Line */}
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <span>📧 Subject Line</span>
            </label>
            <div className="p-4 bg-gradient-to-r from-blue-50 to-cyan-50 dark:from-slate-700/50 dark:to-slate-700/30 rounded-lg border-2 border-blue-200 dark:border-slate-600">
              <p className="text-slate-900 dark:text-white font-semibold leading-relaxed">{subject}</p>
            </div>
            <button
              onClick={() => {
                navigator.clipboard.writeText(subject);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
              className="text-xs text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-semibold"
            >
              Copy subject
            </button>
          </div>

          {/* Email Body */}
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <span>💬 Email Body</span>
            </label>
            <div className="p-6 bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-700/30 dark:to-slate-700/50 rounded-lg border-2 border-slate-200 dark:border-slate-600 whitespace-pre-wrap max-h-96 overflow-y-auto">
              <p className="text-slate-900 dark:text-white text-sm leading-relaxed font-light">{body}</p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 pt-6 border-t border-slate-200 dark:border-slate-700">
          <button
            onClick={handleCopy}
            className={`flex-1 py-3 font-bold rounded-lg transition-all duration-200 flex items-center justify-center gap-2 ${
              copied
                ? 'bg-green-500 text-white shadow-lg shadow-green-500/30'
                : 'bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white shadow-lg hover:shadow-green-500/30'
            }`}
          >
            {copied ? (
              <>
                <span>✓ Copied!</span>
              </>
            ) : (
              <>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                Copy to Clipboard
              </>
            )}
          </button>

          <button
            onClick={onRegenerate}
            disabled={regenerating}
            className="flex-1 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 disabled:from-slate-400 disabled:to-slate-400 text-white font-bold rounded-lg transition-all duration-200 disabled:opacity-50 shadow-lg hover:shadow-blue-500/30 flex items-center justify-center gap-2"
          >
            {regenerating ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                Regenerating...
              </>
            ) : (
              <>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Regenerate
              </>
            )}
          </button>
        </div>

        {/* Tips */}
        <div className="p-4 bg-blue-50 dark:bg-blue-950/20 rounded-lg border border-blue-200 dark:border-blue-800">
          <p className="text-xs text-blue-900 dark:text-blue-300 flex items-start gap-2">
            <span className="text-lg mt-0.5">💡</span>
            <span><strong>Pro Tip:</strong> Copy the email and send it directly to recruiters on LinkedIn or via email. You can also regenerate for different variations.</span>
          </p>
        </div>
      </div>
    </div>
  );
}
