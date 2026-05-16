'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { resumeApi } from '@/lib/api';
import { motion } from 'framer-motion';
import Link from 'next/link';

interface ResumeInfo {
  resumeUrl?: string;
  signedUrl?: string;
}

export default function ResumeManagementPage() {
  const router = useRouter();
  const [resumeInfo, setResumeInfo] = useState<ResumeInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [showUploadModal, setShowUploadModal] = useState(false);

  useEffect(() => {
    const fetchResumeInfo = async () => {
      try {
        setLoading(true);
        const { data } = await resumeApi.getMyResume();
        setResumeInfo(data.user);
      } catch (err: any) {
        console.error('Failed to fetch resume info:', err);
        setError('Failed to load resume information');
      } finally {
        setLoading(false);
      }
    };

    fetchResumeInfo();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setError('');
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a file');
      return;
    }

    try {
      setUploading(true);
      setError('');
      setSuccess('');

      await resumeApi.uploadNewResume(file);

      setSuccess('Resume uploaded successfully! Processing your resume...');
      setFile(null);
      setShowUploadModal(false);

      // Refresh resume info
      setTimeout(async () => {
        try {
          const { data } = await resumeApi.getMyResume();
          setResumeInfo(data.user);
        } catch (err) {
          console.error('Failed to refresh resume info:', err);
        }
      }, 2000);
    } catch (err: any) {
      console.error('Failed to upload resume:', err);
      setError(err.response?.data?.error || 'Failed to upload resume');
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = () => {
    if (resumeInfo?.signedUrl) {
      window.open(resumeInfo.signedUrl, '_blank');
    }
  };

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete your resume? This action cannot be undone.')) {
      return;
    }

    try {
      setDeleting(true);
      setError('');
      setSuccess('');

      await resumeApi.deleteResume();

      setSuccess('Resume deleted successfully');
      setTimeout(() => {
        setResumeInfo(null);
        setSuccess('');
      }, 2000);
    } catch (err: any) {
      console.error('Failed to delete resume:', err);
      setError(err.response?.data?.error || 'Failed to delete resume');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="space-y-3 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-200 dark:border-slate-700 border-t-blue-600 mx-auto"></div>
          <p className="text-slate-600 dark:text-slate-400">Loading resume information...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Header */}
      <div className="mb-8">
        <Link href="/dashboard" className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-semibold mb-4">
          ← Back to Dashboard
        </Link>
        <h1 className="text-4xl font-black text-slate-900 dark:text-white mb-2">📄 Manage Your Resume</h1>
        <p className="text-slate-600 dark:text-slate-400">Upload, download, or delete your resume file</p>
      </div>

      {/* Messages */}
      {error && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 p-4 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg text-red-800 dark:text-red-300 flex items-start gap-3"
        >
          <span>⚠️</span>
          <span>{error}</span>
        </motion.div>
      )}

      {success && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 p-4 bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800 rounded-lg text-green-800 dark:text-green-300 flex items-start gap-3"
        >
          <span>✅</span>
          <span>{success}</span>
        </motion.div>
      )}

      {/* Current Resume Status */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white dark:bg-slate-800 rounded-2xl shadow-lg p-8 border border-slate-200 dark:border-slate-700 mb-8"
      >
        <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-6 flex items-center gap-2">
          <span>📊</span> Current Resume Status
        </h2>

        {resumeInfo?.resumeUrl ? (
          <div className="space-y-6">
            {/* Success State */}
            <div className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-xl p-6 border border-green-200 dark:border-green-800">
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center">
                    <span className="text-white text-xl">✓</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-white">Resume Uploaded Successfully</h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">Your resume is stored securely in the cloud</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <button
                onClick={handleDownload}
                className="px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white font-bold rounded-lg transition-all flex items-center justify-center gap-2 shadow-lg hover:shadow-xl"
              >
                <span>⬇️</span> Download Resume
              </button>

              <button
                onClick={() => setShowUploadModal(true)}
                className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-bold rounded-lg transition-all flex items-center justify-center gap-2 shadow-lg hover:shadow-xl"
              >
                <span>🔄</span> Replace Resume
              </button>

              <button
                onClick={handleDelete}
                disabled={deleting}
                className="px-6 py-3 bg-red-100 dark:bg-red-900/30 hover:bg-red-200 dark:hover:bg-red-900/50 disabled:opacity-50 text-red-700 dark:text-red-400 font-bold rounded-lg transition-all flex items-center justify-center gap-2"
              >
                {deleting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-red-400 border-t-transparent"></div>
                    Deleting...
                  </>
                ) : (
                  <>
                    <span>🗑️</span> Delete Resume
                  </>
                )}
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-slate-700 dark:to-slate-700 rounded-xl p-8 text-center border-2 border-dashed border-blue-200 dark:border-slate-600">
            <div className="text-6xl mb-4">📋</div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">No Resume Uploaded Yet</h3>
            <p className="text-slate-600 dark:text-slate-400 mb-6">Upload your resume to get started with cold outreach</p>
            <button
              onClick={() => setShowUploadModal(true)}
              className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white font-bold rounded-lg transition-all shadow-lg hover:shadow-xl"
            >
              <span>⬆️</span> Upload Resume Now
            </button>
          </div>
        )}
      </motion.div>

      {/* Information Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="bg-blue-50 dark:bg-blue-900/20 rounded-2xl p-8 border border-blue-200 dark:border-blue-800"
      >
        <h3 className="text-lg font-bold text-blue-900 dark:text-blue-300 mb-4 flex items-center gap-2">
          <span>ℹ️</span> About Your Resume
        </h3>
        <ul className="space-y-3 text-blue-800 dark:text-blue-300 text-sm">
          <li className="flex items-start gap-3">
            <span className="text-lg">✅</span>
            <span><strong>Secure Storage:</strong> Your resume is stored securely in the cloud</span>
          </li>
          <li className="flex items-start gap-3">
            <span className="text-lg">✅</span>
            <span><strong>Automatic Processing:</strong> Your resume is automatically processed to extract information like skills, experience, and education</span>
          </li>
          <li className="flex items-start gap-3">
            <span className="text-lg">✅</span>
            <span><strong>Profile Auto-Update:</strong> Your profile information is automatically updated with extracted data</span>
          </li>
          <li className="flex items-start gap-3">
            <span className="text-lg">✅</span>
            <span><strong>Fully Editable:</strong> You can edit any extracted information from your profile page</span>
          </li>
        </ul>
      </motion.div>

      {/* Upload Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl p-8 max-w-md w-full border border-slate-200 dark:border-slate-700"
          >
            <h4 className="text-2xl font-black text-slate-900 dark:text-white mb-6">Upload Resume</h4>

            <form onSubmit={handleUpload} className="space-y-6">
              <div>
                <label className="block text-sm font-semibold mb-3 text-slate-900 dark:text-white">Select Resume File</label>
                <div className="relative border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-lg p-6 hover:border-blue-500 dark:hover:border-blue-500 transition cursor-pointer bg-slate-50 dark:bg-slate-700/50">
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    onChange={handleFileChange}
                    className="w-full cursor-pointer opacity-0 absolute inset-0"
                    required
                  />
                  <div className="text-center">
                    <span className="text-4xl">📎</span>
                    <p className="text-sm font-medium text-slate-600 dark:text-slate-400 mt-3">
                      {file ? (
                        <span className="text-green-600 dark:text-green-400 font-bold">{file.name}</span>
                      ) : (
                        'Click to upload or drag and drop'
                      )}
                    </p>
                    {!file && <p className="text-xs text-slate-500 dark:text-slate-500 mt-2">PDF, DOC or DOCX (Max 10MB)</p>}
                  </div>
                </div>
              </div>

              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                <p className="text-xs text-blue-800 dark:text-blue-300">
                  <strong>⚡ Processing will begin automatically</strong> after upload. Your resume will be parsed and your profile information will be updated.
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowUploadModal(false);
                    setFile(null);
                    setError('');
                  }}
                  disabled={uploading}
                  className="flex-1 px-4 py-3 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 disabled:opacity-50 text-slate-900 dark:text-white font-bold rounded-lg transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!file || uploading}
                  className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 disabled:opacity-50 text-white font-bold rounded-lg transition-all flex items-center justify-center gap-2"
                >
                  {uploading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                      Uploading...
                    </>
                  ) : (
                    <>⬆️ Upload</>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
