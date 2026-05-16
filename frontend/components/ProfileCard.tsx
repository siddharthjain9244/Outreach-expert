'use client';

import { useEffect, useState } from 'react';
import { resumeApi } from '@/lib/api';
import { motion } from 'framer-motion';
import Link from 'next/link';

interface ProfileData {
  userName: string;
  currentRole: string;
  currentCompany: string;
  yearsOfExperience: string;
  skills: string[];
  jobHistory: Array<{
    title: string;
    company: string;
    startDate: string;
    endDate: string;
    duration: string;
  }>;
  projects: Array<{
    title: string;
    description: string;
    technologiesUsed: string[];
  }>;
  links: Record<string, string>;
}

export default function ProfileCard() {
  const [profileData, setProfileData] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);
        const { data } = await resumeApi.getProfile();
        setProfileData(data);
      } catch (err: any) {
        console.error('Failed to fetch profile:', err);
        setError('Failed to load profile data');
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="space-y-3 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-200 dark:border-slate-700 border-t-blue-600 mx-auto"></div>
          <p className="text-slate-600 dark:text-slate-400">Loading your profile...</p>
        </div>
      </div>
    );
  }

  if (error || !profileData) {
    return (
      <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-2xl p-6 text-center">
        <div className="text-4xl mb-3">⚠️</div>
        <h3 className="text-lg font-bold text-red-900 dark:text-red-300 mb-2">Unable to Load Profile</h3>
        <p className="text-red-700 dark:text-red-400 mb-4">{error}</p>
        <Link
          href="/dashboard/generate"
          className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 text-white font-bold rounded-lg hover:bg-red-700 transition-all"
        >
          Return to Dashboard
        </Link>
      </div>
    );
  }

  const topSkills = profileData.skills.slice(0, 6);
  const recentCompanies = Array.from(
    new Map(
      profileData.jobHistory.map(job => [job.company, job])
    ).values()
  ).slice(0, 3);

  const initials = profileData.userName
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase();

  const linkedinUrl = profileData.links?.linkedin || '';
  const githubUrl = profileData.links?.github || '';
  const portfolioUrl = profileData.links?.portfolio || '';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Hero Section with User Info */}
      <div className="relative bg-gradient-to-br from-blue-600 via-cyan-600 to-blue-700 dark:from-blue-900 dark:via-cyan-900 dark:to-blue-900 rounded-2xl shadow-2xl overflow-hidden">
        {/* Decorative background elements */}
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-white rounded-full mix-blend-multiply filter blur-3xl opacity-10"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-cyan-400 rounded-full mix-blend-multiply filter blur-3xl opacity-10"></div>

        <div className="relative z-10 p-8">
          <div className="flex items-start justify-between mb-8">
            {/* Avatar and Basic Info */}
            <div className="flex items-start gap-6">
              <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-yellow-300 to-orange-400 flex items-center justify-center shadow-lg">
                <span className="text-5xl font-black text-white">{initials}</span>
              </div>

              <div className="pt-2">
                <h2 className="text-3xl font-black text-white mb-2">{profileData.userName}</h2>
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-lg">💼</span>
                  <span className="text-blue-100 font-semibold">{profileData.currentRole}</span>
                  {profileData.currentCompany && (
                    <>
                      <span className="text-blue-200">at</span>
                      <span className="text-white font-bold">{profileData.currentCompany}</span>
                    </>
                  )}
                </div>

                {profileData.yearsOfExperience && (
                  <div className="flex items-center gap-2 text-blue-100">
                    <span>📅</span>
                    <span className="font-semibold">{profileData.yearsOfExperience} of experience</span>
                  </div>
                )}
              </div>
            </div>

            {/* Social Links */}
            {(linkedinUrl || githubUrl || portfolioUrl) && (
              <div className="flex gap-3">
                {linkedinUrl && (
                  <a
                    href={linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-10 h-10 rounded-lg bg-white/20 hover:bg-white/30 flex items-center justify-center text-white transition-all"
                    title="LinkedIn"
                  >
                    💼
                  </a>
                )}
                {githubUrl && (
                  <a
                    href={githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-10 h-10 rounded-lg bg-white/20 hover:bg-white/30 flex items-center justify-center text-white transition-all"
                    title="GitHub"
                  >
                    💻
                  </a>
                )}
                {portfolioUrl && (
                  <a
                    href={portfolioUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-10 h-10 rounded-lg bg-white/20 hover:bg-white/30 flex items-center justify-center text-white transition-all"
                    title="Portfolio"
                  >
                    🌐
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white dark:bg-slate-800 rounded-xl p-6 border border-slate-200 dark:border-slate-700 shadow-lg"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 dark:text-slate-400 text-sm font-semibold">Total Skills</p>
              <p className="text-3xl font-black text-blue-600 dark:text-blue-400 mt-1">
                {profileData.skills.length}
              </p>
            </div>
            <div className="text-4xl">🎯</div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white dark:bg-slate-800 rounded-xl p-6 border border-slate-200 dark:border-slate-700 shadow-lg"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 dark:text-slate-400 text-sm font-semibold">Companies</p>
              <p className="text-3xl font-black text-cyan-600 dark:text-cyan-400 mt-1">
                {recentCompanies.length}
              </p>
            </div>
            <div className="text-4xl">🏢</div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white dark:bg-slate-800 rounded-xl p-6 border border-slate-200 dark:border-slate-700 shadow-lg"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 dark:text-slate-400 text-sm font-semibold">Projects</p>
              <p className="text-3xl font-black text-purple-600 dark:text-purple-400 mt-1">
                {profileData.projects.length}
              </p>
            </div>
            <div className="text-4xl">🚀</div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-white dark:bg-slate-800 rounded-xl p-6 border border-slate-200 dark:border-slate-700 shadow-lg"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 dark:text-slate-400 text-sm font-semibold">Jobs</p>
              <p className="text-3xl font-black text-orange-600 dark:text-orange-400 mt-1">
                {profileData.jobHistory.length}
              </p>
            </div>
            <div className="text-4xl">💼</div>
          </div>
        </motion.div>
      </div>

      {/* Skills Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="bg-white dark:bg-slate-800 rounded-2xl p-8 border border-slate-200 dark:border-slate-700 shadow-lg"
      >
        <h3 className="text-xl font-black text-slate-900 dark:text-white mb-6 flex items-center gap-2">
          <span>🎯</span> Top Skills
        </h3>
        <div className="flex flex-wrap gap-3">
          {topSkills.map((skill, idx) => (
            <motion.div
              key={skill}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.5 + idx * 0.05 }}
              className="px-4 py-2 bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-full font-semibold text-sm shadow-lg hover:shadow-xl transition-shadow"
            >
              {skill}
            </motion.div>
          ))}
          {profileData.skills.length > 6 && (
            <div className="px-4 py-2 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-full font-semibold text-sm">
              +{profileData.skills.length - 6} more
            </div>
          )}
        </div>
      </motion.div>

      {/* Experience Preview */}
      {profileData.jobHistory.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-white dark:bg-slate-800 rounded-2xl p-8 border border-slate-200 dark:border-slate-700 shadow-lg"
        >
          <h3 className="text-xl font-black text-slate-900 dark:text-white mb-6 flex items-center gap-2">
            <span>📍</span> Recent Companies
          </h3>
          <div className="space-y-4">
            {recentCompanies.map((job, idx) => (
              <motion.div
                key={job.company}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.6 + idx * 0.1 }}
                className="flex items-start gap-4 p-4 rounded-xl bg-gradient-to-r from-slate-50 to-slate-100 dark:from-slate-700 dark:to-slate-600 hover:from-blue-50 hover:to-cyan-50 dark:hover:from-slate-600 dark:hover:to-slate-500 transition-colors"
              >
                <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-orange-400 to-red-500 flex items-center justify-center text-white text-lg font-black flex-shrink-0">
                  {job.company[0]}
                </div>
                <div className="flex-1">
                  <h4 className="font-bold text-slate-900 dark:text-white">{job.title}</h4>
                  <p className="text-sm text-slate-600 dark:text-slate-400">{job.company}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-500 mt-1">
                    {job.startDate} → {job.endDate === 'Present' ? '🔴 Present' : job.endDate}
                  </p>
                </div>
                {job.duration && (
                  <div className="text-right">
                    <span className="inline-block px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-full text-xs font-semibold">
                      {job.duration}
                    </span>
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Action Buttons */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7 }}
        className="grid grid-cols-1 md:grid-cols-3 gap-4"
      >
        <Link
          href="/dashboard/generate"
          className="px-6 py-4 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white font-bold rounded-xl shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2"
        >
          <span>✨</span> Generate Email
        </Link>

        <Link
          href="/dashboard/profile"
          className="px-6 py-4 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-bold rounded-xl shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2"
        >
          <span>✏️</span> Edit Profile
        </Link>

        <Link
          href="/dashboard/resume"
          className="px-6 py-4 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-900 dark:text-white font-bold rounded-xl transition-all flex items-center justify-center gap-2"
        >
          <span>📄</span> Manage Resume
        </Link>
      </motion.div>
    </motion.div>
  );
}
