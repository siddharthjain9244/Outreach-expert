'use client';

import { useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import GenerateForm from '@/components/GenerateForm';
import EmailCard from '@/components/EmailCard';
import Link from 'next/link';
import { outreachApi } from '@/lib/api';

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

export default function GeneratePage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const emailId = searchParams.get('id');

  const [generated, setGenerated] = useState<GeneratedEmail | null>(null);
  const [regenerating, setRegenerating] = useState(false);
  const [loading, setLoading] = useState(!!emailId);
  const [error, setError] = useState('');

  // Load email details if viewing from history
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
        } catch (err: any) {
          setError(err.response?.data?.error || 'Failed to load email');
          console.error('Error loading email:', err);
        } finally {
          setLoading(false);
        }
      };
      fetchEmail();
    }
  }, [emailId]);

  const handleSuccess = (data: GeneratedEmail) => {
    setGenerated(data);
    // Clear the ID from URL when generating new email
    router.push('/dashboard/generate');
  };

  const handleRegenerate = async () => {
    if (!generated) return;

    setRegenerating(true);
    setError('');

    try {
      // Regenerate email with the same inputs (uses cached data if available)
      const response = await outreachApi.generate({
        jobUrl: generated.jobUrl || undefined,
        jobDescription: generated.jobDescription || undefined,
        targetRole: generated.targetRole || 'Engineer'
      });

      // Update with new generated email
      setGenerated(prev => prev ? {
        ...prev,
        emailSubject: response.data.emailSubject,
        emailBody: response.data.emailBody
      } : null);
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || 'Failed to regenerate email';
      setError(errorMsg);
      console.error('Error regenerating email:', err);
    } finally {
      setRegenerating(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {loading ? (
        <div className="flex justify-center items-center h-96">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-200 dark:border-slate-700 border-t-blue-600 mx-auto mb-4"></div>
            <p className="text-slate-600 dark:text-slate-400">Loading email...</p>
          </div>
        </div>
      ) : error ? (
        <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg p-6 text-center">
          <div className="text-5xl mb-4">❌</div>
          <p className="text-red-800 dark:text-red-300 font-semibold mb-4">{error}</p>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 text-white font-bold rounded-lg hover:shadow-lg transition-all"
          >
            ← Back to Dashboard
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {!generated ? (
            <GenerateForm onSuccess={handleSuccess} />
          ) : (
            <div className="space-y-4">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-semibold mb-4 transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Back to History
              </Link>
              <GenerateForm onSuccess={handleSuccess} />
            </div>
          )}

          {generated && (
            <div className="space-y-4">
              {error && (
                <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg p-4">
                  <p className="text-red-800 dark:text-red-300 text-sm font-semibold">{error}</p>
                </div>
              )}
              <EmailCard
                subject={generated.emailSubject}
                body={generated.emailBody}
                onRegenerate={handleRegenerate}
                regenerating={regenerating}
                outreachId={generated.id}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
