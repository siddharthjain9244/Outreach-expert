'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { gmailApi } from '@/lib/api';

interface EmailCardProps {
  subject: string;
  body: string;
  onRegenerate: () => void;
  regenerating?: boolean;
  outreachId?: number;
}

interface GmailStatus {
  connected: boolean;
  gmailEmail?: string;
  hasCredentials?: boolean;
}

export default function EmailCard({ subject, body, onRegenerate, regenerating = false, outreachId }: EmailCardProps) {
  const [copied, setCopied] = useState(false);
  const [gmailStatus, setGmailStatus] = useState<GmailStatus | null>(null);
  const [recipientEmail, setRecipientEmail] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [sendSuccess, setSendSuccess] = useState(false);
  const [resumeAttached, setResumeAttached] = useState(false);

  useEffect(() => {
    const fetchGmailStatus = async () => {
      try {
        const response = await gmailApi.getStatus();
        setGmailStatus(response.data);
      } catch (err) {
        console.error('Failed to fetch Gmail status:', err);
      }
    };

    fetchGmailStatus();
  }, []);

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

  const handleSendEmail = async (email: string) => {
    if (!email) {
      setSendError('Please enter a recipient email address');
      return;
    }

    if (!outreachId) {
      setSendError('Unable to send: Email ID not found');
      return;
    }

    setSendingEmail(true);
    setSendError(null);
    setSendSuccess(false);
    setResumeAttached(false);

    try {
      const response = await gmailApi.sendEmail({
        to: email,
        subject,
        body,
        outreachId,
      });

      setSendSuccess(true);
      setResumeAttached(response.data.hasResume || false);
      setRecipientEmail('');
      setTimeout(() => setSendSuccess(false), 5000);
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || 'Failed to send email';
      setSendError(errorMsg);
    } finally {
      setSendingEmail(false);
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

        {/* Success Banner */}
        {sendSuccess && (
          <div className="p-4 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-lg">
            <div className="space-y-2">
              <p className="text-emerald-900 dark:text-emerald-300 font-semibold flex items-center gap-2">
                <span>✅</span>
                <span>Email sent successfully from {gmailStatus?.gmailEmail}</span>
              </p>
              {resumeAttached && (
                <p className="text-emerald-800 dark:text-emerald-400 text-sm flex items-center gap-2">
                  <span>📎</span>
                  <span>Resume attached to email</span>
                </p>
              )}
            </div>
          </div>
        )}

        {/* Error Banner */}
        {sendError && (
          <div className="p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-lg">
            <p className="text-red-900 dark:text-red-300 font-semibold flex items-center gap-2">
              <span>❌</span>
              <span>{sendError}</span>
            </p>
          </div>
        )}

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

        {/* Gmail Send Section */}
        {gmailStatus?.connected ? (
          <div className="border-t border-slate-200 dark:border-slate-700 pt-6 space-y-4">
            <div className="space-y-3">
              <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                <span>📧 Send via Gmail</span>
                <span className="text-xs bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 px-2 py-1 rounded">📎 Resume attached</span>
              </label>
              <div className="flex gap-3">
                <input
                  type="email"
                  value={recipientEmail}
                  onChange={(e) => setRecipientEmail(e.target.value)}
                  placeholder="hiring@company.com"
                  className="flex-1 px-4 py-3 border border-slate-300 dark:border-slate-600 rounded-lg
                           bg-white dark:bg-slate-700 text-slate-900 dark:text-white
                           placeholder-slate-500 dark:placeholder-slate-400
                           focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                />
                <button
                  onClick={() => handleSendEmail(recipientEmail)}
                  disabled={sendingEmail || !recipientEmail}
                  className="px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600
                           text-white font-bold rounded-lg hover:shadow-lg transition-all
                           disabled:opacity-50 disabled:cursor-not-allowed shadow-lg
                           flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  {sendingEmail ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                      Sending...
                    </>
                  ) : (
                    <>
                      📧 Send
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="border-t border-slate-200 dark:border-slate-700 pt-6">
            <Link
              href="/dashboard/gmail"
              className="block w-full px-4 py-3 bg-amber-500/10 border border-amber-500/20
                       text-amber-600 dark:text-amber-400 font-bold rounded-lg hover:bg-amber-500/20
                       text-center transition-all"
            >
              🔗 Connect Gmail to send emails
            </Link>
          </div>
        )}

        {/* Tips */}
        <div className="p-4 bg-blue-50 dark:bg-blue-950/20 rounded-lg border border-blue-200 dark:border-blue-800">
          <p className="text-xs text-blue-900 dark:text-blue-300 flex items-start gap-2">
            <span className="text-lg mt-0.5">💡</span>
            <span><strong>Pro Tip:</strong> Copy the email and send it directly to recruiters on LinkedIn or via email. {gmailStatus?.connected && 'Or use the Gmail integration above to send directly with your resume attached!'}</span>
          </p>
        </div>
      </div>
    </div>
  );
}
