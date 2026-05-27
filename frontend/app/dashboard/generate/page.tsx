'use client';

import { useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import GenerateForm from '@/components/GenerateForm';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowLeft, CheckCircle2, Loader, ChevronDown, Copy, Zap, Mail, ExternalLink, Clock, RotateCcw, Wand2 } from 'lucide-react';
import { outreachApi, gmailApi } from '@/lib/api';

interface GeneratedEmail {
  id: number;
  emailSubject: string;
  emailBody: string;
  companyName?: string;
  jobUrl?: string;
  jobDescription?: string;
  rawDescription?: string;
  refinedDescription?: string;
  targetRole?: string;
}

type Step = 'input' | 'processing' | 'review';

export default function GeneratePage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const emailId = searchParams.get('id');

  const [generated, setGenerated] = useState<GeneratedEmail | null>(null);
  const [loading, setLoading] = useState(!!emailId);
  const [error, setError] = useState('');
  const [step, setStep] = useState<Step>('input');
  const [activeTab, setActiveTab] = useState<'email' | 'history'>('email');
  const [isEditingSubject, setIsEditingSubject] = useState(false);
  const [editSubject, setEditSubject] = useState('');
  const [isEditingBody, setIsEditingBody] = useState(false);
  const [editBody, setEditBody] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [recipientEmail, setRecipientEmail] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sendSuccess, setSendSuccess] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [gmailConnected, setGmailConnected] = useState(false);
  const [expandDesc, setExpandDesc] = useState(false);
  const [descriptionTab, setDescriptionTab] = useState<'refined' | 'raw'>('refined');
  const [copied, setCopied] = useState(false);
  const [showVersions, setShowVersions] = useState(false);
  const [versions, setVersions] = useState<any[]>([]);
  const [loadingVersions, setLoadingVersions] = useState(false);
  const [previewingVersionId, setPreviewingVersionId] = useState<number | null>(null);

  useEffect(() => {
    if (emailId) {
      const fetchEmail = async () => {
        try {
          setLoading(true);
          const { data } = await outreachApi.getDetail(parseInt(emailId));
          setGenerated({
            id: data.id,
            emailSubject: data.email_subject,
            emailBody: data.email_body,
            companyName: data.company_name,
            jobUrl: data.job_url,
            jobDescription: data.refined_description || data.job_description,
            rawDescription: data.raw_description,
            refinedDescription: data.refined_description,
            targetRole: data.target_role
          });
          setEditSubject(data.email_subject);
          setEditBody(data.email_body);
          setStep('review');

          // Check Gmail status
          const gmailStatus = await gmailApi.getStatus();
          setGmailConnected(gmailStatus.data.connected);
        } catch (err: any) {
          setError(err.response?.data?.error || 'Failed to load email');
        } finally {
          setLoading(false);
        }
      };
      fetchEmail();
    }
  }, [emailId]);

  const handleSuccess = (data: GeneratedEmail & { company_id?: number; job_description_id?: number }) => {
    setGenerated(data);
    setEditSubject(data.emailSubject);
    setEditBody(data.emailBody);
    setStep('review');

    if (data.company_id && data.job_description_id) {
      router.push(`/dashboard/history/company/${data.company_id}/job/${data.job_description_id}`);
    } else {
      router.push('/dashboard/generate');
    }
  };

  const handleSaveSubject = async () => {
    if (!generated || editSubject === generated.emailSubject) {
      setIsEditingSubject(false);
      return;
    }

    setIsSaving(true);
    try {
      await outreachApi.updateEmail(generated.id, {
        emailSubject: editSubject,
        emailBody: generated.emailBody
      });
      setGenerated(prev => prev ? { ...prev, emailSubject: editSubject } : null);
      setIsEditingSubject(false);
      // Refresh history
      const response = await outreachApi.getVersions(generated.id);
      setVersions(response.data || []);
    } catch (err) {
      console.error('Failed to save subject:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveBody = async () => {
    if (!generated || editBody === generated.emailBody) {
      setIsEditingBody(false);
      return;
    }

    setIsSaving(true);
    try {
      await outreachApi.updateEmail(generated.id, {
        emailSubject: generated.emailSubject,
        emailBody: editBody
      });
      setGenerated(prev => prev ? { ...prev, emailBody: editBody } : null);
      setIsEditingBody(false);
      // Refresh history
      const response = await outreachApi.getVersions(generated.id);
      setVersions(response.data || []);
    } catch (err) {
      console.error('Failed to save body:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSendEmail = async () => {
    if (!recipientEmail || !generated) return;

    setIsSending(true);
    try {
      await gmailApi.sendEmail({
        to: recipientEmail,
        subject: generated.emailSubject,
        body: generated.emailBody,
        outreachId: generated.id
      });
      setSendSuccess(true);
      setRecipientEmail('');
      setTimeout(() => setSendSuccess(false), 4000);
    } catch (err) {
      console.error('Failed to send email:', err);
    } finally {
      setIsSending(false);
    }
  };

  const handleCopyEmail = () => {
    const text = `Subject: ${generated?.emailSubject}\n\n${generated?.emailBody}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRegenerate = async () => {
    if (!generated) return;

    setIsRegenerating(true);
    try {
      const response = await outreachApi.regenerate(generated.id);
      const data = response.data;
      setGenerated(prev => prev ? {
        ...prev,
        emailSubject: data.emailSubject,
        emailBody: data.emailBody
      } : null);
      setEditSubject(data.emailSubject);
      setEditBody(data.emailBody);
      // Refresh history after regenerate
      const versionsResponse = await outreachApi.getVersions(generated.id);
      setVersions(versionsResponse.data || []);
    } catch (err) {
      console.error('Failed to regenerate:', err);
    } finally {
      setIsRegenerating(false);
    }
  };

  const handleShowVersions = async () => {
    if (showVersions) {
      setShowVersions(false);
      return;
    }

    if (!generated) return;

    setLoadingVersions(true);
    try {
      const response = await outreachApi.getVersions(generated.id);
      setVersions(response.data || []);
      setShowVersions(true);

      // Scroll to version history panel after a short delay for state update
      setTimeout(() => {
        const element = document.querySelector('[data-history-panel]');
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 100);
    } catch (err) {
      console.error('Failed to load versions:', err);
      setVersions([]);
    } finally {
      setLoadingVersions(false);
    }
  };

  const handleRestoreVersion = async (versionId: number) => {
    if (!generated) return;

    try {
      const response = await outreachApi.restoreVersion(generated.id, versionId);
      const data = response.data;
      setGenerated(prev => prev ? {
        ...prev,
        emailSubject: data.emailSubject,
        emailBody: data.emailBody
      } : null);
      setEditSubject(data.emailSubject);
      setEditBody(data.emailBody);
      setPreviewingVersionId(null);
      setActiveTab('email');
      // Refresh history after restore
      const versionsResponse = await outreachApi.getVersions(generated.id);
      setVersions(versionsResponse.data || []);
    } catch (err) {
      console.error('Failed to restore version:', err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white dark:bg-slate-900 flex items-center justify-center">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <motion.div animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity }} className="mb-4">
            <Loader className="w-12 h-12 text-blue-600 mx-auto" />
          </motion.div>
          <p className="text-slate-600 dark:text-slate-400 font-medium">Loading outreach...</p>
        </motion.div>
      </div>
    );
  }

  if (error && !generated) {
    return (
      <div className="min-h-screen bg-white dark:bg-slate-900 flex items-center justify-center p-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-sm w-full">
          <div className="bg-red-50 dark:bg-red-950/20 rounded-3xl border border-red-200 dark:border-red-800 p-8 text-center">
            <p className="text-red-800 dark:text-red-300 font-semibold mb-6">{error}</p>
            <Link href="/dashboard" className="inline-flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl transition-colors text-sm">
              <ArrowLeft className="w-4 h-4" />
              Back
            </Link>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white dark:bg-slate-900">
      {/* Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            {/* Left: Back Button */}
            <Link href="/dashboard" className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors">
              <ArrowLeft className="w-5 h-5 text-slate-600 dark:text-slate-400" />
            </Link>

            {/* Center: Progress */}
            <div className="flex items-center gap-6">
              {(['input', 'processing', 'review'] as const).map((s, idx) => (
                <div key={s} className="flex items-center gap-2.5">
                  <motion.div
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold transition-all ${
                      step === s
                        ? 'bg-blue-600 text-white'
                        : step > s
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {step > s ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                  </motion.div>
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 hidden sm:block">
                    {s === 'input' ? 'Input' : s === 'processing' ? 'Processing' : 'Review'}
                  </span>
                  {idx < 2 && <div className="w-8 h-px bg-slate-200 dark:bg-slate-800 hidden lg:block" />}
                </div>
              ))}
            </div>

            {/* Right: Company */}
            {generated && (
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-950 flex items-center justify-center">
                  <span className="text-sm font-bold text-blue-600 dark:text-blue-400">{generated.companyName?.[0]?.toUpperCase()}</span>
                </div>
                <div className="hidden sm:block">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{generated.companyName}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-500">{generated.targetRole}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {step === 'input' || !generated ? (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-2xl">
            <GenerateForm onSuccess={handleSuccess} />
          </motion.div>
        ) : (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            {/* Left Sidebar - Job Summary */}
            <div className="lg:col-span-1">
              <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="sticky top-24">
                <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm mb-5">Job Summary</h3>

                  <div className="space-y-4 text-sm">
                    {/* Company */}
                    <div>
                      <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Company</p>
                      <p className="font-semibold text-slate-900 dark:text-white">{generated.companyName}</p>
                    </div>

                    {/* Role */}
                    {generated.targetRole && (
                      <div>
                        <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Position</p>
                        <p className="font-semibold text-slate-900 dark:text-white">{generated.targetRole}</p>
                      </div>
                    )}

                    {/* URL */}
                    {generated.jobUrl && (
                      <div>
                        <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Job URL</p>
                        <a href={generated.jobUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 flex items-center gap-1.5 truncate">
                          <span className="truncate text-xs">View posting</span>
                          <ExternalLink className="w-3 h-3 flex-shrink-0" />
                        </a>
                      </div>
                    )}

                    {/* Description Preview */}
                    {generated.jobDescription && (
                      <div>
                        <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Description</p>
                        <p className="text-xs text-slate-700 dark:text-slate-300 line-clamp-3 leading-relaxed">{generated.jobDescription}</p>
                      </div>
                    )}
                  </div>

                  {/* Expand Button */}
                  {generated.refinedDescription && (
                    <button
                      onClick={() => setExpandDesc(!expandDesc)}
                      className="w-full mt-4 py-2 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors flex items-center justify-center gap-1.5"
                    >
                      View full description
                      <ChevronDown className={`w-3.5 h-3.5 transition-transform ${expandDesc ? 'rotate-180' : ''}`} />
                    </button>
                  )}
                </div>

                {/* Full Description Modal */}
                {expandDesc && (generated.refinedDescription || generated.rawDescription) && (
                  <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-sm">
                    <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} className="bg-white dark:bg-slate-800 rounded-3xl max-w-3xl w-full max-h-[80vh] overflow-y-auto">
                      <div className="sticky top-0 bg-white dark:bg-slate-800 px-8 py-6 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                        <h3 className="font-bold text-slate-900 dark:text-white text-lg">Job Description</h3>
                        <button onClick={() => setExpandDesc(false)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors">
                          <span className="text-slate-600 dark:text-slate-400 text-xl">×</span>
                        </button>
                      </div>

                      {/* Tabs */}
                      {generated.refinedDescription && generated.rawDescription && (
                        <div className="sticky top-16 bg-white dark:bg-slate-800 px-8 py-4 border-b border-slate-200 dark:border-slate-700 flex gap-2">
                          <button
                            onClick={() => setDescriptionTab('refined')}
                            className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors ${
                              descriptionTab === 'refined'
                                ? 'bg-blue-600 text-white'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                            }`}
                          >
                            Refined
                          </button>
                          <button
                            onClick={() => setDescriptionTab('raw')}
                            className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors ${
                              descriptionTab === 'raw'
                                ? 'bg-blue-600 text-white'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                            }`}
                          >
                            Raw
                          </button>
                        </div>
                      )}

                      <div className="px-8 py-6 space-y-6">
                        <div className="prose prose-sm dark:prose-invert max-w-none">
                          <div className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap break-words">
                            {descriptionTab === 'refined' ? generated.refinedDescription : generated.rawDescription}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  </motion.div>
                )}
              </motion.div>
            </div>

            {/* Right Content - Email & Send */}
            <div className="lg:col-span-3 space-y-6">
              {/* Email & History Tabs Card */}
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
                {/* Tab Header */}
                <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                  <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-700/50 p-1 rounded-lg">
                    <button
                      onClick={() => setActiveTab('email')}
                      className={`px-4 py-2 text-sm font-semibold rounded-md transition-all ${
                        activeTab === 'email'
                          ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      <Mail className="w-4 h-4 inline mr-1.5" />
                      Email
                    </button>
                    <button
                      onClick={() => {
                        setActiveTab('history');
                        if (versions.length === 0) {
                          handleShowVersions();
                        }
                      }}
                      className={`px-4 py-2 text-sm font-semibold rounded-md transition-all ${
                        activeTab === 'history'
                          ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      <Clock className="w-4 h-4 inline mr-1.5" />
                      History
                    </button>
                  </div>
                  {activeTab === 'email' && (
                    <div className="flex items-center gap-2">
                      <button onClick={handleCopyEmail} className="px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg transition-colors flex items-center gap-1.5">
                        <Copy className="w-3.5 h-3.5" />
                        {copied ? 'Copied!' : 'Copy'}
                      </button>
                      <button onClick={handleRegenerate} disabled={isRegenerating} className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-slate-400 rounded-lg transition-colors flex items-center gap-1.5">
                        {isRegenerating ? <Loader className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
                        {isRegenerating ? 'Regenerating...' : 'Regenerate'}
                      </button>
                    </div>
                  )}
                </div>

                {/* Content */}
                {activeTab === 'email' ? (
                  <div className="p-6 space-y-5">
                    {/* Subject */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">Subject</label>
                      {isEditingSubject ? (
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={editSubject}
                            onChange={(e) => setEditSubject(e.target.value)}
                            className="flex-1 px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                            autoFocus
                          />
                          <button onClick={handleSaveSubject} disabled={isSaving} className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-50">
                            Save
                          </button>
                        </div>
                      ) : (
                        <button onClick={() => setIsEditingSubject(true)} className="w-full text-left px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white text-sm hover:border-slate-400 dark:hover:border-slate-500 transition-colors">
                          {editSubject}
                        </button>
                      )}
                    </div>

                    {/* Body */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">Message</label>
                      {isEditingBody ? (
                        <div className="flex flex-col gap-2">
                          <textarea
                            value={editBody}
                            onChange={(e) => setEditBody(e.target.value)}
                            rows={10}
                            className="flex-1 px-4 py-3 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40 resize-none"
                            autoFocus
                          />
                          <div className="flex gap-2">
                            <button onClick={handleSaveBody} disabled={isSaving} className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-50">
                              {isSaving ? 'Saving...' : 'Save Changes'}
                            </button>
                            <button onClick={() => setIsEditingBody(false)} className="flex-1 px-4 py-2 bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-white text-sm font-semibold rounded-lg transition-colors hover:bg-slate-300 dark:hover:bg-slate-600">
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div
                          onClick={() => setIsEditingBody(true)}
                          className="w-full text-left p-4 border border-slate-300 dark:border-slate-600 rounded-lg bg-slate-50 dark:bg-slate-700/50 text-slate-900 dark:text-slate-100 text-sm leading-relaxed whitespace-pre-wrap hover:border-slate-400 dark:hover:border-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700/70 transition-colors cursor-pointer"
                        >
                          {generated.emailBody}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="p-6">
                    {loadingVersions ? (
                      <div className="flex items-center justify-center py-12">
                        <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity }}>
                          <Loader className="w-6 h-6 text-blue-600" />
                        </motion.div>
                      </div>
                    ) : versions.length === 0 ? (
                      <p className="text-sm text-slate-600 dark:text-slate-400 text-center py-12">No versions yet. Start editing to create version history.</p>
                    ) : (
                      <div className="space-y-3">
                        {versions.map((version, idx) => (
                          <motion.div
                            key={version.id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: idx * 0.05 }}
                            className={`p-4 border rounded-lg transition-all ${
                              previewingVersionId === version.id
                                ? 'bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800'
                                : 'bg-slate-50 dark:bg-slate-700/30 border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            <div className="flex items-start justify-between mb-3">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                  <p className="font-semibold text-sm text-slate-900 dark:text-white">v{version.version_number}</p>
                                  {version.version_number === 1 && (
                                    <span className="px-2 py-0.5 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 text-xs font-semibold rounded">Original</span>
                                  )}
                                </div>
                                <p className="text-xs text-slate-600 dark:text-slate-400">{new Date(version.created_at).toLocaleDateString()} {new Date(version.created_at).toLocaleTimeString()}</p>
                              </div>
                            </div>
                            <p className="text-xs text-slate-700 dark:text-slate-300 mb-3 line-clamp-2">{version.email_subject}</p>
                            <div className="flex gap-2">
                              <button
                                onClick={() => setPreviewingVersionId(previewingVersionId === version.id ? null : version.id)}
                                className="flex-1 px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 rounded-lg transition-colors"
                              >
                                {previewingVersionId === version.id ? 'Hide' : 'Preview'}
                              </button>
                              <button
                                onClick={() => handleRestoreVersion(version.id)}
                                className="flex-1 px-3 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors flex items-center justify-center gap-1.5"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                Restore
                              </button>
                            </div>
                            {previewingVersionId === version.id && (
                              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-600 space-y-3">
                                <div>
                                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">Subject</p>
                                  <p className="text-sm text-slate-900 dark:text-white bg-white dark:bg-slate-800 p-3 rounded-lg">{version.email_subject}</p>
                                </div>
                                <div>
                                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">Message</p>
                                  <p className="text-sm text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 p-3 rounded-lg whitespace-pre-wrap max-h-48 overflow-y-auto">{version.email_body}</p>
                                </div>
                              </motion.div>
                            )}
                          </motion.div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </motion.div>

              {/* Send Email Card */}
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }} className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
                {sendSuccess && (
                  <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="px-6 py-4 bg-emerald-50 dark:bg-emerald-950/20 border-b border-emerald-200 dark:border-emerald-800 flex items-center gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    <div>
                      <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">Email sent successfully!</p>
                      <p className="text-xs text-emerald-600 dark:text-emerald-400">Your email has been delivered to {recipientEmail || 'the recipient'}</p>
                    </div>
                  </motion.div>
                )}

                <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between bg-slate-50 dark:bg-slate-900/50">
                  <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Zap className="w-4 h-4 text-blue-600" />
                    Send via Email
                  </h3>
                  <div className="flex items-center gap-2">
                    {gmailConnected && <span className="inline-flex items-center gap-1.5 px-2 py-1 bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 rounded-full text-xs font-semibold">✓ Gmail connected</span>}
                    <span className="inline-flex items-center gap-1.5 px-2 py-1 bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 rounded-full text-xs font-semibold">📎 Resume</span>
                  </div>
                </div>

                <div className="p-6">
                  {gmailConnected ? (
                    <div className="flex gap-2">
                      <input
                        type="email"
                        value={recipientEmail}
                        onChange={(e) => setRecipientEmail(e.target.value)}
                        placeholder="recruiter@company.com"
                        className="flex-1 px-4 py-2.5 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                      />
                      <button onClick={handleSendEmail} disabled={isSending || !recipientEmail} className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-400 text-white font-semibold rounded-lg transition-colors text-sm flex items-center gap-2 whitespace-nowrap disabled:cursor-not-allowed">
                        {isSending ? <Loader className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
                        Send
                      </button>
                    </div>
                  ) : (
                    <Link href="/dashboard/gmail" className="block w-full p-4 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg text-center text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-950/30 font-semibold text-sm transition-colors">
                      Connect Gmail to send
                    </Link>
                  )}
                </div>
              </motion.div>
            </div>
          </motion.div>
        )}
      </main>
    </div>
  );
}
