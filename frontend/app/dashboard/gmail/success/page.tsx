'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { gmailApi } from '@/lib/api';

interface GmailStatus {
  connected: boolean;
  gmailEmail?: string;
  accessTokenExpiresAt?: string;
  refreshTokenExpiresAt?: string;
  hasCredentials: boolean;
}

export default function GmailSuccessPage() {
  const [status, setStatus] = useState<GmailStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchStatus = async () => {
      try {
        setLoading(true);
        const response = await gmailApi.getStatus();
        setStatus(response.data);
      } catch (err: any) {
        setError(err.response?.data?.error || 'Failed to fetch Gmail status');
        setStatus(null);
      } finally {
        setLoading(false);
      }
    };

    fetchStatus();
  }, []);

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A';
    try {
      const date = new Date(dateString);
      const now = new Date();
      const diff = date.getTime() - now.getTime();
      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

      if (hours > 0) {
        return `in ${hours}h ${minutes}m`;
      } else if (minutes > 0) {
        return `in ${minutes}m`;
      } else {
        return 'Expired';
      }
    } catch {
      return dateString;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center px-4 py-8">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-2xl"
      >
        {loading ? (
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-cyan-500 border-t-transparent" />
            <p className="text-slate-300 mt-4">Loading your Gmail status...</p>
          </div>
        ) : error || !status?.connected ? (
          <div className="backdrop-blur-xl bg-red-500/10 border border-red-500/30 rounded-2xl p-8 text-center">
            <h2 className="text-2xl font-bold text-red-400 mb-2">Connection Failed</h2>
            <p className="text-red-300 mb-6">
              {error || 'Gmail is not connected. Please try again.'}
            </p>
            <Link
              href="/dashboard/gmail"
              className="inline-block px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600
                         text-white font-bold rounded-lg hover:shadow-lg transition-all"
            >
              ← Back to Setup
            </Link>
          </div>
        ) : (
          <>
            {/* Checkmark Animation */}
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: 'spring', stiffness: 100 }}
              className="text-center mb-8"
            >
              <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-gradient-to-br from-emerald-400 to-cyan-400 mb-6">
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.4, type: 'spring' }}
                  className="text-5xl"
                >
                  ✅
                </motion.span>
              </div>

              <motion.h1
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="text-4xl font-bold bg-gradient-to-r from-cyan-400 to-emerald-400
                           bg-clip-text text-transparent mb-2"
              >
                Gmail Connected!
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="text-xl text-cyan-300 font-semibold"
              >
                {status.gmailEmail}
              </motion.p>
            </motion.div>

            {/* Token Status Cards */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8"
            >
              {/* Access Token */}
              <div className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-xl p-6
                            hover:bg-white/10 transition-all">
                <p className="text-slate-400 text-sm font-medium mb-2">Access Token Expires</p>
                <p className="text-emerald-400 text-lg font-bold">
                  {formatDate(status.accessTokenExpiresAt)}
                </p>
              </div>

              {/* Refresh Token */}
              <div className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-xl p-6
                            hover:bg-white/10 transition-all">
                <p className="text-slate-400 text-sm font-medium mb-2">Session Valid For</p>
                <p className="text-cyan-400 text-lg font-bold">
                  {formatDate(status.refreshTokenExpiresAt)}
                </p>
              </div>
            </motion.div>

            {/* Info Box */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-xl p-6 mb-8"
            >
              <p className="text-slate-300 text-sm leading-relaxed">
                You can now send cold emails directly from ColdReach. Your Gmail account is
                securely connected and tokens will be automatically refreshed. You'll be notified
                when your session needs to be renewed.
              </p>
            </motion.div>

            {/* Action Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 }}
              className="grid grid-cols-1 md:grid-cols-2 gap-4"
            >
              <Link
                href="/dashboard"
                className="px-6 py-4 bg-gradient-to-r from-slate-700 to-slate-600
                           text-white font-bold rounded-lg hover:shadow-lg transition-all
                           text-center"
              >
                ← Go to Dashboard
              </Link>

              <Link
                href="/dashboard/generate"
                className="px-6 py-4 bg-gradient-to-r from-blue-600 to-cyan-600
                           text-white font-bold rounded-lg hover:shadow-lg transition-all
                           text-center"
              >
                Generate Email Now →
              </Link>
            </motion.div>
          </>
        )}
      </motion.div>
    </div>
  );
}
