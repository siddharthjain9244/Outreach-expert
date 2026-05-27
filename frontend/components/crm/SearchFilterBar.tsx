'use client';

import { Search, Grid3x3, List } from 'lucide-react';

interface SortOption {
  value: string;
  label: string;
}

interface SearchFilterBarProps {
  search: string;
  onSearchChange: (value: string) => void;
  sort?: string;
  onSortChange?: (value: string) => void;
  sortOptions?: SortOption[];
  view?: 'grid' | 'list';
  onViewChange?: (value: 'grid' | 'list') => void;
}

export default function SearchFilterBar({
  search,
  onSearchChange,
  sort,
  onSortChange,
  sortOptions = [],
  view,
  onViewChange
}: SearchFilterBarProps) {
  return (
    <div className="flex gap-3 items-center flex-wrap">
      <div className="flex-1 min-w-64 relative">
        <Search size={16} className="absolute left-3 top-3 text-slate-400" />
        <input
          type="text"
          placeholder="Search..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full pl-10 pr-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
        />
      </div>

      {sortOptions.length > 0 && onSortChange && (
        <select
          value={sort || ''}
          onChange={(e) => onSortChange(e.target.value)}
          className="px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
        >
          {sortOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      )}

      {onViewChange && (
        <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 rounded-lg p-1">
          <button
            onClick={() => onViewChange('grid')}
            className={`p-2 rounded transition-colors ${
              view === 'grid'
                ? 'bg-white dark:bg-slate-700 text-blue-600'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Grid3x3 size={18} />
          </button>
          <button
            onClick={() => onViewChange('list')}
            className={`p-2 rounded transition-colors ${
              view === 'list'
                ? 'bg-white dark:bg-slate-700 text-blue-600'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <List size={18} />
          </button>
        </div>
      )}
    </div>
  );
}
