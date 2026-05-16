'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { resumeApi, authApi } from '@/lib/api';
import { motion } from 'framer-motion';
import ProgressStepper from '@/components/onboarding/ProgressStepper';

interface ResumeData {
  yearsOfExperience: string;
  skills: string[];
  jobHistory: any[];
  links: Record<string, string>;
}

export default function CompletePage() {
  const router = useRouter();
  const { user, loading: authLoading, refreshUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<ResumeData | null>(null);
  const [isCompleting, setIsCompleting] = useState(false);
  const [completeError, setCompleteError] = useState('');

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
      return;
    }

    if (user?.onboarding_completed) {
      router.push('/dashboard');
      return;
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!user) return;

    const fetchProfile = async () => {
      try {
        setLoading(true);
        const { data: profileData } = await resumeApi.getProfile();
        setData(profileData);
      } catch (err: any) {
        console.error('Failed to load profile:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [user]);

  const handleStartOutreach = async () => {
    try {
      setIsCompleting(true);
      setCompleteError('');
      await authApi.completeOnboarding();
      await refreshUser();
      router.push('/dashboard/generate');
    } catch (err: any) {
      console.error('Failed to complete onboarding:', err);
      setCompleteError(err.response?.data?.error || 'Failed to complete onboarding. Please try again.');
      setIsCompleting(false);
    }
  };

  const handleDashboard = async () => {
    try {
      setIsCompleting(true);
      setCompleteError('');
      await authApi.completeOnboarding();
      await refreshUser();
      router.push('/dashboard');
    } catch (err: any) {
      console.error('Failed to complete onboarding:', err);
      setCompleteError(err.response?.data?.error || 'Failed to complete onboarding. Please try again.');
      setIsCompleting(false);
    }
  };

  if (authLoading || loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-cyan-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-500 border-t-transparent"></div>
      </div>
    );
  }

  const companies = data?.jobHistory ? [...new Set(data.jobHistory.map((j: any) => j.company))] : [];
  const skillsCount = data?.skills?.length || 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-cyan-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      {/* Decorative elements */}
      <div className="fixed top-0 left-0 w-96 h-96 bg-blue-500 rounded-full mix-blend-multiply filter blur-3xl opacity-10 animate-pulse"></div>
      <div className="fixed bottom-0 right-0 w-96 h-96 bg-cyan-500 rounded-full mix-blend-multiply filter blur-3xl opacity-10 animation-delay-2000"></div>

      {/* Confetti animation */}
      <div className="fixed inset-0 pointer-events-none">
        {[...Array(30)].map((_, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 1, y: -100, x: Math.random() * window.innerWidth }}
            animate={{ opacity: 0, y: window.innerHeight }}
            transition={{ duration: 3 + Math.random() * 2, delay: i * 0.1 }}
            className="fixed w-2 h-2 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full"
          />
        ))}
      </div>

      <div className="relative z-10 py-12 px-4 sm:px-6 lg:px-8">
        {/* Progress stepper */}
        <ProgressStepper currentStep={4} />

        {/* Main content */}
        <div className="mt-12 max-w-3xl mx-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl p-8 border border-slate-200 dark:border-slate-700"
          >
            {/* Success header */}
            <div className="text-center space-y-4 mb-8">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 200, damping: 15 }}
                className="inline-block text-6xl"
              >
                ✨
              </motion.div>

              <div>
                <h1 className="text-4xl font-black bg-gradient-to-r from-blue-600 to-cyan-600 dark:from-blue-400 dark:to-cyan-400 bg-clip-text text-transparent">
                  Your Profile is Ready!
                </h1>
                <p className="text-xl text-slate-600 dark:text-slate-400 mt-2">
                  Time to generate your first cold email outreach
                </p>
              </div>
            </div>

            {/* Stats summary */}
            {data && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8 p-6 bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-slate-700/50 dark:to-slate-700/50 rounded-xl border border-blue-200 dark:border-slate-600"
              >
                <div className="text-center">
                  <div className="text-3xl font-bold text-blue-600 dark:text-blue-400">
                    {data.yearsOfExperience || '—'}
                  </div>
                  <div className="text-sm text-slate-600 dark:text-slate-400 mt-1">Years of Experience</div>
                </div>

                <div className="text-center border-l border-r border-blue-200 dark:border-slate-600">
                  <div className="text-3xl font-bold text-cyan-600 dark:text-cyan-400">
                    {skillsCount}
                  </div>
                  <div className="text-sm text-slate-600 dark:text-slate-400 mt-1">Skills Extracted</div>
                </div>

                <div className="text-center">
                  <div className="text-3xl font-bold text-purple-600 dark:text-purple-400">
                    {companies.length}
                  </div>
                  <div className="text-sm text-slate-600 dark:text-slate-400 mt-1">Companies</div>
                </div>
              </motion.div>
            )}

            {/* Key highlights */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="space-y-3 mb-8"
            >
              <h2 className="font-bold text-slate-900 dark:text-white">What we extracted:</h2>
              <ul className="space-y-2">
                {[
                  '✓ Complete work history and experience',
                  '✓ Key skills and technical expertise',
                  '✓ Education and qualifications',
                  '✓ Links to your portfolio, GitHub, LinkedIn'
                ].map((item, idx) => (
                  <motion.li
                    key={idx}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.5 + idx * 0.1 }}
                    className="text-slate-700 dark:text-slate-300 flex items-center gap-2"
                  >
                    {item}
                  </motion.li>
                ))}
              </ul>
            </motion.div>

            {/* Error message */}
            {completeError && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg text-red-800 dark:text-red-300 flex items-start gap-3"
              >
                <span className="text-xl">⚠️</span>
                <div className="flex-1">
                  <p className="font-semibold">Error</p>
                  <p className="text-sm">{completeError}</p>
                </div>
              </motion.div>
            )}

            {/* CTA buttons */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8 }}
              className="flex flex-col gap-4"
            >
              <button
                onClick={handleStartOutreach}
                disabled={isCompleting}
                className="w-full py-4 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 disabled:from-slate-400 disabled:to-slate-400 text-white font-bold rounded-lg transition-all shadow-lg hover:shadow-blue-500/30 disabled:shadow-none flex items-center justify-center gap-2 text-lg"
              >
                {isCompleting ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                    <span>Completing...</span>
                  </>
                ) : (
                  <span>🚀 Generate First Outreach</span>
                )}
              </button>

              <button
                onClick={handleDashboard}
                disabled={isCompleting}
                className="w-full py-4 border-2 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 font-bold rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700/50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                {isCompleting ? 'Completing...' : 'Go to Dashboard'}
              </button>
            </motion.div>

            {/* Info message */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1 }}
              className="text-center mt-8 pt-8 border-t border-slate-200 dark:border-slate-700 text-sm text-slate-600 dark:text-slate-400"
            >
              <p>Your profile is saved and ready to personalize your cold outreach emails.</p>
              <p className="mt-2">You can edit it anytime from your dashboard.</p>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
