'use client';

import { useState } from 'react';
import { resumeApi } from '@/lib/api';

interface ResumeCardProps {
  resumeUrl?: string;
  signedUrl?: string;
  onResumeUpdated?: () => void;
}

export default function ResumeCard({ resumeUrl, signedUrl, onResumeUpdated }: ResumeCardProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [showUpload, setShowUpload] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFile(e.target.files?.[0] || null);
    setError('');
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    setLoading(true);
    setError('');

    try {
      await resumeApi.upload(file);
      setFile(null);
      setShowUpload(false);
      onResumeUpdated?.();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to upload resume');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete your resume?')) return;

    setLoading(true);
    setError('');

    try {
      await resumeApi.deleteResume();
      setFile(null);
      setShowUpload(false);
      onResumeUpdated?.();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to delete resume');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (signedUrl) {
      window.open(signedUrl, '_blank');
    }
  };

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-lg p-6 border border-slate-200 dark:border-slate-700">
      <h3 className="text-2xl font-black text-slate-900 dark:text-white mb-4 flex items-center gap-2">
        <span>📄</span> Your Resume
      </h3>

      {error && (
        <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg text-red-800 dark:text-red-300 text-sm flex items-start gap-2">
          <span>⚠️</span>
          <span>{error}</span>
        </div>
      )}

      {!resumeUrl ? (
        <div className="bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-slate-700 dark:to-slate-700 rounded-xl p-8 text-center border-2 border-dashed border-blue-200 dark:border-slate-600">
          <div className="text-4xl mb-3">📋</div>
          <p className="text-slate-600 dark:text-slate-400 mb-4">No resume uploaded yet</p>
          <button
            onClick={() => setShowUpload(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 text-white font-bold rounded-lg hover:shadow-lg transition-all"
          >
            <span>⬆️ Upload Resume</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-gradient-to-br from-slate-50 to-blue-50 dark:from-slate-700 dark:to-slate-600 rounded-lg p-4 border border-slate-200 dark:border-slate-600">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
                  <span className="text-white">📄</span>
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">Resume Stored in S3</p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">Secure cloud storage</p>
                </div>
              </div>
              <div className="text-2xl">✓</div>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              onClick={handleDownload}
              disabled={!signedUrl || loading}
              className="flex-1 px-4 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 disabled:opacity-50 text-white font-bold rounded-lg transition-all flex items-center justify-center gap-2"
            >
              <span>⬇️ Download</span>
            </button>
            <button
              onClick={() => setShowUpload(true)}
              disabled={loading}
              className="flex-1 px-4 py-2 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 disabled:opacity-50 text-slate-900 dark:text-white font-bold rounded-lg transition-all flex items-center justify-center gap-2"
            >
              <span>🔄 Replace</span>
            </button>
            <button
              onClick={handleDelete}
              disabled={loading}
              className="flex-1 px-4 py-2 bg-red-100 dark:bg-red-900/30 hover:bg-red-200 dark:hover:bg-red-900/50 disabled:opacity-50 text-red-700 dark:text-red-400 font-bold rounded-lg transition-all flex items-center justify-center gap-2"
            >
              <span>🗑️ Delete</span>
            </button>
          </div>
        </div>
      )}

      {showUpload && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl p-6 max-w-md w-full border border-slate-200 dark:border-slate-700">
            <h4 className="text-xl font-black text-slate-900 dark:text-white mb-4">Upload Resume</h4>

            <form onSubmit={handleUpload} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-2 text-slate-900 dark:text-white">Select Resume File</label>
                <div className="relative border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-lg p-4 hover:border-blue-500 transition">
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    onChange={handleFileChange}
                    className="w-full cursor-pointer opacity-0 absolute inset-0"
                    required
                  />
                  <div className="text-center">
                    <span className="text-2xl">📎</span>
                    <p className="text-sm font-medium text-slate-600 dark:text-slate-400 mt-2">
                      {file ? file.name : 'Click to upload or drag and drop'}
                    </p>
                    {!file && <p className="text-xs text-slate-500 mt-1">PDF, DOC or DOCX (Max 10MB)</p>}
                  </div>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowUpload(false);
                    setFile(null);
                    setError('');
                  }}
                  className="flex-1 px-4 py-2 bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-white font-bold rounded-lg hover:bg-slate-300 dark:hover:bg-slate-600 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!file || loading}
                  className="flex-1 px-4 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 disabled:opacity-50 text-white font-bold rounded-lg transition-all flex items-center justify-center gap-2"
                >
                  {loading ? (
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
          </div>
        </div>
      )}
    </div>
  );
}
