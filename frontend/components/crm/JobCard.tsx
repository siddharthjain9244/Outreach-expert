'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ExternalLink } from 'lucide-react';

interface JobCardProps {
  id: number;
  companyId: number;
  position: string;
  location: string;
  job_url: string | null;
  recruiter_count: number;
  outreach_count: number;
  last_activity: string;
}

export default function JobCard({
  id,
  companyId,
  position,
  location,
  job_url,
  recruiter_count,
  outreach_count,
  last_activity
}: JobCardProps) {
  return (
    <Link href={`/dashboard/history/company/${companyId}/job/${id}`}>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        whileHover={{ y: -2 }}
        className="p-6 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:border-blue-300 dark:hover:border-blue-600 transition-all cursor-pointer"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1">
            <h3 className="font-semibold text-slate-900 dark:text-white">{position}</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{location}</p>
            {job_url && (
              <a
                href={job_url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1 mt-2 text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700"
              >
                <ExternalLink size={12} />
                View Job
              </a>
            )}
            <div className="mt-3 flex gap-3 text-xs">
              <div>
                <div className="text-slate-600 dark:text-slate-400">Recruiters</div>
                <div className="font-semibold text-slate-900 dark:text-white">{recruiter_count}</div>
              </div>
              <div>
                <div className="text-slate-600 dark:text-slate-400">Emails</div>
                <div className="font-semibold text-slate-900 dark:text-white">{outreach_count}</div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </Link>
  );
}
