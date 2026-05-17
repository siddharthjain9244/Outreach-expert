'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '@/context/AuthContext';
import { outreachApi, gmailApi, resumeApi } from '@/lib/api';
import { Send, CheckCircle2, AlertCircle } from 'lucide-react';
import ResumeCard from '@/components/ResumeCard';

interface OutreachRecord {
  id: number;
  company_name: string;
  role: string;
  email_subject: string;
  created_at: string;
}

interface GmailStatus {
  connected: boolean;
  gmailEmail?: string;
}

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

export default function DashboardPage() {
  const { user } = useAuth();
  const [history, setHistory] = useState<OutreachRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [gmailStatus, setGmailStatus] = useState<GmailStatus | null>(null);
  const [resumeUrl, setResumeUrl] = useState<string | null>(null);
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<number | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // Fetch outreach history
        try {
          const historyRes = await outreachApi.getHistory();
          setHistory(historyRes.data || []);
        } catch (err) {
          console.error('Failed to fetch history:', err);
        }

        // Fetch gmail status
        try {
          const gmailRes = await gmailApi.getStatus();
          setGmailStatus(gmailRes.data || null);
        } catch (err) {
          console.error('Failed to fetch Gmail status:', err);
        }

        // Fetch resume with signed URL - CORRECT API RESPONSE FORMAT
        try {
          const resumeRes = await resumeApi.getMyResume();
          console.log('Resume response:', resumeRes.data);
          if (resumeRes.data?.user?.resumeUrl) {
            setResumeUrl(resumeRes.data.user.resumeUrl);
            setSignedUrl(resumeRes.data.user.signedUrl);
          }
        } catch (err) {
          console.error('Failed to fetch resume:', err);
        }
      } catch (err) {
        console.error('Error fetching dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleDeleteGmail = async () => {
    if (!confirm('Disconnect Gmail? This will revoke access to your Gmail account.')) return;
    setDeleting(-1);
    try {
      await gmailApi.deleteIntegration();
      setGmailStatus(null);
    } catch (err) {
      console.error('Error disconnecting Gmail:', err);
    } finally {
      setDeleting(null);
    }
  };

  const recentRecords = history.slice(0, 5);

  return (
    <motion.div
      className="space-y-8"
      variants={containerVariants}
      initial="hidden"
      animate="show"
    >
      {/* Welcome Hero with User Greeting */}
      <motion.section variants={itemVariants} className="py-4">
        <h1 className="text-5xl font-bold text-slate-900 dark:text-white mb-2">
          Hi {user?.name || 'there'}
        </h1>
        <p className="text-lg text-slate-600 dark:text-slate-400 mb-6">
          Generate personalized cold emails and connect with your next opportunity.
        </p>
      </motion.section>

      {/* Engagement Stats */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6">
          <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Total Emails Sent</p>
          <p className="text-4xl font-bold text-slate-900 dark:text-white mt-2">{history.length}</p>
        </div>
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6">
          <p className="text-sm font-medium text-slate-600 dark:text-slate-400">This Week</p>
          <p className="text-4xl font-bold text-slate-900 dark:text-white mt-2">
            {history.filter(r => {
              const date = new Date(r.created_at);
              const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
              return date > weekAgo;
            }).length}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6">
          <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Companies Targeted</p>
          <p className="text-4xl font-bold text-slate-900 dark:text-white mt-2">
            {new Set(history.map(r => r.company_name)).size}
          </p>
        </div>
      </motion.div>

      {/* Resume & Gmail Setup */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Resume Card with Download/Upload/Delete */}
        <motion.div variants={itemVariants}>
          <ResumeCard
            resumeUrl={resumeUrl || undefined}
            signedUrl={signedUrl || undefined}
            onResumeUpdated={() => window.location.reload()}
          />
        </motion.div>

        {/* Gmail Integration Card */}
        {gmailStatus !== undefined && (
          <motion.div variants={itemVariants} className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-lg p-6">
            <h3 className="text-2xl font-black text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <span>📧</span> Gmail Integration
            </h3>
            <div className="bg-gradient-to-br from-slate-50 to-blue-50 dark:from-slate-700 dark:to-slate-600 rounded-lg p-4 border border-slate-200 dark:border-slate-600 mb-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3 flex-1">
                  <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center text-white">📧</div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {gmailStatus?.connected ? 'Gmail Connected' : 'Gmail Not Connected'}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                      {gmailStatus?.connected ? `Connected as ${gmailStatus.gmailEmail}` : 'Connect to send emails directly'}
                    </p>
                  </div>
                </div>
                {gmailStatus?.connected ? (
                  <CheckCircle2 size={24} className="text-emerald-500 flex-shrink-0" />
                ) : (
                  <AlertCircle size={24} className="text-amber-500 flex-shrink-0" />
                )}
              </div>
            </div>
            <div className="flex gap-2">
              <Link
                href="/dashboard/gmail"
                className="flex-1 px-4 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white font-bold rounded-lg transition-all text-center"
              >
                {gmailStatus?.connected ? 'Manage' : 'Connect'}
              </Link>
              {gmailStatus?.connected && (
                <button
                  onClick={handleDeleteGmail}
                  disabled={deleting === -1}
                  className="px-4 py-2 bg-red-100 dark:bg-red-900/30 hover:bg-red-200 dark:hover:bg-red-900/50 disabled:opacity-50 text-red-700 dark:text-red-400 font-bold rounded-lg transition-all"
                >
                  🗑️
                </button>
              )}
            </div>
          </motion.div>
        )}
      </div>

      {/* Recent Outreach Activity */}
      <motion.section variants={itemVariants}>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Recent Outreach</h2>
          {history.length > 5 && (
            <Link href="/dashboard/history" className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium">
              View all →
            </Link>
          )}
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : history.length === 0 ? (
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-12 text-center">
            <p className="text-5xl mb-4">📭</p>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">No outreach yet</h3>
            <p className="text-slate-600 dark:text-slate-400 mb-6">Start by generating your first personalized cold email</p>
            <Link
              href="/dashboard/generate"
              className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 text-white font-bold rounded-lg hover:shadow-lg transition-all"
            >
              <Send size={18} />
              Generate Outreach
            </Link>
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden shadow-sm">
            <table className="w-full">
              <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-900 dark:text-white">Company</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-900 dark:text-white">Role</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-900 dark:text-white">Date</th>
                  <th className="px-6 py-4 text-right text-sm font-semibold text-slate-900 dark:text-white">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                {recentRecords.map((record) => (
                  <tr key={record.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                    <td className="px-6 py-4 text-sm font-semibold text-slate-900 dark:text-white">{record.company_name}</td>
                    <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-400">{record.role}</td>
                    <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-400">{new Date(record.created_at).toLocaleDateString()}</td>
                    <td className="px-6 py-4 text-right">
                      <Link href={`/dashboard/generate?id=${record.id}`} className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-semibold text-sm">
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </motion.section>
    </motion.div>
  );
}
