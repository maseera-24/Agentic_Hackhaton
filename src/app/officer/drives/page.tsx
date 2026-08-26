'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Briefcase,
  Sparkles,
  Search,
  Building2,
  Calendar,
  Users,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  Filter,
  Plus,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';

interface DriveItem {
  id: string;
  title: string;
  companyName: string;
  companyTier: string;
  role: string;
  packageLpa: number;
  location: string;
  status: string;
  deadline: string;
  driveDate: string;
  applicationCount: number;
  eligibleCount: number;
  shortlistedCount: number;
  requiredSkills: string[];
  minCgpa: number;
  allowedBranches: string[];
  interviewRounds: string[];
  createdAt: string;
}

export default function OfficerDrivesPage() {
  const [drives, setDrives] = useState<DriveItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [refreshing, setRefreshing] = useState(false);

  const fetchDrives = async () => {
    try {
      setRefreshing(true);
      const res = await fetch('/api/officer/drives');
      const json = await res.json();
      if (json.success) {
        setDrives(json.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDrives();
  }, []);

  const filteredDrives = drives.filter((d) => {
    const matchesSearch =
      d.companyName.toLowerCase().includes(search.toLowerCase()) ||
      d.role.toLowerCase().includes(search.toLowerCase()) ||
      d.location.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || d.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
            <Briefcase className="h-5 w-5 text-blue-400" />
            <span>Placement Drives Management</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Active and upcoming campus recruitment drives, company criteria, and application stages.
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          <button
            onClick={fetchDrives}
            disabled={refreshing}
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white transition-colors"
            title="Refresh"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin text-blue-400' : ''}`} />
          </button>

          <Link
            href="/officer/drives/new"
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-medium text-xs shadow-lg shadow-blue-600/30 flex items-center space-x-2 transition-all"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Create Drive with AI</span>
          </Link>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by company, role, or location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-900/90 border border-slate-800 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
          />
        </div>

        <div className="flex items-center space-x-2">
          <Filter className="h-4 w-4 text-slate-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="UPCOMING">Upcoming</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="COMPLETED">Completed</option>
          </select>
        </div>
      </div>

      {/* Drives Grid / Table */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-44 rounded-2xl bg-slate-900/60 border border-slate-800 animate-pulse" />
          ))}
        </div>
      ) : filteredDrives.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredDrives.map((drive) => (
            <div
              key={drive.id}
              className="p-5 rounded-2xl bg-[#0f172a]/90 border border-slate-800 hover:border-slate-700 transition-all space-y-3.5 shadow-lg flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-white text-base">{drive.companyName}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700 font-mono">
                        {drive.companyTier}
                      </span>
                    </div>
                    <div className="text-xs text-blue-400 font-medium mt-0.5">{drive.role}</div>
                  </div>

                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${
                      drive.status === 'ACTIVE'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : drive.status === 'UPCOMING'
                        ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                        : 'bg-slate-800 text-slate-300 border border-slate-700'
                    }`}
                  >
                    {drive.status}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                  <div>
                    Package:{' '}
                    <span className="text-emerald-400 font-mono font-bold">₹{drive.packageLpa} LPA</span>
                  </div>
                  <div>
                    Min CGPA:{' '}
                    <span className="text-white font-mono font-semibold">{drive.minCgpa}</span>
                  </div>
                  <div>
                    Location: <span className="text-slate-300">{drive.location}</span>
                  </div>
                </div>

                {drive.requiredSkills && drive.requiredSkills.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {drive.requiredSkills.slice(0, 4).map((skill, idx) => (
                      <span
                        key={idx}
                        className="text-[10px] px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-slate-300"
                      >
                        {skill}
                      </span>
                    ))}
                    {drive.requiredSkills.length > 4 && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-900 text-slate-500">
                        +{drive.requiredSkills.length - 4} more
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                <div className="flex items-center space-x-3 text-slate-400">
                  <div className="flex items-center space-x-1">
                    <Users className="h-3.5 w-3.5 text-blue-400" />
                    <span>{drive.eligibleCount} Eligible</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                    <span>{drive.applicationCount} Applied</span>
                  </div>
                </div>

                <Link
                  href="/officer/drives"
                  className="text-xs text-blue-400 hover:text-blue-300 flex items-center space-x-1 font-medium"
                >
                  <span>View Details</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="p-12 rounded-2xl bg-[#0f172a]/90 border border-slate-800 text-center space-y-3">
          <Briefcase className="h-8 w-8 text-slate-500 mx-auto" />
          <h3 className="text-sm font-semibold text-white">No placement drives found</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            Upload a company Job Description to create your first autonomous AI-structured placement drive.
          </p>
          <Link
            href="/officer/drives/new"
            className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Create Drive with AI</span>
          </Link>
        </div>
      )}
    </div>
  );
}
