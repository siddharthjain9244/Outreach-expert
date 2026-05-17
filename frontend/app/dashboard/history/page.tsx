'use client';

import { useEffect, useState } from 'react';
import { outreachApi } from '@/lib/api';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowLeft, Trash2 } from 'lucide-react';

interface OutreachRecord {
  id: number;
  company_name: string;
  role: string;
  email_subject: string;
  created_at: string;
}

export default function HistoryPage() {
  const [history, setHistory] = useState<OutreachRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<number | null>(null);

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
    if (!confirm(`Delete outreach for ${companyName}? This cannot be undone.`)) return;

    setDeleting(id);
    try {
      await outreachApi.delete(id);
      setHistory(history.filter(r => r.id !== id));
    } catch (err) {
      console.error('Error deleting:', err);
    } finally {
      setDeleting(null);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <div className="flex items-center gap-4">
        <Link
          href="/dashboard"
          className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
        >
          <ArrowLeft size={20} className="text-slate-600 dark:text-slate-400" />
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Outreach History</h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">All your generated emails</p>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      ) : history.length === 0 ? (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-12 text-center">
          <p className="text-4xl mb-4">📭</p>
          <h3 className="font-semibold text-slate-900 dark:text-white mb-2">No outreach history</h3>
          <Link
            href="/dashboard/generate"
            className="inline-block mt-4 px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 text-white font-bold rounded-lg hover:shadow-lg transition-all"
          >
            Generate Your First Email
          </Link>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
          <table className="w-full">
            <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-slate-900 dark:text-white">Company</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-slate-900 dark:text-white">Role</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-slate-900 dark:text-white">Subject</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-slate-900 dark:text-white">Date</th>
                <th className="px-6 py-3 text-right text-sm font-semibold text-slate-900 dark:text-white">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
              {history.map((record) => (
                <tr key={record.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                  <td className="px-6 py-4 text-sm font-medium text-slate-900 dark:text-white">
                    {record.company_name}
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-400">
                    {record.role}
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-400 truncate">
                    {record.email_subject}
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-400">
                    {new Date(record.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 text-right space-x-2">
                    <Link
                      href={`/dashboard/generate?id=${record.id}`}
                      className="inline-text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium text-sm"
                    >
                      View
                    </Link>
                    <button
                      onClick={() => handleDelete(record.id, record.company_name)}
                      disabled={deleting === record.id}
                      className="inline-text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 font-medium text-sm disabled:opacity-50 ml-2"
                    >
                      <Trash2 size={16} className="inline" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </motion.div>
  );
}
