'use client';

import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useEffect, useState } from 'react';
import { outreachApi } from '@/lib/api';
import ProfileCard from '@/components/ProfileCard';

interface OutreachRecord {
  id: number;
  company_name: string;
  role: string;
  email_subject: string;
  created_at: string;
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [history, setHistory] = useState<OutreachRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<number | null>(null);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const { data } = await outreachApi.getHistory();
        setHistory(data);
      } catch (err) {
        console.error('Failed to fetch history:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, []);

  const handleDelete = async (id: number, companyName: string) => {
    if (!confirm(`Are you sure you want to delete the outreach record for ${companyName}? This action cannot be undone.`)) {
      return;
    }

    setDeleting(id);
    setDeleteError('');

    try {
      await outreachApi.delete(id);
      // Remove from list
      setHistory(history.filter(record => record.id !== id));
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || 'Failed to delete outreach record';
      setDeleteError(errorMsg);
      console.error('Error deleting outreach:', err);
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="space-y-8">
        {/* Welcome Section */}
        <div className="relative bg-gradient-to-r from-blue-600 via-cyan-600 to-blue-600 dark:from-blue-900 dark:via-cyan-900 dark:to-blue-900 rounded-2xl shadow-2xl p-8 overflow-hidden">
          {/* Decorative elements */}
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-white rounded-full mix-blend-multiply filter blur-3xl opacity-10"></div>
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-cyan-400 rounded-full mix-blend-multiply filter blur-3xl opacity-10"></div>

          <div className="relative z-10">
            <h1 className="text-4xl font-black text-white mb-2">
              ✨ Welcome back, {user?.name || 'User'}!
            </h1>
            <p className="text-blue-100 text-lg mb-8 max-w-2xl">
              You're all set to generate personalized cold emails that actually get responses. Let's land you an interview!
            </p>
            <Link
              href="/dashboard/generate"
              className="inline-flex items-center gap-2 px-8 py-4 bg-white text-blue-600 font-bold rounded-lg hover:shadow-2xl hover:shadow-white/20 transition-all duration-300 hover:scale-105"
            >
              <span>✨ Generate Email Now</span>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </Link>
          </div>
        </div>

        {/* Profile Section */}
        <ProfileCard />

        {/* Outreach History */}
        <div>
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-3xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                <span>📧</span> Your Outreach History
              </h2>
              <p className="text-slate-600 dark:text-slate-400 mt-1">View and manage all your generated emails</p>
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center items-center h-40">
              <div className="space-y-3 text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-200 dark:border-slate-700 border-t-blue-600 mx-auto"></div>
                <p className="text-slate-600 dark:text-slate-400">Loading your emails...</p>
              </div>
            </div>
          ) : history.length === 0 ? (
            <div className="bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-slate-800 dark:to-slate-700 rounded-2xl border-2 border-dashed border-blue-200 dark:border-slate-600 p-12 text-center">
              <div className="text-5xl mb-4">🚀</div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">No emails yet!</h3>
              <p className="text-slate-600 dark:text-slate-400 mb-6 max-w-md mx-auto">
                Start generating your first personalized cold email to recruiters. It takes less than 2 minutes!
              </p>
              <Link
                href="/dashboard/generate"
                className="inline-flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 text-white font-bold rounded-lg hover:shadow-lg transition-all"
              >
                <span>✨ Generate Your First Email</span>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {deleteError && (
                <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg p-4">
                  <p className="text-red-800 dark:text-red-300 text-sm font-semibold">{deleteError}</p>
                </div>
              )}
              <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-700">
                <table className="w-full">
                  <thead className="bg-gradient-to-r from-slate-100 to-slate-50 dark:from-slate-700 dark:to-slate-600 border-b-2 border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="px-6 py-4 text-left text-sm font-bold text-slate-900 dark:text-white">🏢 Company</th>
                      <th className="px-6 py-4 text-left text-sm font-bold text-slate-900 dark:text-white">💼 Role</th>
                      <th className="px-6 py-4 text-left text-sm font-bold text-slate-900 dark:text-white">📧 Subject</th>
                      <th className="px-6 py-4 text-left text-sm font-bold text-slate-900 dark:text-white">📅 Date</th>
                      <th className="px-6 py-4 text-center text-sm font-bold text-slate-900 dark:text-white">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                    {history.map((record, idx) => (
                      <tr
                        key={record.id}
                        className="hover:bg-gradient-to-r hover:from-blue-50 hover:to-cyan-50 dark:hover:from-slate-700 dark:hover:to-slate-700 transition-colors duration-200 border-b border-slate-100 dark:border-slate-700"
                      >
                        <td className="px-6 py-4 text-sm font-semibold text-slate-900 dark:text-white">{record.company_name}</td>
                        <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-400">{record.role}</td>
                        <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-400 truncate max-w-xs">{record.email_subject}</td>
                        <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-400">
                          {new Date(record.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <Link
                              href={`/dashboard/generate?id=${record.id}`}
                              className="inline-flex items-center gap-1 px-3 py-1 bg-gradient-to-r from-blue-500 to-cyan-500 text-white text-xs font-bold rounded-lg hover:shadow-lg transition-all"
                            >
                              👁️ View
                            </Link>
                            <button
                              onClick={() => handleDelete(record.id, record.company_name)}
                              disabled={deleting === record.id}
                              className={`inline-flex items-center gap-1 px-3 py-1 text-white text-xs font-bold rounded-lg transition-all ${
                                deleting === record.id
                                  ? 'bg-slate-400 cursor-not-allowed'
                                  : 'bg-gradient-to-r from-red-500 to-pink-500 hover:shadow-lg hover:shadow-red-500/30'
                              }`}
                            >
                              {deleting === record.id ? (
                                <>
                                  <div className="animate-spin rounded-full h-3 w-3 border-2 border-white border-t-transparent"></div>
                                  Deleting...
                                </>
                              ) : (
                                <>🗑️ Delete</>
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
