'use client';

import React, { useEffect, useState } from 'react';
import {
  GraduationCap,
  Search,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Award,
  BookOpen,
  Briefcase,
  Layers,
  Filter,
} from 'lucide-react';

interface StudentItem {
  id: string;
  name: string;
  email: string;
  phone: string;
  usn: string;
  branch: string;
  graduationYear: number;
  cgpa: number;
  activeBacklogs: number;
  isPlaced: boolean;
  placedCompany?: string;
  placedPackageLpa?: number;
  skillsCount: number;
  skills: Array<{ name: string; proficiency: number }>;
  placementReadinessScore: number;
}

export default function OfficerStudentsPage() {
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const fetchStudents = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/officer/students');
      const json = await res.json();
      if (json.success) {
        setStudents(json.data || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, []);

  const branches = Array.from(new Set(students.map((s) => s.branch)));

  const filtered = students.filter((s) => {
    const matchesSearch =
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.usn.toLowerCase().includes(search.toLowerCase()) ||
      s.skills.some((sk) => sk.name.toLowerCase().includes(search.toLowerCase()));
    const matchesBranch = branchFilter === 'ALL' || s.branch === branchFilter;
    const matchesStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'PLACED' && s.isPlaced) ||
      (statusFilter === 'UNPLACED' && !s.isPlaced);
    return matchesSearch && matchesBranch && matchesStatus;
  });

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
            <GraduationCap className="h-5 w-5 text-blue-400" />
            <span>Student Academic Roster & Placement Directory</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            52 verified student profiles with CGPA, backlogs, verified skills, and placement offers.
          </p>
        </div>

        <button
          onClick={fetchStudents}
          disabled={loading}
          className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white self-start sm:self-auto"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search student name, USN, or verified skill..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-900/90 border border-slate-800 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
          />
        </div>

        <select
          value={branchFilter}
          onChange={(e) => setBranchFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="ALL">All Academic Branches</option>
          {branches.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="ALL">All Placement Statuses</option>
          <option value="PLACED">Placed Students</option>
          <option value="UNPLACED">Seeking Placement</option>
        </select>
      </div>

      {/* Table */}
      <div className="rounded-2xl bg-[#0f172a]/90 border border-slate-800 shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/90 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">Student & USN</th>
                <th className="py-3 px-4">Academic Branch</th>
                <th className="py-3 px-3 text-center">CGPA</th>
                <th className="py-3 px-3 text-center">Backlogs</th>
                <th className="py-3 px-4">Verified Skills</th>
                <th className="py-3 px-3 text-center">Readiness</th>
                <th className="py-3 px-4 text-right">Placement Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filtered.map((s) => (
                <tr key={s.id} className="hover:bg-slate-800/40">
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-white">{s.name}</div>
                    <div className="text-[10px] text-slate-400 font-mono">{s.usn}</div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="text-slate-300 truncate max-w-[180px]">{s.branch}</div>
                    <div className="text-[10px] text-slate-500 font-mono">Class of {s.graduationYear}</div>
                  </td>
                  <td className="py-3.5 px-3 text-center font-mono font-bold text-white">
                    {s.cgpa.toFixed(2)}
                  </td>
                  <td className="py-3.5 px-3 text-center font-mono">
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                        s.activeBacklogs === 0
                          ? 'bg-emerald-500/10 text-emerald-400'
                          : 'bg-red-500/10 text-red-400'
                      }`}
                    >
                      {s.activeBacklogs}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex flex-wrap gap-1 max-w-xs">
                      {s.skills.slice(0, 3).map((sk, i) => (
                        <span
                          key={i}
                          className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-[10px] text-slate-300"
                        >
                          {sk.name}
                        </span>
                      ))}
                      {s.skills.length > 3 && (
                        <span className="text-[10px] text-slate-500 self-center">
                          +{s.skills.length - 3}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-3.5 px-3 text-center">
                    <div className="font-mono text-[11px] font-bold text-blue-400">
                      {s.placementReadinessScore}%
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    {s.isPlaced ? (
                      <div>
                        <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 uppercase tracking-wider">
                          Placed
                        </span>
                        <div className="text-[10px] text-slate-300 font-semibold mt-0.5">
                          {s.placedCompany} (₹{s.placedPackageLpa} LPA)
                        </div>
                      </div>
                    ) : (
                      <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-slate-800 text-slate-400 uppercase tracking-wider">
                        In Process
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
