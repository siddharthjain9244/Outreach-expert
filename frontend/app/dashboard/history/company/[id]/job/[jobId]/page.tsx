'use client';

import { useEffect, useState } from 'react';
import { companyApi, recruiterApi } from '@/lib/api';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ExternalLink, Plus, X, CheckCircle, Loader, CheckCircle2, Clock } from 'lucide-react';
import RecruiterCard from '@/components/crm/RecruiterCard';
import RecruiterModal from '@/components/crm/RecruiterModal';
import OutreachTimeline from '@/components/crm/OutreachTimeline';

interface JobDetail {
  id: number;
  position: string;
  location: string;
  job_url: string | null;
  refined_description?: string;
  raw_description?: string;
  company_name: string;
}

interface Outreach {
  id: number;
  email_subject: string;
  email_body: string;
  created_at: string;
  updated_at: string;
  target_role: string;
}

interface Recruiter {
  id: number;
  name: string;
  email?: string;
  title?: string;
  linkedin_url?: string;
  notes?: string;
  last_contacted?: string;
}

interface OutreachEvent {
  id: number;
  outreach_id: number;
  event_type: 'generated' | 'edited' | 'regenerated' | 'version_saved' | 'version_restored' | 'sent' | 'recruiter_linked' | 'recruiter_unlinked';
  metadata?: any;
  created_at: string;
}

interface Message {
  id: number;
  direction: 'incoming' | 'outgoing';
  body: string;
  subject: string;
  sent_at: string;
  version_number: number;
  type: string;
}

interface OutreachVersion {
  id: number;
  version_number: number;
  email_subject: string;
  email_body: string;
  created_at: string;
}

interface WorkspaceData {
  job: JobDetail;
  outreaches: Outreach[];
  recruiters: Recruiter[];
  events: OutreachEvent[];
}

export default function JobWorkspace() {
  const params = useParams();
  const companyId = parseInt(params.id as string);
  const jobId = parseInt(params.jobId as string);

  const [workspace, setWorkspace] = useState<WorkspaceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAddRecruiter, setShowAddRecruiter] = useState(false);
  const [editingRecruiter, setEditingRecruiter] = useState<Recruiter | null>(null);
  const [availableRecruiters, setAvailableRecruiters] = useState<Recruiter[]>([]);
  const [saving, setSaving] = useState(false);
  const [expandedDescription, setExpandedDescription] = useState(false);
  const [showConversation, setShowConversation] = useState(false);
  const [selectedRecruiter, setSelectedRecruiter] = useState<Recruiter | null>(null);
  const [conversationMessages, setConversationMessages] = useState<Message[]>([]);
  const [loadingConversation, setLoadingConversation] = useState(false);
  const [showEditOutreach, setShowEditOutreach] = useState(false);
  const [editingOutreachData, setEditingOutreachData] = useState<{ subject: string; body: string } | null>(null);
  const [showSendToRecruiter, setShowSendToRecruiter] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [versions, setVersions] = useState<OutreachVersion[]>([]);
  const [showVersionDetail, setShowVersionDetail] = useState(false);
  const [selectedVersion, setSelectedVersion] = useState<OutreachVersion | null>(null);
  const [editingVersion, setEditingVersion] = useState(false);
  const [expandedBodyPreview, setExpandedBodyPreview] = useState(false);
  const [sendingRecruiterId, setSendingRecruiterId] = useState<number | null>(null);
  const [sentRecruiterId, setSentRecruiterId] = useState<number | null>(null);
  const [sending, setSending] = useState(false);
  const [showEmailTemplate, setShowEmailTemplate] = useState(false);
  const [templateRecruiter, setTemplateRecruiter] = useState<Recruiter | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const workspaceRes = await companyApi.getJobWorkspace(companyId, jobId);
        const workspaceData = workspaceRes.data?.data || workspaceRes.data;
        setWorkspace(workspaceData);

        // Fetch versions for the first outreach
        if (workspaceData?.outreaches?.[0]?.id) {
          try {
            const versionsRes = await fetch(
              `http://localhost:5000/api/outreach/history/${workspaceData.outreaches[0].id}/versions`,
              {
                headers: {
                  'Authorization': `Bearer ${typeof window !== 'undefined' ? localStorage.getItem('coldreach_token') : ''}`
                }
              }
            );
            const versionsData = await versionsRes.json();
            setVersions(Array.isArray(versionsData) ? versionsData : versionsData.data || []);
          } catch (err) {
            console.error('Failed to fetch versions:', err);
          }
        }
      } catch (err) {
        console.error('Failed to fetch workspace:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [companyId, jobId]);

  const handleAddRecruiter = async (data: any) => {
    setSaving(true);
    try {
      const companyIdForCompany = workspace?.job ? companyId : null;
      if (editingRecruiter) {
        await recruiterApi.update(editingRecruiter.id, data);
      } else {
        await recruiterApi.create({ ...data, company_id: companyIdForCompany });
      }
      const workspaceRes = await companyApi.getJobWorkspace(companyId, jobId);
      const workspaceData = workspaceRes.data?.data || workspaceRes.data;
      setWorkspace(workspaceData);
      setEditingRecruiter(null);
      setShowAddRecruiter(false);
    } catch (err) {
      console.error('Error saving recruiter:', err);
      throw err;
    } finally {
      setSaving(false);
    }
  };

  const handleLinkRecruiter = async (recruiterId: number) => {
    setSaving(true);
    try {
      const outreachId = workspace?.outreaches[0]?.id;
      if (outreachId) {
        await recruiterApi.link({ outreach_id: outreachId, recruiter_id: recruiterId });
      }
      const workspaceRes = await companyApi.getJobWorkspace(companyId, jobId);
      const workspaceData = workspaceRes.data?.data || workspaceRes.data;
      setWorkspace(workspaceData);
      setShowLinkRecruiter(false);
    } catch (err) {
      console.error('Error linking recruiter:', err);
      throw err;
    } finally {
      setSaving(false);
    }
  };


  const handleEditRecruiter = async (recruiter: Recruiter) => {
    setEditingRecruiter(recruiter);
    setShowAddRecruiter(true);
  };


  const handleViewConversation = async (recruiter: Recruiter) => {
    setSelectedRecruiter(recruiter);
    setLoadingConversation(true);
    try {
      const outreachId = workspace?.outreaches[0]?.id;
      if (outreachId) {
        const res = await recruiterApi.getHistory(recruiter.id, outreachId);
        setConversationMessages(res.data?.data || res.data || []);
      }
      setShowConversation(true);
    } catch (err) {
      console.error('Error fetching conversation:', err);
      alert('Failed to load conversation');
    } finally {
      setLoadingConversation(false);
    }
  };

  const handleEditOutreach = () => {
    if (workspace?.outreaches[0]) {
      setEditingOutreachData({
        subject: workspace.outreaches[0].email_subject,
        body: workspace.outreaches[0].email_body
      });
      setShowEditOutreach(true);
    }
  };

  const handleSaveEditedOutreach = async () => {
    if (!editingOutreachData || !workspace?.outreaches[0]) return;
    setSaving(true);
    try {
      await fetch(`http://localhost:5000/api/outreach/history/${workspace.outreaches[0].id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${typeof window !== 'undefined' ? localStorage.getItem('coldreach_token') : ''}`
        },
        body: JSON.stringify({
          emailSubject: editingOutreachData.subject,
          emailBody: editingOutreachData.body
        })
      });
      const workspaceRes = await companyApi.getJobWorkspace(companyId, jobId);
      const workspaceData = workspaceRes.data?.data || workspaceRes.data;
      setWorkspace(workspaceData);

      // Fetch updated versions
      const versionsRes = await fetch(
        `http://localhost:5000/api/outreach/history/${workspace.outreaches[0].id}/versions`,
        {
          headers: {
            'Authorization': `Bearer ${typeof window !== 'undefined' ? localStorage.getItem('coldreach_token') : ''}`
          }
        }
      );
      const versionsData = await versionsRes.json();
      setVersions(Array.isArray(versionsData) ? versionsData : versionsData.data || []);

      setShowEditOutreach(false);
      setEditingOutreachData(null);
    } catch (err) {
      console.error('Error saving outreach:', err);
      alert('Failed to save outreach');
    } finally {
      setSaving(false);
    }
  };

  const handleRegenerateOutreach = async () => {
    if (!workspace?.outreaches[0]) return;
    setRegenerating(true);
    try {
      await fetch(`http://localhost:5000/api/outreach/regenerate/${workspace.outreaches[0].id}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${typeof window !== 'undefined' ? localStorage.getItem('coldreach_token') : ''}`
        },
        body: JSON.stringify({})
      });
      const workspaceRes = await companyApi.getJobWorkspace(companyId, jobId);
      const workspaceData = workspaceRes.data?.data || workspaceRes.data;
      setWorkspace(workspaceData);

      // Fetch updated versions
      const versionsRes = await fetch(
        `http://localhost:5000/api/outreach/history/${workspace.outreaches[0].id}/versions`,
        {
          headers: {
            'Authorization': `Bearer ${typeof window !== 'undefined' ? localStorage.getItem('coldreach_token') : ''}`
          }
        }
      );
      const versionsData = await versionsRes.json();
      setVersions(Array.isArray(versionsData) ? versionsData : versionsData.data || []);

      alert('Outreach regenerated successfully!');
    } catch (err) {
      console.error('Error regenerating outreach:', err);
      alert('Failed to regenerate outreach');
    } finally {
      setRegenerating(false);
    }
  };

  const handleSendToNewRecruiter = async (recruiterId: number) => {
    if (!workspace?.outreaches[0]) return;
    setSending(true);
    setSendingRecruiterId(recruiterId);
    try {
      await recruiterApi.link({
        outreach_id: workspace.outreaches[0].id,
        recruiter_id: recruiterId
      });

      // Show success state
      setSentRecruiterId(recruiterId);

      // Refresh workspace data
      const workspaceRes = await companyApi.getJobWorkspace(companyId, jobId);
      setWorkspace(workspaceRes.data?.data || workspaceRes.data);

      // Auto-close modal after 1.5 seconds
      setTimeout(() => {
        setShowSendToRecruiter(false);
        setSendingRecruiterId(null);
        setSentRecruiterId(null);
      }, 1500);
    } catch (err) {
      console.error('Error sending to recruiter:', err);
      setSendingRecruiterId(null);
      alert('Failed to send to recruiter');
    } finally {
      setSaving(false);
    }
  };

  const handleViewVersion = (version: OutreachVersion) => {
    setSelectedVersion(version);
    setEditingVersion(false);
    setShowVersionDetail(true);
  };

  const handleEditVersion = () => {
    setEditingVersion(true);
  };

  const handleSaveVersionEdit = async () => {
    if (!selectedVersion || !workspace?.outreaches[0]) return;
    setSaving(true);
    try {
      await fetch(`http://localhost:5000/api/outreach/history/${workspace.outreaches[0].id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${typeof window !== 'undefined' ? localStorage.getItem('coldreach_token') : ''}`
        },
        body: JSON.stringify({
          emailSubject: selectedVersion.email_subject,
          emailBody: selectedVersion.email_body
        })
      });
      const workspaceRes = await companyApi.getJobWorkspace(companyId, jobId);
      const workspaceData = workspaceRes.data?.data || workspaceRes.data;
      setWorkspace(workspaceData);

      // Fetch updated versions
      const versionsRes = await fetch(
        `http://localhost:5000/api/outreach/history/${workspace.outreaches[0].id}/versions`,
        {
          headers: {
            'Authorization': `Bearer ${typeof window !== 'undefined' ? localStorage.getItem('coldreach_token') : ''}`
          }
        }
      );
      const versionsData = await versionsRes.json();
      setVersions(Array.isArray(versionsData) ? versionsData : versionsData.data || []);

      setShowVersionDetail(false);
      setSelectedVersion(null);
      setEditingVersion(false);
      alert('Version updated and set as current!');
    } catch (err) {
      console.error('Error saving version:', err);
      alert('Failed to save version');
    } finally {
      setSaving(false);
    }
  };

  const handleRestoreVersion = async () => {
    if (!selectedVersion || !workspace?.outreaches[0]) return;
    setSaving(true);
    try {
      await fetch(
        `http://localhost:5000/api/outreach/history/${workspace.outreaches[0].id}/restore/${selectedVersion.id}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${typeof window !== 'undefined' ? localStorage.getItem('coldreach_token') : ''}`
          },
          body: JSON.stringify({})
        }
      );
      const workspaceRes = await companyApi.getJobWorkspace(companyId, jobId);
      const workspaceData = workspaceRes.data?.data || workspaceRes.data;
      setWorkspace(workspaceData);

      // Fetch updated versions
      const versionsRes = await fetch(
        `http://localhost:5000/api/outreach/history/${workspace.outreaches[0].id}/versions`,
        {
          headers: {
            'Authorization': `Bearer ${typeof window !== 'undefined' ? localStorage.getItem('coldreach_token') : ''}`
          }
        }
      );
      const versionsData = await versionsRes.json();
      setVersions(Array.isArray(versionsData) ? versionsData : versionsData.data || []);

      setShowVersionDetail(false);
      setSelectedVersion(null);
      alert('Version restored!');
    } catch (err) {
      console.error('Error restoring version:', err);
      alert('Failed to restore version');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!workspace) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-600 dark:text-slate-400">Job not found</p>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-8"
    >
      <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
        <Link href="/dashboard/history" className="hover:text-slate-900 dark:hover:text-white">
          History
        </Link>
        <span>/</span>
        <Link
          href={`/dashboard/history/company/${companyId}`}
          className="hover:text-slate-900 dark:hover:text-white"
        >
          {workspace.job.company_name}
        </Link>
        <span>/</span>
        <span className="text-slate-900 dark:text-white font-medium">{workspace.job.position}</span>
      </div>

      <section className="space-y-4">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-4 flex-1">
            <Link href={`/dashboard/history/company/${companyId}`}>
              <ArrowLeft size={20} className="text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white mt-1" />
            </Link>
            <div className="flex-1">
              <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
                {workspace.job.position}
              </h1>
              <p className="text-slate-600 dark:text-slate-400 mt-1">
                {workspace.job.location}
              </p>
            </div>
          </div>
        </div>

        {workspace.job.job_url && (
          <a
            href={workspace.job.job_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300"
          >
            <ExternalLink size={14} />
            View Job Posting
          </a>
        )}

        {(workspace.job.refined_description || workspace.job.raw_description) && (
          <div className="mt-6 space-y-3">
            <div className="space-y-2">
              {workspace.job.refined_description && (
                <div>
                  <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Refined Description
                  </h3>
                  <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded border border-blue-200 dark:border-blue-800 text-sm text-slate-600 dark:text-slate-400 whitespace-pre-wrap">
                    {workspace.job.refined_description}
                  </div>
                </div>
              )}
              {workspace.job.raw_description && (
                <div>
                  <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Raw Description
                  </h3>
                  <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-700 text-sm text-slate-600 dark:text-slate-400 max-h-48 overflow-y-auto whitespace-pre-wrap">
                    {workspace.job.raw_description}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      <section className="space-y-4 border-t border-slate-200 dark:border-slate-800 pt-8">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Outreach Versions</h2>
          {workspace.outreaches.length > 0 && (
            <div className="flex gap-2">
              <button
                onClick={handleEditOutreach}
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 disabled:opacity-50 text-slate-700 dark:text-slate-300 text-sm font-medium rounded transition-colors"
              >
                Edit Current
              </button>
              <button
                onClick={handleRegenerateOutreach}
                disabled={regenerating}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white text-sm font-medium rounded transition-colors"
              >
                {regenerating ? 'Regenerating...' : 'Regenerate'}
              </button>
              <button
                onClick={async () => {
                  try {
                    const res = await recruiterApi.list(companyId, workspace?.outreaches[0]?.id);
                    setAvailableRecruiters(res.data?.data || res.data || []);
                    setExpandedBodyPreview(false);
                    setShowSendToRecruiter(true);
                  } catch (err) {
                    console.error('Error fetching recruiters:', err);
                    alert('Failed to load recruiters');
                  }
                }}
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white text-sm font-medium rounded transition-colors"
              >
                Send to New Recruiter
              </button>
            </div>
          )}
        </div>
        {versions.length === 0 ? (
          <div className="p-8 bg-slate-50 dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-700 text-center">
            <p className="text-slate-600 dark:text-slate-400">No versions yet.</p>
          </div>
        ) : (
          <motion.div
            className="space-y-3"
            initial="hidden"
            animate="visible"
            variants={{
              hidden: { opacity: 0 },
              visible: {
                opacity: 1,
                transition: { staggerChildren: 0.05 }
              }
            }}
          >
            {versions.map((version) => (
              <motion.button
                key={version.id}
                variants={{ hidden: { opacity: 0, x: -16 }, visible: { opacity: 1, x: 0 } }}
                onClick={() => handleViewVersion(version)}
                className="w-full text-left p-4 bg-slate-50 dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-600 hover:shadow-md transition-all"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-xs font-semibold px-2 py-1 bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 rounded">
                        Version {version.version_number}
                      </span>
                      <span className="text-xs text-slate-600 dark:text-slate-400">
                        {new Date(version.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    {version.email_subject && (
                      <h3 className="font-medium text-slate-900 dark:text-white text-sm mb-1">
                        {version.email_subject}
                      </h3>
                    )}
                    {version.email_body && (
                      <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2">
                        {version.email_body}
                      </p>
                    )}
                  </div>
                  <span className="text-xs text-slate-500 dark:text-slate-400 ml-2 flex-shrink-0">
                    Click to view →
                  </span>
                </div>
              </motion.button>
            ))}
          </motion.div>
        )}
      </section>

      <section className="space-y-6 border-t border-slate-200 dark:border-slate-800 pt-8">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Recruiter Pipeline</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">
              {workspace.recruiters.length} recruiter{workspace.recruiters.length !== 1 ? 's' : ''} • {workspace.recruiters.filter(r => r.last_contacted).length} contacted
            </p>
          </div>
          <button
            onClick={() => {
              setEditingRecruiter(null);
              setShowAddRecruiter(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors shadow-sm"
          >
            <Plus size={18} />
            Add Recruiter
          </button>
        </div>

        {workspace.recruiters.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-10 bg-gradient-to-br from-blue-50 to-slate-50 dark:from-blue-950/20 dark:to-slate-900/20 rounded-xl border border-blue-200 dark:border-blue-800 text-center"
          >
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-900/30 mb-4">
              <Plus size={20} className="text-blue-600 dark:text-blue-400" />
            </div>
            <p className="text-slate-900 dark:text-slate-100 font-semibold mb-1">No recruiter contacts yet</p>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">Create or connect recruiter contacts to start your outreach campaign</p>
            <button
              onClick={() => {
                setEditingRecruiter(null);
                setShowAddRecruiter(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
            >
              <Plus size={16} />
              Add First Recruiter
            </button>
          </motion.div>
        ) : (
          <div className="space-y-8">
            {/* Sent & Active Recruiters */}
            {workspace.recruiters.filter(r => r.linked_to_this_job && r.last_contacted).length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 }}
                className="space-y-4"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-1 h-6 bg-emerald-500 rounded-full"></div>
                    <div>
                      <h3 className="font-bold text-slate-900 dark:text-white">Active Outreach</h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400">Email sent to these recruiters</p>
                    </div>
                  </div>
                  <span className="px-3 py-1 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 rounded-full text-xs font-semibold">
                    {workspace.recruiters.filter(r => r.linked_to_this_job && r.last_contacted).length} sent
                  </span>
                </div>

                <motion.div
                  className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
                  initial="hidden"
                  animate="visible"
                  variants={{
                    hidden: { opacity: 0 },
                    visible: {
                      opacity: 1,
                      transition: { staggerChildren: 0.04 }
                    }
                  }}
                >
                  {workspace.recruiters.filter(r => r.linked_to_this_job && r.last_contacted).map((recruiter) => (
                    <div key={recruiter.id} onClick={() => { setTemplateRecruiter(recruiter); setShowEmailTemplate(true); }} className="cursor-pointer">
                      <RecruiterCard
                        id={recruiter.id}
                        name={recruiter.name}
                        email={recruiter.email}
                        title={recruiter.title}
                        linkedin_url={recruiter.linkedin_url}
                        last_contacted={recruiter.last_contacted}
                        onEdit={() => handleEditRecruiter(recruiter)}
                      />
                    </div>
                  ))}
                </motion.div>
              </motion.div>
            )}

            {/* Pending - Linked but not contacted */}
            {workspace.recruiters.filter(r => r.linked_to_this_job && !r.last_contacted).length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="space-y-4"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-1 h-6 bg-amber-500 rounded-full"></div>
                    <div>
                      <h3 className="font-bold text-slate-900 dark:text-white">Pending Action</h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400">Ready to be contacted for this job</p>
                    </div>
                  </div>
                  <span className="px-3 py-1 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 rounded-full text-xs font-semibold">
                    {workspace.recruiters.filter(r => r.linked_to_this_job && !r.last_contacted).length} pending
                  </span>
                </div>

                <motion.div
                  className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
                  initial="hidden"
                  animate="visible"
                  variants={{
                    hidden: { opacity: 0 },
                    visible: {
                      opacity: 1,
                      transition: { staggerChildren: 0.04, delayChildren: 0.05 }
                    }
                  }}
                >
                  {workspace.recruiters.filter(r => r.linked_to_this_job && !r.last_contacted).map((recruiter) => (
                    <div key={recruiter.id} onClick={() => { setTemplateRecruiter(recruiter); setShowEmailTemplate(true); }} className="cursor-pointer">
                      <RecruiterCard
                        id={recruiter.id}
                        name={recruiter.name}
                        email={recruiter.email}
                        title={recruiter.title}
                        linkedin_url={recruiter.linkedin_url}
                        last_contacted={recruiter.last_contacted}
                        onEdit={() => handleEditRecruiter(recruiter)}
                      />
                    </div>
                  ))}
                </motion.div>
              </motion.div>
            )}

            {/* Available for this job */}
            {workspace.recruiters.filter(r => !r.linked_to_this_job).length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
                className="space-y-4"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-1 h-6 bg-slate-400 rounded-full"></div>
                    <div>
                      <h3 className="font-bold text-slate-900 dark:text-white">Available Pool</h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400">Company contacts, not yet used for this job</p>
                    </div>
                  </div>
                  <span className="px-3 py-1 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-full text-xs font-semibold">
                    {workspace.recruiters.filter(r => !r.linked_to_this_job).length} available
                  </span>
                </div>

                <motion.div
                  className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
                  initial="hidden"
                  animate="visible"
                  variants={{
                    hidden: { opacity: 0 },
                    visible: {
                      opacity: 1,
                      transition: { staggerChildren: 0.04, delayChildren: 0.1 }
                    }
                  }}
                >
                  {workspace.recruiters.filter(r => !r.linked_to_this_job).map((recruiter) => (
                    <div key={recruiter.id} onClick={() => { setTemplateRecruiter(recruiter); setShowEmailTemplate(true); }} className="cursor-pointer">
                      <RecruiterCard
                        id={recruiter.id}
                        name={recruiter.name}
                        email={recruiter.email}
                        title={recruiter.title}
                        linkedin_url={recruiter.linkedin_url}
                        last_contacted={recruiter.last_contacted}
                        onEdit={() => handleEditRecruiter(recruiter)}
                      />
                    </div>
                  ))}
                </motion.div>
              </motion.div>
            )}
          </div>
        )}
      </section>

      <section className="space-y-4 border-t border-slate-200 dark:border-slate-800 pt-8">
        <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Activity Timeline</h2>
        <OutreachTimeline events={workspace.events} />
      </section>

      <RecruiterModal
        isOpen={showAddRecruiter}
        onClose={() => {
          setShowAddRecruiter(false);
          setEditingRecruiter(null);
        }}
        onSubmit={handleAddRecruiter}
        initialData={editingRecruiter || undefined}
        isLoading={saving}
      />

      <AnimatePresence>
        {showVersionDetail && selectedVersion && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
            onClick={() => {
              setShowVersionDetail(false);
              setSelectedVersion(null);
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-slate-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto"
            >
              <div className="sticky top-0 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 p-4 flex items-center justify-between">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                  Version {selectedVersion.version_number}
                </h3>
                <button
                  onClick={() => {
                    setShowVersionDetail(false);
                    setSelectedVersion(null);
                  }}
                  className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded transition-colors"
                >
                  <X size={20} className="text-slate-600 dark:text-slate-400" />
                </button>
              </div>

              <div className="p-4 space-y-4">
                {!editingVersion ? (
                  <>
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                        Subject
                      </label>
                      <div className="p-3 bg-slate-100 dark:bg-slate-700 rounded text-sm text-slate-900 dark:text-white break-words">
                        {selectedVersion.email_subject}
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                        Body
                      </label>
                      <div className="p-3 bg-slate-100 dark:bg-slate-700 rounded text-sm text-slate-900 dark:text-white whitespace-pre-wrap break-words max-h-64 overflow-y-auto font-mono">
                        {selectedVersion.email_body}
                      </div>
                    </div>

                    <div className="text-xs text-slate-600 dark:text-slate-400">
                      Created: {new Date(selectedVersion.created_at).toLocaleString()}
                    </div>

                    <div className="flex gap-2 justify-end pt-4 border-t border-slate-200 dark:border-slate-700">
                      <button
                        onClick={() => setShowVersionDetail(false)}
                        className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded transition-colors"
                      >
                        Close
                      </button>
                      <button
                        onClick={handleRestoreVersion}
                        disabled={saving}
                        className="px-4 py-2 text-sm font-medium text-white bg-green-600 hover:bg-green-700 disabled:opacity-50 rounded transition-colors"
                      >
                        {saving ? 'Restoring...' : 'Restore This Version'}
                      </button>
                      <button
                        onClick={handleEditVersion}
                        className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded transition-colors"
                      >
                        Edit
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                        Subject
                      </label>
                      <input
                        type="text"
                        value={selectedVersion.email_subject}
                        onChange={(e) => setSelectedVersion({ ...selectedVersion, email_subject: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded dark:bg-slate-700 dark:text-white text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                        Body
                      </label>
                      <textarea
                        value={selectedVersion.email_body}
                        onChange={(e) => setSelectedVersion({ ...selectedVersion, email_body: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded dark:bg-slate-700 dark:text-white text-sm h-64 font-mono"
                      />
                    </div>

                    <div className="flex gap-2 justify-end pt-4 border-t border-slate-200 dark:border-slate-700">
                      <button
                        onClick={() => setEditingVersion(false)}
                        className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={handleSaveVersionEdit}
                        disabled={saving}
                        className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded transition-colors"
                      >
                        {saving ? 'Saving...' : 'Save & Set as Current'}
                      </button>
                    </div>
                  </>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showEditOutreach && editingOutreachData && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
            onClick={() => setShowEditOutreach(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-slate-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto"
            >
              <div className="sticky top-0 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 p-4 flex items-center justify-between">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                  Edit Outreach
                </h3>
                <button
                  onClick={() => setShowEditOutreach(false)}
                  className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded transition-colors"
                >
                  <X size={20} className="text-slate-600 dark:text-slate-400" />
                </button>
              </div>

              <div className="p-4 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                    Subject
                  </label>
                  <input
                    type="text"
                    value={editingOutreachData.subject}
                    onChange={(e) => setEditingOutreachData({ ...editingOutreachData, subject: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded dark:bg-slate-700 dark:text-white text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                    Body
                  </label>
                  <textarea
                    value={editingOutreachData.body}
                    onChange={(e) => setEditingOutreachData({ ...editingOutreachData, body: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded dark:bg-slate-700 dark:text-white text-sm h-64 font-mono"
                  />
                </div>

                <div className="flex gap-2 justify-end pt-4 border-t border-slate-200 dark:border-slate-700">
                  <button
                    onClick={() => setShowEditOutreach(false)}
                    className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSaveEditedOutreach}
                    disabled={saving}
                    className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded transition-colors"
                  >
                    {saving ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showSendToRecruiter && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
            onClick={() => setShowSendToRecruiter(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-slate-800 rounded-lg max-w-3xl w-full max-h-[90vh] overflow-y-auto"
            >
              <div className="sticky top-0 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 p-4 flex items-center justify-between">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                  Send to New Recruiter
                </h3>
                <button
                  onClick={() => setShowSendToRecruiter(false)}
                  className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded transition-colors"
                >
                  <X size={20} className="text-slate-600 dark:text-slate-400" />
                </button>
              </div>

              <div className="p-4 space-y-4">
                {workspace?.outreaches[0] && (
                  <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded p-4 space-y-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold px-2 py-1 bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 rounded">
                        Version {versions.length > 0 ? versions[0].version_number : 1}
                      </span>
                      <span className="text-xs text-slate-600 dark:text-slate-400">
                        Current version to be sent
                      </span>
                    </div>

                    <div>
                      <h4 className="text-sm font-semibold text-slate-900 dark:text-white mb-1">
                        Subject
                      </h4>
                      <p className="text-sm text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-700 p-2 rounded">
                        {workspace.outreaches[0].email_subject}
                      </p>
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                          Body {expandedBodyPreview ? '' : '(Preview)'}
                        </h4>
                        <button
                          onClick={() => setExpandedBodyPreview(!expandedBodyPreview)}
                          className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium"
                        >
                          {expandedBodyPreview ? 'Show less' : 'Show more'}
                        </button>
                      </div>
                      <p className={`text-sm text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-700 p-2 rounded whitespace-pre-wrap ${!expandedBodyPreview ? 'line-clamp-3' : 'max-h-96 overflow-y-auto'}`}>
                        {workspace.outreaches[0].email_body}
                      </p>
                    </div>
                  </div>
                )}

                <div>
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
                    Select a recruiter to send this to:
                  </p>
                  {availableRecruiters.length === 0 ? (
                    <div className="text-center py-8">
                      <p className="text-slate-600 dark:text-slate-400 text-sm">
                        No available recruiters. Add a recruiter first.
                      </p>
                    </div>
                  ) : (
                    <motion.div className="space-y-2 max-h-64 overflow-y-auto">
                      {availableRecruiters.map((recruiter) => (
                        <motion.button
                          key={recruiter.id}
                          onClick={() => handleSendToNewRecruiter(recruiter.id)}
                          disabled={saving}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          className={`w-full text-left p-4 rounded border transition-all ${
                            sentRecruiterId === recruiter.id
                              ? 'bg-green-50 dark:bg-green-900/20 border-green-300 dark:border-green-700'
                              : 'hover:bg-slate-100 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700'
                          } ${saving && sendingRecruiterId !== recruiter.id ? 'opacity-50' : ''}`}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex-1">
                              <div className="font-medium text-slate-900 dark:text-white">{recruiter.name}</div>
                              <div className="text-sm text-slate-600 dark:text-slate-400">{recruiter.email}</div>
                            </div>
                            {sendingRecruiterId === recruiter.id && (
                              <Loader size={18} className="text-blue-600 animate-spin flex-shrink-0" />
                            )}
                            {sentRecruiterId === recruiter.id && (
                              <CheckCircle size={18} className="text-green-600 flex-shrink-0" />
                            )}
                          </div>
                        </motion.button>
                      ))}
                    </motion.div>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showConversation && selectedRecruiter && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
            onClick={() => setShowConversation(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-slate-800 rounded-lg max-w-2xl w-full max-h-[80vh] overflow-y-auto"
            >
              <div className="sticky top-0 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 p-4 flex items-center justify-between">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                  Conversation with {selectedRecruiter.name}
                </h3>
                <button
                  onClick={() => setShowConversation(false)}
                  className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded transition-colors"
                >
                  <X size={20} className="text-slate-600 dark:text-slate-400" />
                </button>
              </div>

              <div className="p-4 space-y-4">
                {loadingConversation ? (
                  <div className="flex justify-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                  </div>
                ) : conversationMessages.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-slate-600 dark:text-slate-400">No messages yet</p>
                  </div>
                ) : (
                  conversationMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`p-3 rounded ${
                        msg.direction === 'outgoing'
                          ? 'bg-blue-50 dark:bg-blue-900/20 ml-12'
                          : 'bg-slate-100 dark:bg-slate-700 mr-12'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                          {msg.direction === 'outgoing' ? 'You sent' : 'Received'}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-500">
                          {new Date(msg.sent_at).toLocaleString()}
                        </span>
                      </div>
                      {msg.subject && (
                        <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                          Subject: {msg.subject}
                        </p>
                      )}
                      <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap break-words">
                        {msg.body}
                      </p>
                      {msg.version_number > 0 && (
                        <span className="text-xs text-slate-500 dark:text-slate-500 mt-2 block">
                          Version {msg.version_number}
                        </span>
                      )}
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showEmailTemplate && templateRecruiter && workspace?.outreaches[0] && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
            onClick={() => {
              setShowEmailTemplate(false);
              setTemplateRecruiter(null);
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-slate-800 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
            >
              <div className="sticky top-0 bg-gradient-to-r from-blue-50 to-slate-50 dark:from-blue-950/20 dark:to-slate-900/20 border-b border-slate-200 dark:border-slate-700 p-6">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex-1">
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-1">
                      Email Template
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      {templateRecruiter.last_contacted
                        ? `Sent to ${templateRecruiter.name}`
                        : `Ready to send to ${templateRecruiter.name}`}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setShowEmailTemplate(false);
                      setTemplateRecruiter(null);
                    }}
                    className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
                  >
                    <X size={20} className="text-slate-600 dark:text-slate-400" />
                  </button>
                </div>
              </div>

              <div className="p-6 space-y-6">
                {/* Recipient Info */}
                <div className="bg-slate-50 dark:bg-slate-700/30 rounded-lg p-4 border border-slate-200 dark:border-slate-700">
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase mb-2">Recipient</p>
                  <p className="text-sm font-medium text-slate-900 dark:text-white">{templateRecruiter.name}</p>
                  {templateRecruiter.email && (
                    <p className="text-sm text-blue-600 dark:text-blue-400 mt-1">{templateRecruiter.email}</p>
                  )}
                </div>

                {/* Subject */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-2">
                    Subject
                  </label>
                  <div className="p-4 bg-slate-100 dark:bg-slate-700 rounded-lg border border-slate-200 dark:border-slate-600">
                    <p className="text-sm text-slate-900 dark:text-white font-medium">
                      {workspace.outreaches[0].email_subject}
                    </p>
                  </div>
                </div>

                {/* Body */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-2">
                    Message
                  </label>
                  <div className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-lg border border-slate-200 dark:border-slate-700 max-h-64 overflow-y-auto">
                    <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap font-mono">
                      {workspace.outreaches[0].email_body}
                    </p>
                  </div>
                </div>

                {/* Status Badge */}
                <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-700">
                  <div>
                    {templateRecruiter.last_contacted ? (
                      <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-50 dark:bg-emerald-900/20 rounded-full border border-emerald-200 dark:border-emerald-800 w-fit">
                        <CheckCircle2 size={14} className="text-emerald-600 dark:text-emerald-400" />
                        <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                          Email sent on {new Date(templateRecruiter.last_contacted).toLocaleDateString()}
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 px-3 py-1.5 bg-amber-50 dark:bg-amber-900/20 rounded-full border border-amber-200 dark:border-amber-800 w-fit">
                        <Clock size={14} className="text-amber-600 dark:text-amber-400" />
                        <span className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                          Ready to send
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setShowEmailTemplate(false);
                        setTemplateRecruiter(null);
                      }}
                      className="px-4 py-2 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 text-sm font-medium rounded-lg transition-colors"
                    >
                      Close
                    </button>
                    {!templateRecruiter.last_contacted && (
                      <button
                        onClick={() => {
                          setShowEmailTemplate(false);
                          setTemplateRecruiter(null);
                          // Open send to recruiter modal with this recruiter selected
                          if (workspace?.outreaches[0]) {
                            // Trigger send directly
                            handleSendToNewRecruiter(templateRecruiter.id);
                          }
                        }}
                        className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded-lg transition-colors"
                      >
                        Send Email
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
