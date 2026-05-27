'use client';

import { useAuth } from '@/context/AuthContext';
import { useRouter, usePathname } from 'next/navigation';
import { Send, Search, Bell } from 'lucide-react';

const pageTitles: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/dashboard/generate': 'Generate Outreach',
  '/dashboard/history': 'Outreach Pipeline',
  '/dashboard/gmail': 'Gmail Integration',
  '/dashboard/profile': 'Resume Profile',
  '/dashboard/settings': 'Settings',
};

function getPageTitle(pathname: string): string {
  // Check for dynamic routes
  if (/\/dashboard\/history\/company\/\d+\/job\/\d+/.test(pathname)) return 'Job Workspace';
  if (/\/dashboard\/history\/company\/\d+/.test(pathname)) return 'Company Workspace';

  // Check for static routes
  return Object.entries(pageTitles).find(
    ([path]) => pathname === path || pathname.startsWith(path + '/')
  )?.[1] || 'Dashboard';
}

export default function DashboardNavbar() {
  const { user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const title = getPageTitle(pathname);

  const handleGenerateClick = () => {
    router.push('/dashboard/generate');
  };

  return (
    <nav className="fixed left-0 right-0 top-0 z-40 bg-white dark:bg-slate-900/95 border-b border-slate-200 dark:border-slate-800 backdrop-blur-sm lg:ml-64">
      <div className="px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Left: Title */}
        <h1 className="text-lg font-bold text-slate-900 dark:text-white truncate">
          {title}
        </h1>

        {/* Center: Search */}
        <div className="hidden md:flex flex-1 max-w-sm">
          <div className="relative w-full">
            <input
              type="text"
              placeholder="Search..."
              className="w-full px-4 py-2 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm placeholder-slate-500 dark:placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
            />
            <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
          </div>
        </div>

        {/* Right: Actions & User */}
        <div className="flex items-center gap-3">
          {/* Generate button */}
          <button
            onClick={handleGenerateClick}
            className="hidden sm:inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 text-white font-semibold rounded-lg hover:shadow-lg hover:shadow-blue-500/25 transition-all"
          >
            <Send size={16} />
            <span className="hidden md:inline">Generate</span>
          </button>

          {/* Notifications */}
          <button className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors relative">
            <Bell size={20} className="text-slate-600 dark:text-slate-400" />
            <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
          </button>

          {/* User Avatar */}
          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-full flex items-center justify-center text-white font-bold cursor-pointer hover:shadow-lg hover:shadow-blue-500/30 transition-all">
            {user?.name?.charAt(0)?.toUpperCase() || user?.email?.charAt(0)?.toUpperCase() || 'U'}
          </div>
        </div>
      </div>
    </nav>
  );
}
