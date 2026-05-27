'use client';

import { useEffect, useState } from 'react';
import { companyApi } from '@/lib/api';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import JobCard from '@/components/crm/JobCard';
import SearchFilterBar from '@/components/crm/SearchFilterBar';

interface Company {
  id: number;
  name: string;
}

interface Job {
  id: number;
  position: string;
  location: string;
  job_url: string | null;
  recruiter_count: number;
  outreach_count: number;
  last_activity: string;
}

export default function CompanyWorkspace() {
  const params = useParams();
  const companyId = parseInt(params.id as string);

  const [company, setCompany] = useState<Company | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sort, setSortBy] = useState<'lastActivity' | 'outreachCount'>('lastActivity');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [companyRes, jobsRes] = await Promise.all([
          companyApi.getById(companyId),
          companyApi.getJobs(companyId)
        ]);
        setCompany(companyRes.data?.data || companyRes.data);
        const jobsData = jobsRes.data?.data || jobsRes.data || [];
        setJobs(Array.isArray(jobsData) ? jobsData : []);
      } catch (err) {
        console.error('Failed to fetch company data:', err);
        setJobs([]);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [companyId]);

  const filteredJobs = jobs.filter((j) =>
    j.position.toLowerCase().includes(search.toLowerCase()) ||
    j.location.toLowerCase().includes(search.toLowerCase())
  );

  const sortedJobs = [...filteredJobs].sort((a, b) => {
    switch (sort) {
      case 'lastActivity':
        return new Date(b.last_activity).getTime() - new Date(a.last_activity).getTime();
      case 'outreachCount':
        return b.outreach_count - a.outreach_count;
      default:
        return 0;
    }
  });

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
        <Link href="/dashboard/history" className="hover:text-slate-900 dark:hover:text-white">
          History
        </Link>
        <span>/</span>
        <span className="text-slate-900 dark:text-white font-medium">{company?.name}</span>
      </div>

      <div className="flex items-center gap-4">
        <Link
          href="/dashboard/history"
          className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
        >
          <ArrowLeft size={20} className="text-slate-600 dark:text-slate-400" />
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">{company?.name}</h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">{jobs.length} job opportunities</p>
        </div>
      </div>

      {jobs.length === 0 ? (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-12 text-center">
          <p className="text-4xl mb-4">💼</p>
          <h3 className="font-semibold text-slate-900 dark:text-white mb-2">No job opportunities yet</h3>
          <p className="text-slate-600 dark:text-slate-400">Generate outreach emails to see opportunities for this company</p>
        </div>
      ) : (
        <>
          <SearchFilterBar
            search={search}
            onSearchChange={setSearch}
            sort={sort}
            onSortChange={(value) => setSortBy(value as 'lastActivity' | 'outreachCount')}
            sortOptions={[
              { value: 'lastActivity', label: 'Last Activity' },
              { value: 'outreachCount', label: 'Most Emails' }
            ]}
          />

          <motion.div
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
            initial="hidden"
            animate="visible"
            variants={{
              hidden: { opacity: 0 },
              visible: {
                opacity: 1,
                transition: {
                  staggerChildren: 0.05
                }
              }
            }}
          >
            {sortedJobs.map((job) => (
              <JobCard
                key={job.id}
                id={job.id}
                companyId={companyId}
                position={job.position}
                location={job.location}
                job_url={job.job_url}
                recruiter_count={job.recruiter_count}
                outreach_count={job.outreach_count}
                last_activity={job.last_activity}
              />
            ))}
          </motion.div>
        </>
      )}
    </motion.div>
  );
}
