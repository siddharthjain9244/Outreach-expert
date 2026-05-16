'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';

interface ResumeData {
  userName: string;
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
    [key: string]: string | undefined;
  };
}

interface ResumeReviewCardProps {
  data: ResumeData;
  isEditing: boolean;
  onUpdate: (field: string, value: any) => void;
}

export default function ResumeReviewCard({ data, isEditing, onUpdate }: ResumeReviewCardProps) {
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    basic: true,
    experience: true,
    skills: true,
    projects: false,
    achievements: false,
    links: false
  });

  const toggleSection = (section: string) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const SectionHeader = ({ title, icon, section }: { title: string; icon: string; section: string }) => (
    <button
      onClick={() => toggleSection(section)}
      className="w-full flex items-center gap-3 p-4 bg-gradient-to-r from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-700 hover:from-blue-50 hover:to-cyan-50 dark:hover:from-slate-700 dark:hover:to-slate-600 transition-all rounded-lg"
    >
      <span className="text-2xl">{icon}</span>
      <span className="flex-1 font-bold text-lg text-left text-slate-900 dark:text-white">{title}</span>
      <span className={`text-xl transition-transform ${expandedSections[section] ? 'rotate-180' : ''}`}>
        ▼
      </span>
    </button>
  );

  return (
    <div className="space-y-4">
      {/* Basic Info Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden"
      >
        <SectionHeader title="Basic Information" icon="👤" section="basic" />
        {expandedSections.basic && (
          <div className="p-6 space-y-4 border-t border-slate-200 dark:border-slate-700">
            <div>
              <label className="block text-sm font-semibold mb-2 text-slate-900 dark:text-white">Full Name</label>
              {isEditing ? (
                <input
                  type="text"
                  value={data.userName}
                  onChange={(e) => onUpdate('userName', e.target.value)}
                  className="w-full px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              ) : (
                <p className="text-slate-700 dark:text-slate-300">{data.userName || '—'}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-semibold mb-2 text-slate-900 dark:text-white">Current Role</label>
              {isEditing ? (
                <input
                  type="text"
                  value={data.currentRole}
                  onChange={(e) => onUpdate('currentRole', e.target.value)}
                  className="w-full px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              ) : (
                <p className="text-slate-700 dark:text-slate-300">{data.currentRole || '—'}</p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold mb-2 text-slate-900 dark:text-white">Company</label>
                {isEditing ? (
                  <input
                    type="text"
                    value={data.currentCompany}
                    onChange={(e) => onUpdate('currentCompany', e.target.value)}
                    className="w-full px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                ) : (
                  <p className="text-slate-700 dark:text-slate-300">{data.currentCompany || '—'}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-semibold mb-2 text-slate-900 dark:text-white">Years of Experience</label>
                {isEditing ? (
                  <input
                    type="text"
                    value={data.yearsOfExperience}
                    onChange={(e) => onUpdate('yearsOfExperience', e.target.value)}
                    className="w-full px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                ) : (
                  <p className="text-slate-700 dark:text-slate-300">{data.yearsOfExperience || '—'}</p>
                )}
              </div>
            </div>
          </div>
        )}
      </motion.div>

      {/* Experience Section - BEAUTIFIED */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden"
      >
        <SectionHeader title="Work Experience" icon="💼" section="experience" />
        {expandedSections.experience && (
          <div className="p-6 space-y-6 border-t border-slate-200 dark:border-slate-700">
            {data.jobHistory && data.jobHistory.length > 0 ? (
              data.jobHistory.map((job, idx) => (
                <div key={idx} className="p-5 bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-700/50 dark:to-slate-700/30 rounded-xl border border-slate-200 dark:border-slate-600 space-y-4 hover:shadow-lg transition-shadow">
                  {/* Job Title & Company */}
                  <div>
                    <div className="flex items-start justify-between gap-4 mb-2">
                      <div className="flex-1">
                        {isEditing ? (
                          <input
                            type="text"
                            value={job.title}
                            onChange={(e) => {
                              const updated = [...data.jobHistory];
                              updated[idx].title = e.target.value;
                              onUpdate('jobHistory', updated);
                            }}
                            placeholder="Job Title"
                            className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold"
                          />
                        ) : (
                          <h3 className="text-lg font-bold text-slate-900 dark:text-white">{job.title}</h3>
                        )}
                      </div>
                      <span className="px-3 py-1 bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 rounded-full text-sm font-semibold whitespace-nowrap">
                        {job.duration}
                      </span>
                    </div>

                    {isEditing ? (
                      <input
                        type="text"
                        value={job.company}
                        onChange={(e) => {
                          const updated = [...data.jobHistory];
                          updated[idx].company = e.target.value;
                          onUpdate('jobHistory', updated);
                        }}
                        placeholder="Company"
                        className="w-full px-3 py-1 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                      />
                    ) : (
                      <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                        {job.company} {job.location && `• ${job.location}`}
                      </p>
                    )}
                  </div>

                  {/* Dates */}
                  <div className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-2">
                    <span>📅</span>
                    {isEditing ? (
                      <div className="flex gap-2 w-full">
                        <input
                          type="text"
                          value={job.startDate}
                          onChange={(e) => {
                            const updated = [...data.jobHistory];
                            updated[idx].startDate = e.target.value;
                            onUpdate('jobHistory', updated);
                          }}
                          placeholder="Start Date"
                          className="flex-1 px-2 py-1 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs"
                        />
                        <span>→</span>
                        <input
                          type="text"
                          value={job.endDate}
                          onChange={(e) => {
                            const updated = [...data.jobHistory];
                            updated[idx].endDate = e.target.value;
                            onUpdate('jobHistory', updated);
                          }}
                          placeholder="End Date"
                          className="flex-1 px-2 py-1 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs"
                        />
                      </div>
                    ) : (
                      <span>{job.startDate} → {job.endDate}</span>
                    )}
                  </div>

                  {/* Responsibilities - Formatted as bullet points */}
                  {job.responsibilities && (
                    <div>
                      <label className="block text-xs font-semibold mb-3 text-slate-700 dark:text-slate-300">Responsibilities</label>
                      {isEditing ? (
                        <textarea
                          value={job.responsibilities}
                          onChange={(e) => {
                            const updated = [...data.jobHistory];
                            updated[idx].responsibilities = e.target.value;
                            onUpdate('jobHistory', updated);
                          }}
                          placeholder="Enter responsibilities (use • for bullet points, separate with newlines)"
                          rows={5}
                          className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm font-mono"
                        />
                      ) : (
                        <div className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                          {job.responsibilities
                            .split('\n')
                            .filter(line => line.trim())
                            .map((line, i) => {
                              const cleanedLine = line.trim().replace(/^[•\-\*]\s*/, '');
                              return (
                                <div key={i} className="flex gap-3 items-start">
                                  <span className="text-blue-500 font-bold flex-shrink-0 mt-0.5">•</span>
                                  <span className="leading-relaxed">{cleanedLine}</span>
                                </div>
                              );
                            })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Skills Used */}
                  {job.skillsUsed && job.skillsUsed.length > 0 && (
                    <div>
                      <label className="block text-xs font-semibold mb-2 text-slate-700 dark:text-slate-300">Skills Used</label>
                      <div className="flex flex-wrap gap-2">
                        {job.skillsUsed.map((skill, i) => (
                          <span
                            key={i}
                            className="px-2 py-1 bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 rounded-lg text-xs font-medium"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))
            ) : (
              <p className="text-slate-500 dark:text-slate-400">No work experience found</p>
            )}
          </div>
        )}
      </motion.div>

      {/* Skills Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden"
      >
        <SectionHeader title="Skills" icon="🎯" section="skills" />
        {expandedSections.skills && (
          <div className="p-6 border-t border-slate-200 dark:border-slate-700 space-y-4">
            {data.skills && data.skills.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {data.skills.map((skill, idx) => (
                  <span
                    key={idx}
                    className="px-4 py-2 bg-gradient-to-r from-blue-500/10 to-cyan-500/10 text-blue-700 dark:text-blue-300 rounded-full text-sm font-medium border border-blue-200 dark:border-blue-800 hover:shadow-md transition-shadow"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-slate-500 dark:text-slate-400">No skills found</p>
            )}
            {isEditing && (
              <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
                <textarea
                  value={data.skills.join(', ')}
                  onChange={(e) => onUpdate('skills', e.target.value.split(',').map(s => s.trim()).filter(s => s))}
                  placeholder="Add skills (comma-separated)"
                  className="w-full px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                />
              </div>
            )}
          </div>
        )}
      </motion.div>

      {/* Projects Section */}
      {data.projects && data.projects.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden"
        >
          <SectionHeader title="Projects" icon="🚀" section="projects" />
          {expandedSections.projects && (
            <div className="p-6 space-y-4 border-t border-slate-200 dark:border-slate-700">
              {data.projects.map((project, idx) => (
                <div key={idx} className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-lg space-y-3">
                  <div>
                    <h4 className="font-semibold text-slate-900 dark:text-white">{project.title}</h4>
                    {project.description && (
                      <div className="space-y-2 text-sm text-slate-700 dark:text-slate-300 mt-2">
                        {project.description
                          .split('\n')
                          .filter(line => line.trim())
                          .map((line, i) => {
                            const cleanedLine = line.trim().replace(/^[•\-\*]\s*/, '');
                            return (
                              <div key={i} className="flex gap-3 items-start">
                                <span className="text-blue-500 font-bold flex-shrink-0 mt-0.5">•</span>
                                <span className="leading-relaxed">{cleanedLine}</span>
                              </div>
                            );
                          })}
                      </div>
                    )}
                  </div>
                  {project.technologiesUsed && project.technologiesUsed.length > 0 && (
                    <div>
                      <label className="block text-xs font-semibold mb-2 text-slate-700 dark:text-slate-300">Skills Used</label>
                      <div className="flex flex-wrap gap-2">
                        {project.technologiesUsed.map((tech, i) => (
                          <span key={i} className="px-3 py-1 bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-300 rounded-lg text-xs font-medium">
                            {tech}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </motion.div>
      )}

      {/* Achievements Section */}
      {data.achievements && data.achievements.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden"
        >
          <SectionHeader title="Achievements" icon="⭐" section="achievements" />
          {expandedSections.achievements && (
            <div className="p-6 border-t border-slate-200 dark:border-slate-700 space-y-2">
              {data.achievements.map((achievement, idx) => (
                <div key={idx} className="flex gap-3 text-sm text-slate-700 dark:text-slate-300">
                  <span className="text-lg flex-shrink-0">✨</span>
                  <span>{achievement}</span>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      )}

      {/* Links Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden"
      >
        <SectionHeader title="Links & Profiles" icon="🔗" section="links" />
        {expandedSections.links && (
          <div className="p-6 space-y-3 border-t border-slate-200 dark:border-slate-700">
            {Object.entries(data.links)
              .filter(([, value]) => value)
              .map(([key, value]) => (
                <div key={key}>
                  <label className="block text-sm font-semibold mb-1 text-slate-900 dark:text-white capitalize">
                    {key}
                  </label>
                  {isEditing ? (
                    <input
                      type="text"
                      value={value || ''}
                      onChange={(e) => onUpdate('links', { ...data.links, [key]: e.target.value })}
                      placeholder={`Add your ${key} URL`}
                      className="w-full px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                    />
                  ) : (
                    <p className="text-slate-700 dark:text-slate-300 truncate">
                      <a href={value} target="_blank" rel="noopener noreferrer" className="text-blue-600 dark:text-blue-400 hover:underline">
                        {value}
                      </a>
                    </p>
                  )}
                </div>
              ))}
          </div>
        )}
      </motion.div>
    </div>
  );
}
