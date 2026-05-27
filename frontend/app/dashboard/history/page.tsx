'use client';

import { useEffect, useState } from 'react';
import { companyApi } from '@/lib/api';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import CompanyCard from '@/components/crm/CompanyCard';
import SearchFilterBar from '@/components/crm/SearchFilterBar';

interface CompanyStats {
  id: number;
  name: string;
  job_count: number;
  recruiter_count: number;
  outreach_count: number;
  last_activity: string;
}

export default function HistoryPage() {
  const [companies, setCompanies] = useState<CompanyStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<'lastActivity' | 'outreachCount' | 'recruiterCount' | 'name'>('lastActivity');
  const [view, setView] = useState<'grid' | 'list'>('grid');

  useEffect(() => {
    const fetchCompanies = async () => {
      try {
        const response = await companyApi.getAll();
        console.log('API Response:', response);
        console.log('Response data:', response.data);
        console.log('Response data.data:', response.data?.data);
        const companiesData = response.data?.data || response.data || [];
        console.log('Companies extracted:', companiesData);
        setCompanies(Array.isArray(companiesData) ? companiesData : []);
      } catch (err) {
        console.error('Failed to fetch companies:', err);
        setCompanies([]);
      } finally {
        setLoading(false);
      }
    };

    fetchCompanies();
  }, []);

  const filteredCompanies = companies.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase())
  );

  const sortedCompanies = [...filteredCompanies].sort((a, b) => {
    switch (sort) {
      case 'lastActivity':
        return new Date(b.last_activity).getTime() - new Date(a.last_activity).getTime();
      case 'outreachCount':
        return b.outreach_count - a.outreach_count;
      case 'recruiterCount':
        return b.recruiter_count - a.recruiter_count;
      case 'name':
        return a.name.localeCompare(b.name);
      default:
        return 0;
    }
  });

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <div className="flex items-center gap-4">
        <Link
          href="/dashboard"
          className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
        >
          <ArrowLeft size={20} className="text-slate-600 dark:text-slate-400" />
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Outreach Pipeline</h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">Manage your companies and opportunities</p>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      ) : companies.length === 0 ? (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-12 text-center">
          <p className="text-4xl mb-4">🏢</p>
          <h3 className="font-semibold text-slate-900 dark:text-white mb-2">No companies yet</h3>
          <p className="text-slate-600 dark:text-slate-400 mb-4">Start generating outreach emails to see your pipeline</p>
          <Link
            href="/dashboard/generate"
            className="inline-block px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 text-white font-bold rounded-lg hover:shadow-lg transition-all"
          >
            Generate Your First Email
          </Link>
        </div>
      ) : (
        <>
          <SearchFilterBar
            search={search}
            onSearchChange={setSearch}
            sort={sort}
            onSortChange={(value) => setSort(value as 'lastActivity' | 'outreachCount' | 'recruiterCount' | 'name')}
            view={view}
            onViewChange={setView}
            sortOptions={[
              { value: 'lastActivity', label: 'Last Activity' },
              { value: 'outreachCount', label: 'Most Emails' },
              { value: 'recruiterCount', label: 'Most Recruiters' },
              { value: 'name', label: 'Name A-Z' }
            ]}
          />

          {view === 'grid' ? (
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
              {sortedCompanies.map((company) => (
                <CompanyCard
                  key={company.id}
                  id={company.id}
                  name={company.name}
                  job_count={company.job_count}
                  recruiter_count={company.recruiter_count}
                  outreach_count={company.outreach_count}
                  last_activity={company.last_activity}
                />
              ))}
            </motion.div>
          ) : (
            <motion.div
              className="space-y-2"
              initial="hidden"
              animate="visible"
              variants={{
                hidden: { opacity: 0 },
                visible: {
                  opacity: 1,
                  transition: {
                    staggerChildren: 0.03
                  }
                }
              }}
            >
              {sortedCompanies.map((company) => (
                <Link key={company.id} href={`/dashboard/history/company/${company.id}`}>
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-4 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:border-blue-300 dark:hover:border-blue-600 transition-all"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold text-slate-900 dark:text-white">{company.name}</h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                          {company.job_count} job{company.job_count !== 1 ? 's' : ''} • {company.outreach_count} email{company.outreach_count !== 1 ? 's' : ''} • {company.recruiter_count} recruiter{company.recruiter_count !== 1 ? 's' : ''}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                </Link>
              ))}
            </motion.div>
          )}
        </>
      )}
    </motion.div>
  );
}
