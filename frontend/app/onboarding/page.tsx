'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { resumeApi } from '@/lib/api';
import ProgressStepper from '@/components/onboarding/ProgressStepper';
import ParsingLoader from '@/components/onboarding/ParsingLoader';

type Status = 'uploading' | 'parsing' | 'completed' | 'failed';

export default function OnboardingPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [status, setStatus] = useState<Status>('uploading');
  const [error, setError] = useState<string | null>(null);
  const [pollCount, setPollCount] = useState(0);

  useEffect(() => {
    // Redirect if not authenticated
    if (!authLoading && !user) {
      router.push('/login');
      return;
    }

    // Redirect if already completed onboarding
    if (user?.onboarding_completed) {
      router.push('/dashboard');
      return;
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!user) return;

    // Poll for parsing status every 2 seconds
    const interval = setInterval(async () => {
      try {
        const { data } = await resumeApi.getProfileStatus();
        setStatus(data.status);
        setError(data.error);

        if (data.status === 'completed') {
          // Wait a moment for data to be fully written to DB, then redirect
          setTimeout(() => {
            router.push('/onboarding/review');
          }, 1000);
        } else if (data.status === 'failed') {
          // Stop polling on failure
          clearInterval(interval);
        }

        setPollCount(prev => prev + 1);
      } catch (err: any) {
        console.error('Failed to get parsing status:', err);
        // Don't set error on network failures, keep polling
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [user, router]);

  const handleRetry = async () => {
    try {
      setStatus('parsing');
      setError(null);
      setPollCount(0);
      await resumeApi.reparseResume();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to retry parsing');
    }
  };

  if (authLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-500 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-cyan-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      {/* Decorative elements */}
      <div className="fixed top-0 left-0 w-96 h-96 bg-blue-500 rounded-full mix-blend-multiply filter blur-3xl opacity-10 animate-pulse"></div>
      <div className="fixed bottom-0 right-0 w-96 h-96 bg-cyan-500 rounded-full mix-blend-multiply filter blur-3xl opacity-10 animation-delay-2000"></div>

      <div className="relative z-10 py-12 px-4 sm:px-6 lg:px-8">
        {/* Progress stepper */}
        <ProgressStepper currentStep={status === 'completed' ? 3 : status === 'parsing' ? 2 : 1} />

        {/* Main content */}
        <div className="mt-12 max-w-3xl mx-auto">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl p-8 border border-slate-200 dark:border-slate-700">
            <ParsingLoader
              status={status}
              error={error}
              onRetry={handleRetry}
            />
          </div>
        </div>

        {/* Footer info */}
        <div className="text-center mt-8 text-sm text-slate-600 dark:text-slate-400">
          <p>We're analyzing your resume to build your outreach profile</p>
          <p className="mt-1">This usually takes 30-60 seconds</p>
        </div>
      </div>
    </div>
  );
}
