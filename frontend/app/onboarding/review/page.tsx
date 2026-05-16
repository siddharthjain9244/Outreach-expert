'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { resumeApi } from '@/lib/api';
import ProgressStepper from '@/components/onboarding/ProgressStepper';
import ResumeReviewCard from '@/components/onboarding/ResumeReviewCard';

interface ResumeData {
  id: number;
  userName: string;
  currentRole: string;
  currentCompany: string;
  yearsOfExperience: string;
  education: any[];
  jobHistory: any[];
  skills: string[];
  projects: any[];
  achievements: string[];
  links: Record<string, string>;
  status: string;
  lastParsedAt: string;
  createdAt: string;
}

export default function ReviewPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<ResumeData | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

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
        setError(err.response?.data?.error || 'Failed to load profile');
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [user]);

  const handleUpdateField = (field: string, value: any) => {
    if (!data) return;
    setData(prev => prev ? { ...prev, [field]: value } : null);
  };

  const handleSave = async () => {
    if (!data) return;

    try {
      setIsSaving(true);
      await resumeApi.updateProfile({
        userName: data.userName,
        currentRole: data.currentRole,
        currentCompany: data.currentCompany,
        yearsOfExperience: data.yearsOfExperience,
        education: data.education,
        jobHistory: data.jobHistory,
        skills: data.skills,
        projects: data.projects,
        achievements: data.achievements,
        links: data.links
      });

      setIsEditing(false);
      // Redirect to complete page
      router.push('/onboarding/complete');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to save profile');
    } finally {
      setIsSaving(false);
    }
  };

  const handleReparse = async () => {
    try {
      await resumeApi.reparseResume();
      router.push('/onboarding');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to reparse resume');
    }
  };

  const handleUploadNew = () => {
    // Will implement file upload modal
    // For now, redirect to upload page
    router.push('/onboarding');
  };

  if (authLoading || loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-cyan-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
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
        <ProgressStepper currentStep={3} />

        {/* Main content */}
        <div className="mt-12 max-w-4xl mx-auto">
          {error && (
            <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg text-red-800 dark:text-red-300 flex items-start gap-3">
              <span className="text-xl">⚠️</span>
              <span className="text-sm">{error}</span>
            </div>
          )}

          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl p-8 border border-slate-200 dark:border-slate-700">
            <div className="space-y-6">
              {/* Header */}
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Review Your Profile</h1>
                  <p className="text-slate-600 dark:text-slate-400 mt-2">
                    We've analyzed your resume. Review and edit if needed.
                  </p>
                </div>
                <div className="text-4xl">👀</div>
              </div>

              {/* Resume data display */}
              {data && (
                <ResumeReviewCard
                  data={data}
                  isEditing={isEditing}
                  onUpdate={handleUpdateField}
                />
              )}

              {/* Action buttons */}
              <div className="flex gap-4 pt-6 border-t border-slate-200 dark:border-slate-700">
                <button
                  onClick={() => setIsEditing(!isEditing)}
                  className="flex-1 px-6 py-3 border-2 border-blue-600 text-blue-600 dark:text-blue-400 font-bold rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-all"
                >
                  {isEditing ? '✓ Done Editing' : '✏️ Edit Profile'}
                </button>

                {isEditing && (
                  <button
                    onClick={handleSave}
                    disabled={isSaving}
                    className="flex-1 px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 disabled:from-slate-400 disabled:to-slate-400 text-white font-bold rounded-lg transition-all disabled:opacity-50"
                  >
                    {isSaving ? 'Saving...' : '💾 Save & Continue'}
                  </button>
                )}

                {!isEditing && (
                  <button
                    onClick={handleSave}
                    disabled={isSaving}
                    className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 disabled:from-slate-400 disabled:to-slate-400 text-white font-bold rounded-lg transition-all disabled:opacity-50"
                  >
                    {isSaving ? 'Saving...' : '✓ Looks Good!'}
                  </button>
                )}
              </div>

              {/* Additional actions */}
              <div className="grid grid-cols-2 gap-3 pt-4">
                <button
                  onClick={handleReparse}
                  className="px-4 py-2 text-sm border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-all"
                >
                  🔄 Reparse Resume
                </button>

                <button
                  onClick={handleUploadNew}
                  className="px-4 py-2 text-sm border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-all"
                >
                  📤 Upload New Resume
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Footer info */}
        <div className="text-center mt-8 text-sm text-slate-600 dark:text-slate-400">
          <p>Your profile will be used to personalize your cold emails</p>
        </div>
      </div>
    </div>
  );
}
