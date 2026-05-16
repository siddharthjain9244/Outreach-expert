'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { resumeApi } from '@/lib/api';

interface UserProfile {
  id: number;
  name: string;
  targetRole: string;
  resumeUrl?: string;
  signedUrl?: string;
}

export default function ProfilePage() {
  const params = useParams();
  const userId = params.userId as string;
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);
        const { data } = await resumeApi.viewResume(parseInt(userId));
        setProfile(data.user);
      } catch (err: any) {
        setError(err.response?.data?.error || 'Failed to load profile');
        console.error('Error fetching profile:', err);
      } finally {
        setLoading(false);
      }
    };

    if (userId) {
      fetchProfile();
    }
  }, [userId]);

  const handleDownload = () => {
    if (profile?.signedUrl) {
      window.open(profile.signedUrl, '_blank');
    }
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 dark:from-slate-950 dark:to-slate-900 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-200 dark:border-slate-700 border-t-blue-600 mx-auto mb-4"></div>
            <p className="text-slate-600 dark:text-slate-400">Loading profile...</p>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  if (error || !profile) {
    return (
      <>
        <Navbar />
        <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 dark:from-slate-950 dark:to-slate-900 flex items-center justify-center px-4">
          <div className="text-center max-w-md">
            <div className="text-5xl mb-4">😕</div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white mb-2">Profile Not Found</h1>
            <p className="text-slate-600 dark:text-slate-400 mb-6">{error || 'The profile you are looking for does not exist.'}</p>
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 text-white font-bold rounded-lg hover:shadow-lg transition-all"
            >
              <span>← Back Home</span>
            </Link>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-cyan-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 py-12 px-4 sm:px-6 lg:px-8">
        {/* Decorative elements */}
        <div className="absolute top-0 left-0 w-96 h-96 bg-blue-500 rounded-full mix-blend-multiply filter blur-3xl opacity-10 animate-pulse"></div>
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-cyan-500 rounded-full mix-blend-multiply filter blur-3xl opacity-10 animate-pulse"></div>

        <div className="relative max-w-2xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12">
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-semibold mb-6 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Back to Home
            </Link>
            <div className="inline-block w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center mb-4 shadow-lg">
              <span className="text-3xl">👤</span>
            </div>
            <h1 className="text-4xl font-black bg-gradient-to-r from-blue-600 to-cyan-600 dark:from-blue-400 dark:to-cyan-400 bg-clip-text text-transparent mb-2">
              {profile.name}
            </h1>
            <p className="text-xl text-slate-600 dark:text-slate-400 font-semibold">{profile.targetRole}</p>
          </div>

          {/* Resume Card */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl p-8 border border-slate-200 dark:border-slate-700">
            <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-6 flex items-center gap-2">
              <span>📄</span> Resume
            </h2>

            {profile.resumeUrl ? (
              <div className="space-y-6">
                <div className="bg-gradient-to-br from-slate-50 to-blue-50 dark:from-slate-700 dark:to-slate-600 rounded-lg p-6 border border-slate-200 dark:border-slate-600">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center flex-shrink-0">
                        <span className="text-white text-xl">📄</span>
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">Resume Available</p>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">Stored securely in cloud storage</p>
                      </div>
                    </div>
                    <div className="text-3xl">✓</div>
                  </div>
                </div>

                <button
                  onClick={handleDownload}
                  disabled={!profile.signedUrl}
                  className="w-full px-6 py-4 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 disabled:opacity-50 text-white font-bold rounded-lg transition-all flex items-center justify-center gap-2 text-lg shadow-lg hover:shadow-blue-500/30"
                >
                  <span>⬇️</span>
                  <span>Download Resume</span>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                </button>

                <div className="bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                  <p className="text-sm text-blue-900 dark:text-blue-300 flex items-start gap-2">
                    <span className="text-lg flex-shrink-0">ℹ️</span>
                    <span>The download link is temporary and will expire in 1 hour for security reasons.</span>
                  </p>
                </div>
              </div>
            ) : (
              <div className="bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-700 dark:to-slate-600 rounded-lg p-12 text-center border-2 border-dashed border-slate-300 dark:border-slate-600">
                <div className="text-4xl mb-3">📋</div>
                <p className="text-slate-600 dark:text-slate-400 font-medium">No resume available</p>
                <p className="text-sm text-slate-500 dark:text-slate-500 mt-2">This user has not uploaded a resume yet.</p>
              </div>
            )}
          </div>

          {/* Footer Info */}
          <div className="mt-8 text-center">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              👤 Viewing profile of <span className="font-semibold text-slate-900 dark:text-white">{profile.name}</span>
            </p>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}
