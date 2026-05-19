'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { gmailApi, outreachApi } from '@/lib/api';

interface EmailCardProps {
  subject: string;
  body: string;
  onRegenerate: () => void;
  regenerating?: boolean;
  outreachId?: number;
  companyName?: string;
  jobUrl?: string;
  jobDescription?: string;
  targetRole?: string;
}

interface GmailStatus {
  connected: boolean;
  gmailEmail?: string;
  hasCredentials?: boolean;
}

interface EmailVersion {
  id: number;
  version_number: number;
  email_subject: string;
  email_body: string;
  created_at: string;
}

function formatRelativeTime(dateStr: string): string {
  const date = new Date(dateStr);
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
  return date.toLocaleDateString();
}

export default function EmailCard({ subject, body, onRegenerate, regenerating = false, outreachId, companyName, jobUrl, jobDescription, targetRole }: EmailCardProps) {
  // Live email content
  const [currentSubject, setCurrentSubject] = useState(subject);
  const [currentBody, setCurrentBody] = useState(body);

  useEffect(() => {
    setCurrentSubject(subject);
    setCurrentBody(body);
    setSelectedVersion(null);
  }, [subject, body]);

  // Copy state
  const [copied, setCopied] = useState(false);

  // Gmail state
  const [gmailStatus, setGmailStatus] = useState<GmailStatus | null>(null);
  const [recipientEmail, setRecipientEmail] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [sendSuccess, setSendSuccess] = useState(false);
  const [resumeAttached, setResumeAttached] = useState(false);

  // Edit mode state
  const [isEditing, setIsEditing] = useState(false);
  const [editSubject, setEditSubject] = useState('');
  const [editBody, setEditBody] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Regenerate state
  const [isRegenerating, setIsRegenerating] = useState(false);

  // Version history state
  const [showVersions, setShowVersions] = useState(false);
  const [versions, setVersions] = useState<EmailVersion[]>([]);
  const [loadingVersions, setLoadingVersions] = useState(false);
  const [selectedVersion, setSelectedVersion] = useState<EmailVersion | null>(null);
  const [restoringId, setRestoringId] = useState<number | null>(null);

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
    const text = `Subject: ${currentSubject}\n\n${currentBody}`;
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
        subject: currentSubject,
        body: currentBody,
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

  const handleEdit = () => {
    setEditSubject(currentSubject);
    setEditBody(currentBody);
    setIsEditing(true);
    setSaveError(null);
    setSaveSuccess(false);
    setSelectedVersion(null);
    setShowVersions(false);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setSaveError(null);
  };

  const handleSave = async () => {
    if (!outreachId) {
      setSaveError('Cannot save: email ID not found');
      return;
    }
    if (!editSubject.trim() || !editBody.trim()) {
      setSaveError('Subject and body cannot be empty');
      return;
    }

    setIsSaving(true);
    setSaveError(null);

    try {
      await outreachApi.updateEmail(outreachId, {
        emailSubject: editSubject.trim(),
        emailBody: editBody.trim(),
      });

      setCurrentSubject(editSubject.trim());
      setCurrentBody(editBody.trim());
      setIsEditing(false);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);

      if (showVersions) {
        await loadVersions();
      }
    } catch (err: any) {
      setSaveError(err.response?.data?.error || 'Failed to save changes');
    } finally {
      setIsSaving(false);
    }
  };

  const loadVersions = async () => {
    if (!outreachId) return;
    setLoadingVersions(true);
    try {
      const res = await outreachApi.getVersions(outreachId);
      setVersions(res.data);
    } catch (err) {
      console.error('Failed to load versions:', err);
      setVersions([]);
    } finally {
      setLoadingVersions(false);
    }
  };

  const handleToggleVersions = async () => {
    if (!showVersions) {
      setShowVersions(true);
      await loadVersions();
    } else {
      setShowVersions(false);
      setSelectedVersion(null);
    }
  };

  const handleRestore = async (version: EmailVersion) => {
    if (!outreachId) return;
    setRestoringId(version.id);
    try {
      await outreachApi.restoreVersion(outreachId, version.id);
      setCurrentSubject(version.email_subject);
      setCurrentBody(version.email_body);
      setSelectedVersion(null);
      setShowVersions(false);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to restore version:', err);
    } finally {
      setRestoringId(null);
    }
  };

  const handleRegenerate = async () => {
    if (!outreachId) return;
    setIsRegenerating(true);
    setSaveError(null);
    try {
      const response = await outreachApi.regenerate(outreachId);
      setCurrentSubject(response.data.emailSubject);
      setCurrentBody(response.data.emailBody);
      setSaveSuccess(true);
      if (showVersions) {
        await loadVersions();
      }
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: any) {
      setSaveError(err.response?.data?.error || 'Failed to regenerate email');
      console.error('Regenerate error:', err);
    } finally {
      setIsRegenerating(false);
    }
  };

  return (
    <div>
      {/* Main Email Card */}
      <div className="relative bg-white dark:bg-slate-800 rounded-2xl shadow-xl p-6 space-y-5 border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-green-500/10 to-emerald-500/10 rounded-full blur-3xl" />

        <div className="relative z-10">
          {/* Job Details Section */}
          {(companyName || jobUrl || targetRole) && (
            <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-950/20 rounded-lg border border-blue-200 dark:border-blue-800">
              <h3 className="text-sm font-bold text-blue-900 dark:text-blue-100 mb-3">📋 Job Details</h3>
              <div className="space-y-2 text-sm">
                {companyName && (
                  <div>
                    <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">Company</p>
                    <p className="text-blue-900 dark:text-blue-100 font-medium">{companyName}</p>
                  </div>
                )}
                {targetRole && (
                  <div>
                    <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">Position</p>
                    <p className="text-blue-900 dark:text-blue-100 font-medium">{targetRole}</p>
                  </div>
                )}
                {jobUrl && (
                  <div>
                    <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">Job URL</p>
                    <a href={jobUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 underline break-all text-xs">
                      {jobUrl}
                    </a>
                  </div>
                )}
                {jobDescription && (
                  <div>
                    <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">Job Description</p>
                    <p className="text-blue-900 dark:text-blue-100 text-xs line-clamp-3 whitespace-pre-wrap">{jobDescription}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Header with buttons */}
          <div className="mb-5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div
                  className={`flex-shrink-0 w-12 h-12 rounded-lg flex items-center justify-center text-2xl ${
                    isEditing
                      ? 'bg-blue-500 text-white'
                      : 'bg-emerald-500 text-white'
                  }`}
                >
                  {isEditing ? '✏️' : '✉️'}
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className={`text-xl font-bold ${isEditing ? 'text-blue-700 dark:text-blue-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
                    {isEditing ? 'Edit Email' : 'Generated Email'}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {isEditing ? 'Make changes and save' : 'Ready to send'}
                  </p>
                </div>
              </div>

              {!isEditing && (
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    onClick={handleEdit}
                    className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white font-semibold text-sm rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap"
                  >
                    <span>✏️</span> Edit
                  </button>
                  <button
                    onClick={handleToggleVersions}
                    className={`px-4 py-2 font-semibold text-sm rounded-lg transition-colors whitespace-nowrap flex items-center gap-2 ${
                      showVersions
                        ? 'bg-purple-500 hover:bg-purple-600 text-white'
                        : 'bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <span>🕐</span>
                    <span>History</span>
                    {versions.length > 0 && <span className="text-xs bg-white/30 px-1.5 py-0.5 rounded">({versions.length})</span>}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Save Success/Error */}
          {saveSuccess && (
            <div className="mb-5 p-3 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-700 rounded-lg">
              <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                <span>✅</span> Saved successfully!
              </p>
            </div>
          )}
          {saveError && (
            <div className="mb-5 p-3 bg-red-50 dark:bg-red-950/30 border border-red-300 dark:border-red-700 rounded-lg">
              <p className="text-sm font-semibold text-red-700 dark:text-red-300 flex items-center gap-2">
                <span>❌</span> {saveError}
              </p>
            </div>
          )}

          {/* Email Content */}
          <div className="space-y-4">
            {/* Subject */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">Subject</label>
              {isEditing ? (
                <input
                  type="text"
                  value={editSubject}
                  onChange={(e) => setEditSubject(e.target.value)}
                  className="w-full px-3 py-2 border border-blue-400 dark:border-blue-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/40 transition-all"
                  placeholder="Email subject..."
                />
              ) : (
                <div className="p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg border border-slate-200 dark:border-slate-600">
                  <p className="text-slate-900 dark:text-white text-sm font-medium">{currentSubject}</p>
                </div>
              )}
            </div>

            {/* Body */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">Body</label>
              {isEditing ? (
                <textarea
                  value={editBody}
                  onChange={(e) => setEditBody(e.target.value)}
                  rows={10}
                  className="w-full px-3 py-2 border border-blue-400 dark:border-blue-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-500/40 resize-y transition-all"
                  placeholder="Email body..."
                />
              ) : (
                <div className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-lg border border-slate-200 dark:border-slate-600 whitespace-pre-wrap max-h-80 overflow-y-auto text-sm text-slate-800 dark:text-slate-100 leading-relaxed">
                  {currentBody}
                </div>
              )}
            </div>
          </div>

          {/* Banners */}
          {sendSuccess && (
            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-700 rounded-lg">
              <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                <span>✅</span> Email sent from {gmailStatus?.gmailEmail}
              </p>
              {resumeAttached && (
                <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1.5 flex items-center gap-2">
                  <span>📎</span> Resume attached
                </p>
              )}
            </div>
          )}
          {sendError && (
            <div className="p-3 bg-red-50 dark:bg-red-950/30 border border-red-300 dark:border-red-700 rounded-lg">
              <p className="text-sm font-semibold text-red-700 dark:text-red-300 flex items-center gap-2">
                <span>❌</span> {sendError}
              </p>
            </div>
          )}

          {/* Action Buttons */}
          {!isEditing && (
            <>
              <div className="flex flex-col sm:flex-row gap-2.5 pt-5 border-t border-slate-200 dark:border-slate-700">
                <button
                  onClick={handleCopy}
                  className={`flex-1 py-2.5 font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 text-sm ${
                    copied
                      ? 'bg-emerald-500 hover:bg-emerald-600 text-white'
                      : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <span>{copied ? '✓' : '📋'}</span>
                  {copied ? 'Copied!' : 'Copy'}
                </button>

                <button
                  onClick={handleRegenerate}
                  disabled={isRegenerating}
                  className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-400 text-white font-semibold rounded-lg transition-colors disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm"
                >
                  {isRegenerating ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                      Regenerating...
                    </>
                  ) : (
                    <>
                      <span>🔄</span>
                      Regenerate
                    </>
                  )}
                </button>
              </div>

              {/* Gmail Section */}
              {gmailStatus?.connected ? (
                <div className="border-t border-slate-200 dark:border-slate-700 pt-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">📧 Send via Gmail</label>
                    <span className="text-xs font-bold bg-green-100 dark:bg-green-950 text-green-700 dark:text-green-300 px-3 py-1 rounded-full">✅ Resume attached</span>
                  </div>
                  <div className="flex gap-3">
                    <input
                      type="email"
                      value={recipientEmail}
                      onChange={(e) => setRecipientEmail(e.target.value)}
                      placeholder="hiring@company.com"
                      className="flex-1 px-4 py-3 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40 transition-all"
                    />
                    <button
                      onClick={() => handleSendEmail(recipientEmail)}
                      disabled={sendingEmail || !recipientEmail}
                      className="px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-400 text-white font-semibold rounded-lg transition-colors disabled:cursor-not-allowed flex items-center gap-2 text-sm whitespace-nowrap"
                    >
                      {sendingEmail ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                          Sending...
                        </>
                      ) : (
                        <>📧 Send</>
                      )}
                    </button>
                  </div>
                </div>
              ) : (
                <Link
                  href="/dashboard/gmail"
                  className="block w-full px-4 py-3 bg-amber-100 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-400 font-semibold rounded-lg hover:bg-amber-200 dark:hover:bg-amber-900/40 text-center transition-colors text-sm"
                >
                  🔗 Connect Gmail to send emails
                </Link>
              )}

              {/* Pro Tip */}
              <div className="mt-6 pt-6 border-t border-slate-200 dark:border-slate-700 p-4 bg-slate-50 dark:bg-slate-700/40 rounded-lg border-l-4 border-l-blue-500">
                <p className="text-xs text-slate-700 dark:text-slate-300 flex items-start gap-2">
                  <span className="flex-shrink-0">💡</span>
                  <span><strong>Tip:</strong> Use History to view versions. Click Edit to make changes.</span>
                </p>
              </div>
            </>
          )}

          {/* Edit Mode Footer */}
          {isEditing && (
            <div className="pt-5 border-t border-slate-200 dark:border-slate-700 flex gap-2.5">
              <button
                onClick={handleCancelEdit}
                className="flex-1 py-2.5 px-4 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-300 font-semibold rounded-lg transition-colors text-sm"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="flex-1 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 text-white font-semibold rounded-lg transition-colors disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm"
              >
                {isSaving ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                    Saving...
                  </>
                ) : (
                  <>
                    <span>💾</span>
                    Save
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Version History Modal */}
      {showVersions && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => {
              setShowVersions(false);
              setSelectedVersion(null);
            }}
          />

          <div className="relative w-full max-w-4xl max-h-[85vh] bg-white dark:bg-slate-800 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden flex flex-col">
            {/* Header */}
            <div className="sticky top-0 z-40 px-6 py-4 border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Version History</h2>
              <button
                onClick={() => {
                  setShowVersions(false);
                  setSelectedVersion(null);
                }}
                className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Content */}
            <div className="overflow-y-auto flex-1 p-6">
              {loadingVersions ? (
                <div className="flex flex-col items-center justify-center py-12">
                  <div className="w-12 h-12 rounded-full border-4 border-slate-200 dark:border-slate-700 border-t-blue-600 animate-spin mb-3" />
                  <p className="text-slate-500 dark:text-slate-400 text-sm">Loading versions...</p>
                </div>
              ) : versions.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-3xl mb-2">📋</p>
                  <p className="text-slate-600 dark:text-slate-400 font-semibold">No version history yet</p>
                  <p className="text-xs text-slate-500 dark:text-slate-500 mt-1">Edit and save to create versions</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {versions.map((version, idx) => {
                    const isCurrentLive = idx === 0;
                    const isSelected = selectedVersion?.id === version.id;
                    const isOriginal = version.version_number === 1;

                    return (
                      <button
                        key={version.id}
                        onClick={() => setSelectedVersion(version)}
                        className={`w-full text-left p-4 rounded-lg border transition-all ${
                          isSelected
                            ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/20'
                            : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-lg font-bold text-blue-600 dark:text-blue-400">v{version.version_number}</span>
                              {isCurrentLive && (
                                <span className="px-2 py-0.5 bg-blue-500 text-white text-xs font-semibold rounded-full flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                                  Live
                                </span>
                              )}
                              {isOriginal && (
                                <span className="px-2 py-0.5 bg-amber-500 text-white text-xs font-semibold rounded-full">⭐ Original</span>
                              )}
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">{formatRelativeTime(version.created_at)}</p>
                            <p className="text-sm text-slate-900 dark:text-white truncate font-medium">{version.email_subject}</p>
                          </div>
                          {isSelected && (
                            <div className="flex-shrink-0 text-blue-600 dark:text-blue-400">
                              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                              </svg>
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Preview Section */}
            {selectedVersion && (
              <div className="border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700/50 p-6 space-y-4">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Preview</h3>

                <div>
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">Subject</p>
                  <p className="text-sm text-slate-900 dark:text-white bg-white dark:bg-slate-700 p-2.5 rounded border border-slate-200 dark:border-slate-600">
                    {selectedVersion.email_subject}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">Body</p>
                  <div className="text-sm text-slate-900 dark:text-white bg-white dark:bg-slate-700 p-2.5 rounded border border-slate-200 dark:border-slate-600 whitespace-pre-wrap max-h-40 overflow-y-auto">
                    {selectedVersion.email_body}
                  </div>
                </div>

                {selectedVersion.version_number !== 1 && (
                  <button
                    onClick={() => handleRestore(selectedVersion)}
                    disabled={restoringId === selectedVersion.id}
                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 text-white font-semibold rounded-lg transition-colors disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm"
                  >
                    {restoringId === selectedVersion.id ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                        Restoring...
                      </>
                    ) : (
                      <>↩️ Use This Version</>
                    )}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
