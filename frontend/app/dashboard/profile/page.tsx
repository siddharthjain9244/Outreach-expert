'use client';

import { useEffect, useState } from 'react';
import { resumeApi } from '@/lib/api';
import { motion } from 'framer-motion';
import Link from 'next/link';
import ResumeCard from '@/components/ResumeCard';

interface ResumeData {
  id: number;
  userName: string;
  phone?: string;
  currentRole: string;
  currentCompany: string;
  yearsOfExperience: string;
  education: Array<{
    degree: string;
    field: string;
    institution: string;
    startYear: string;
    endYear: string;
  }>;
  jobHistory: Array<{
    title: string;
    company: string;
    startDate: string;
    endDate: string;
    duration: string;
    location: string;
    responsibilities: string;
    skillsUsed: string[];
  }>;
  skills: string[];
  projects: Array<{
    title: string;
    description: string;
    technologiesUsed: string[];
  }>;
  achievements: string[];
  links: {
    linkedin?: string;
    github?: string;
    portfolio?: string;
    leetcode?: string;
    hackerrank?: string;
    codechef?: string;
    codeforces?: string;
  };
  status: string;
  lastParsedAt: string;
  createdAt: string;
}

export default function ProfilePage() {
  const [profileData, setProfileData] = useState<ResumeData | null>(null);
  const [editedData, setEditedData] = useState<ResumeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [resumeUrl, setResumeUrl] = useState<string | null>(null);
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [showPhonePrompt, setShowPhonePrompt] = useState(false);
  const [phoneInput, setPhoneInput] = useState('');
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    personal: true,
    education: false,
    experience: false,
    skills: false,
    projects: false,
    achievements: false,
    links: false
  });

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);
        const { data } = await resumeApi.getProfile();
        setProfileData(data);
        setEditedData(data);

        // Show phone prompt if phone is not set
        if (!data.phone) {
          setShowPhonePrompt(true);
        }

        // Fetch resume URL
        try {
          const resumeRes = await resumeApi.getMyResume();
          if (resumeRes.data?.user?.resumeUrl) {
            setResumeUrl(resumeRes.data.user.resumeUrl);
            setSignedUrl(resumeRes.data.user.signedUrl);
          }
        } catch (err) {
          console.warn('Failed to fetch resume:', err);
        }
      } catch (err: any) {
        console.error('Failed to fetch profile:', err);
        setError('Failed to load profile data');
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const handlePhoneSubmit = () => {
    if (phoneInput.trim() && editedData) {
      setEditedData({ ...editedData, phone: phoneInput.trim() });
      setShowPhonePrompt(false);
      setPhoneInput('');
    }
  };

  const toggleSection = (section: string) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const handleSave = async () => {
    if (!editedData) return;

    try {
      setSaving(true);
      setError('');
      setSuccess('');

      await resumeApi.updateProfile({
        userName: editedData.userName,
        phone: editedData.phone,
        currentRole: editedData.currentRole,
        currentCompany: editedData.currentCompany,
        yearsOfExperience: editedData.yearsOfExperience,
        education: editedData.education,
        jobHistory: editedData.jobHistory,
        skills: editedData.skills,
        projects: editedData.projects,
        achievements: editedData.achievements,
        links: editedData.links
      });

      setProfileData(editedData);
      setSuccess('Profile updated successfully!');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      console.error('Failed to update profile:', err);
      setError(err.response?.data?.error || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleResetChanges = () => {
    setEditedData(profileData);
    setError('');
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="space-y-3 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-200 dark:border-slate-700 border-t-blue-600 mx-auto"></div>
          <p className="text-slate-600 dark:text-slate-400">Loading your profile...</p>
        </div>
      </div>
    );
  }

  if (!editedData) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-2xl p-6 text-center">
          <div className="text-4xl mb-3">⚠️</div>
          <h3 className="text-lg font-bold text-red-900 dark:text-red-300 mb-2">Unable to Load Profile</h3>
          <p className="text-red-700 dark:text-red-400 mb-4">{error}</p>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 text-white font-bold rounded-lg hover:bg-red-700 transition-all"
          >
            Return to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const Section = ({ title, icon, section, children }: { title: string; icon: string; section: string; children: React.ReactNode }) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden"
    >
      <button
        onClick={() => toggleSection(section)}
        className="w-full flex items-center gap-3 p-4 bg-gradient-to-r from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-700 hover:from-blue-50 hover:to-cyan-50 dark:hover:from-slate-700 dark:hover:to-slate-600 transition-all"
      >
        <span className="text-2xl">{icon}</span>
        <span className="flex-1 font-bold text-lg text-left text-slate-900 dark:text-white">{title}</span>
        <span className={`text-xl transition-transform ${expandedSections[section] ? 'rotate-180' : ''}`}>
          ▼
        </span>
      </button>
      {expandedSections[section] && (
        <div className="p-6 space-y-4 border-t border-slate-200 dark:border-slate-700">
          {children}
        </div>
      )}
    </motion.div>
  );

  const InputField = ({ label, value, onChange, type = 'text' }: { label: string; value: string; onChange: (v: string) => void; type?: string }) => (
    <div>
      <label className="block text-sm font-semibold mb-2 text-slate-900 dark:text-white">{label}</label>
      <input
        type={type}
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
    </div>
  );

  const TextAreaField = ({ label, value, onChange, rows = 4 }: { label: string; value: string; onChange: (v: string) => void; rows?: number }) => (
    <div>
      <label className="block text-sm font-semibold mb-2 text-slate-900 dark:text-white">{label}</label>
      <textarea
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        rows={rows}
        className="w-full px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Phone Number Prompt Modal */}
      {showPhonePrompt && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-slate-800 rounded-2xl p-8 max-w-md w-full mx-4 shadow-xl"
          >
            <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-2">📱 Phone Number</h2>
            <p className="text-slate-600 dark:text-slate-400 mb-6">We couldn't find your phone number in your resume. Please add it so recruiters can reach you directly.</p>
            <div className="space-y-4">
              <input
                type="tel"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="e.g., +1-234-567-8900"
                className="w-full px-4 py-3 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                onKeyPress={(e) => e.key === 'Enter' && handlePhoneSubmit()}
              />
              <div className="flex gap-3">
                <button
                  onClick={handlePhoneSubmit}
                  disabled={!phoneInput.trim()}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  Add Phone
                </button>
                <button
                  onClick={() => setShowPhonePrompt(false)}
                  className="flex-1 px-4 py-2 bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-white font-semibold rounded-lg hover:bg-slate-300 dark:hover:bg-slate-600 transition-all"
                >
                  Skip
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* Header */}
      <div className="mb-8">
        <Link href="/dashboard" className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-semibold mb-4">
          ← Back to Dashboard
        </Link>
        <h1 className="text-4xl font-black text-slate-900 dark:text-white mb-2">Edit Your Profile</h1>
        <p className="text-slate-600 dark:text-slate-400">View and edit all your stored resume information</p>
      </div>

      {/* Messages */}
      {error && (
        <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg text-red-800 dark:text-red-300 flex items-start gap-3">
          <span>⚠️</span>
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="mb-6 p-4 bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800 rounded-lg text-green-800 dark:text-green-300 flex items-start gap-3">
          <span>✅</span>
          <span>{success}</span>
        </div>
      )}

      {/* Resume Upload Section */}
      <div className="mb-8">
        <ResumeCard
          resumeUrl={resumeUrl || undefined}
          signedUrl={signedUrl || undefined}
          onResumeUpdated={() => {
            // Refresh profile data after resume upload
            setTimeout(() => window.location.reload(), 1000);
          }}
        />
      </div>

      {/* Personal Information */}
      <Section title="Personal Information" icon="👤" section="personal">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <InputField
            label="Full Name"
            value={editedData.userName}
            onChange={(v) => setEditedData({ ...editedData, userName: v })}
          />
          <InputField
            label="Phone Number"
            value={editedData.phone || ''}
            onChange={(v) => setEditedData({ ...editedData, phone: v })}
            type="tel"
          />
          <InputField
            label="Years of Experience"
            value={editedData.yearsOfExperience}
            onChange={(v) => setEditedData({ ...editedData, yearsOfExperience: v })}
          />
          <InputField
            label="Current Role"
            value={editedData.currentRole}
            onChange={(v) => setEditedData({ ...editedData, currentRole: v })}
          />
          <InputField
            label="Current Company"
            value={editedData.currentCompany}
            onChange={(v) => setEditedData({ ...editedData, currentCompany: v })}
          />
        </div>
      </Section>

      {/* Education */}
      <Section title="Education" icon="🎓" section="education">
        <div className="space-y-6">
          {editedData.education && editedData.education.length > 0 ? (
            editedData.education.map((edu, idx) => (
              <div key={idx} className="p-4 bg-slate-50 dark:bg-slate-700 rounded-lg space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <InputField
                    label="Degree"
                    value={edu.degree}
                    onChange={(v) => {
                      const updated = [...editedData.education];
                      updated[idx].degree = v;
                      setEditedData({ ...editedData, education: updated });
                    }}
                  />
                  <InputField
                    label="Field of Study"
                    value={edu.field}
                    onChange={(v) => {
                      const updated = [...editedData.education];
                      updated[idx].field = v;
                      setEditedData({ ...editedData, education: updated });
                    }}
                  />
                  <InputField
                    label="Institution"
                    value={edu.institution}
                    onChange={(v) => {
                      const updated = [...editedData.education];
                      updated[idx].institution = v;
                      setEditedData({ ...editedData, education: updated });
                    }}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <InputField
                      label="Start Year"
                      value={edu.startYear}
                      onChange={(v) => {
                        const updated = [...editedData.education];
                        updated[idx].startYear = v;
                        setEditedData({ ...editedData, education: updated });
                      }}
                    />
                    <InputField
                      label="End Year"
                      value={edu.endYear}
                      onChange={(v) => {
                        const updated = [...editedData.education];
                        updated[idx].endYear = v;
                        setEditedData({ ...editedData, education: updated });
                      }}
                    />
                  </div>
                </div>
              </div>
            ))
          ) : (
            <p className="text-slate-600 dark:text-slate-400 text-sm">No education information stored yet</p>
          )}
        </div>
      </Section>

      {/* Work Experience */}
      <Section title="Work Experience" icon="💼" section="experience">
        <div className="space-y-6">
          {editedData.jobHistory && editedData.jobHistory.length > 0 ? (
            editedData.jobHistory.map((job, idx) => (
              <div key={idx} className="p-4 bg-slate-50 dark:bg-slate-700 rounded-lg space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <InputField
                    label="Job Title"
                    value={job.title}
                    onChange={(v) => {
                      const updated = [...editedData.jobHistory];
                      updated[idx].title = v;
                      setEditedData({ ...editedData, jobHistory: updated });
                    }}
                  />
                  <InputField
                    label="Company"
                    value={job.company}
                    onChange={(v) => {
                      const updated = [...editedData.jobHistory];
                      updated[idx].company = v;
                      setEditedData({ ...editedData, jobHistory: updated });
                    }}
                  />
                  <InputField
                    label="Start Date (e.g., Jan 2020)"
                    value={job.startDate}
                    onChange={(v) => {
                      const updated = [...editedData.jobHistory];
                      updated[idx].startDate = v;
                      setEditedData({ ...editedData, jobHistory: updated });
                    }}
                  />
                  <InputField
                    label="End Date (or 'Present')"
                    value={job.endDate}
                    onChange={(v) => {
                      const updated = [...editedData.jobHistory];
                      updated[idx].endDate = v;
                      setEditedData({ ...editedData, jobHistory: updated });
                    }}
                  />
                  <InputField
                    label="Location"
                    value={job.location}
                    onChange={(v) => {
                      const updated = [...editedData.jobHistory];
                      updated[idx].location = v;
                      setEditedData({ ...editedData, jobHistory: updated });
                    }}
                  />
                  <InputField
                    label="Duration"
                    value={job.duration}
                    onChange={(v) => {
                      const updated = [...editedData.jobHistory];
                      updated[idx].duration = v;
                      setEditedData({ ...editedData, jobHistory: updated });
                    }}
                  />
                </div>
                <TextAreaField
                  label="Responsibilities"
                  value={job.responsibilities}
                  onChange={(v) => {
                    const updated = [...editedData.jobHistory];
                    updated[idx].responsibilities = v;
                    setEditedData({ ...editedData, jobHistory: updated });
                  }}
                  rows={3}
                />
                <div>
                  <label className="block text-sm font-semibold mb-2 text-slate-900 dark:text-white">Skills Used (comma-separated)</label>
                  <input
                    type="text"
                    value={(job.skillsUsed || []).join(', ')}
                    onChange={(e) => {
                      const updated = [...editedData.jobHistory];
                      updated[idx].skillsUsed = e.target.value.split(',').map(s => s.trim()).filter(Boolean);
                      setEditedData({ ...editedData, jobHistory: updated });
                    }}
                    className="w-full px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            ))
          ) : (
            <p className="text-slate-600 dark:text-slate-400 text-sm">No work experience stored yet</p>
          )}
        </div>
      </Section>

      {/* Skills */}
      <Section title="Skills" icon="🎯" section="skills">
        <div>
          <label className="block text-sm font-semibold mb-2 text-slate-900 dark:text-white">
            Your Skills (comma-separated)
          </label>
          <textarea
            value={(editedData.skills || []).join(', ')}
            onChange={(e) => {
              const skills = e.target.value.split(',').map(s => s.trim()).filter(Boolean);
              setEditedData({ ...editedData, skills });
            }}
            rows={4}
            className="w-full px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          {editedData.skills && editedData.skills.length > 0 && (
            <div className="mt-3">
              <p className="text-sm text-slate-600 dark:text-slate-400 mb-2">Preview:</p>
              <div className="flex flex-wrap gap-2">
                {editedData.skills.map((skill) => (
                  <span key={skill} className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-full text-sm font-medium">
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </Section>

      {/* Projects */}
      <Section title="Projects" icon="🚀" section="projects">
        <div className="space-y-6">
          {editedData.projects && editedData.projects.length > 0 ? (
            editedData.projects.map((project, idx) => (
              <div key={idx} className="p-4 bg-slate-50 dark:bg-slate-700 rounded-lg space-y-3">
                <InputField
                  label="Project Title"
                  value={project.title}
                  onChange={(v) => {
                    const updated = [...editedData.projects];
                    updated[idx].title = v;
                    setEditedData({ ...editedData, projects: updated });
                  }}
                />
                <TextAreaField
                  label="Description"
                  value={project.description}
                  onChange={(v) => {
                    const updated = [...editedData.projects];
                    updated[idx].description = v;
                    setEditedData({ ...editedData, projects: updated });
                  }}
                  rows={3}
                />
                <div>
                  <label className="block text-sm font-semibold mb-2 text-slate-900 dark:text-white">
                    Technologies Used (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={(project.technologiesUsed || []).join(', ')}
                    onChange={(e) => {
                      const updated = [...editedData.projects];
                      updated[idx].technologiesUsed = e.target.value.split(',').map(s => s.trim()).filter(Boolean);
                      setEditedData({ ...editedData, projects: updated });
                    }}
                    className="w-full px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            ))
          ) : (
            <p className="text-slate-600 dark:text-slate-400 text-sm">No projects stored yet</p>
          )}
        </div>
      </Section>

      {/* Achievements */}
      <Section title="Achievements" icon="⭐" section="achievements">
        <div>
          <label className="block text-sm font-semibold mb-2 text-slate-900 dark:text-white">
            Your Achievements (one per line)
          </label>
          <textarea
            value={(editedData.achievements || []).join('\n')}
            onChange={(e) => {
              const achievements = e.target.value.split('\n').map(a => a.trim()).filter(Boolean);
              setEditedData({ ...editedData, achievements });
            }}
            rows={5}
            className="w-full px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          {editedData.achievements && editedData.achievements.length > 0 && (
            <div className="mt-3">
              <p className="text-sm text-slate-600 dark:text-slate-400 mb-2">Preview:</p>
              <ul className="space-y-2">
                {editedData.achievements.map((achievement, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-lg">⭐</span>
                    <span className="text-slate-700 dark:text-slate-300">{achievement}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </Section>

      {/* Links */}
      <Section title="Social Links" icon="🔗" section="links">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <InputField
            label="LinkedIn URL"
            value={editedData.links?.linkedin || ''}
            onChange={(v) => setEditedData({ ...editedData, links: { ...editedData.links, linkedin: v } })}
          />
          <InputField
            label="GitHub URL"
            value={editedData.links?.github || ''}
            onChange={(v) => setEditedData({ ...editedData, links: { ...editedData.links, github: v } })}
          />
          <InputField
            label="Portfolio URL"
            value={editedData.links?.portfolio || ''}
            onChange={(v) => setEditedData({ ...editedData, links: { ...editedData.links, portfolio: v } })}
          />
          <InputField
            label="LeetCode URL"
            value={editedData.links?.leetcode || ''}
            onChange={(v) => setEditedData({ ...editedData, links: { ...editedData.links, leetcode: v } })}
          />
          <InputField
            label="HackerRank URL"
            value={editedData.links?.hackerrank || ''}
            onChange={(v) => setEditedData({ ...editedData, links: { ...editedData.links, hackerrank: v } })}
          />
          <InputField
            label="CodeChef URL"
            value={editedData.links?.codechef || ''}
            onChange={(v) => setEditedData({ ...editedData, links: { ...editedData.links, codechef: v } })}
          />
          <InputField
            label="Codeforces URL"
            value={editedData.links?.codeforces || ''}
            onChange={(v) => setEditedData({ ...editedData, links: { ...editedData.links, codeforces: v } })}
          />
        </div>
      </Section>

      {/* Action Buttons */}
      <div className="flex gap-4 mt-8">
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex-1 px-6 py-4 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 disabled:opacity-50 text-white font-bold rounded-xl transition-all flex items-center justify-center gap-2"
        >
          {saving ? (
            <>
              <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
              Saving...
            </>
          ) : (
            <>
              <span>💾</span> Save Changes
            </>
          )}
        </button>
        <button
          onClick={handleResetChanges}
          disabled={saving}
          className="flex-1 px-6 py-4 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 disabled:opacity-50 text-slate-900 dark:text-white font-bold rounded-xl transition-all flex items-center justify-center gap-2"
        >
          <span>↻</span> Reset Changes
        </button>
        <Link
          href="/dashboard"
          className="flex-1 px-6 py-4 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-white font-bold rounded-xl transition-all flex items-center justify-center gap-2"
        >
          <span>←</span> Back to Dashboard
        </Link>
      </div>
    </div>
  );
}
