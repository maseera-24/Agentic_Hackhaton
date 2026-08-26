'use client';

import React, { useEffect, useState } from 'react';
import {
  Users2,
  Search,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Mail,
  Building,
  Briefcase,
  Shield,
  Layers,
} from 'lucide-react';

interface PanelItem {
  id: string;
  name: string;
  code: string;
  members: Array<{
    name: string;
    email: string;
    designation: string;
    companyOrDept: string;
  }>;
  specialization: string[];
  maxDailyInterviews: number;
  status: string;
  statusReason?: string;
}

export default function OfficerPanelsPage() {
  const [panels, setPanels] = useState<PanelItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const fetchPanels = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/officer/panels');
      const json = await res.json();
      if (json.success) {
        setPanels(json.data || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPanels();
  }, []);

  const filtered = panels.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.code.toLowerCase().includes(search.toLowerCase()) ||
      p.specialization.some((s) => s.toLowerCase().includes(search.toLowerCase())) ||
      p.members.some((m) => m.name.toLowerCase().includes(search.toLowerCase()));
    const matchesStatus = statusFilter === 'ALL' || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
            <Users2 className="h-5 w-5 text-amber-400" />
            <span>Interview Panel Directory & Capacity Registry</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            12 campus interview panels with member affiliations, domain specializations, and daily load capacity.
          </p>
        </div>

        <button
          onClick={fetchPanels}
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
            placeholder="Search panel, member, or domain specialization..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-900/90 border border-slate-800 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500"
        >
          <option value="ALL">All Panel Statuses</option>
          <option value="ACTIVE">Active Panels</option>
          <option value="UNAVAILABLE">Unavailable Panels</option>
        </select>
      </div>

      {/* Panels Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((panel) => {
          const isUnavailable = panel.status === 'UNAVAILABLE';

          return (
            <div
              key={panel.id}
              className={`p-5 rounded-2xl border transition-all flex flex-col justify-between space-y-4 ${
                isUnavailable
                  ? 'bg-amber-950/20 border-amber-500/30'
                  : 'bg-[#0f172a]/90 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-bold text-white text-sm block">{panel.name}</span>
                    <span className="font-mono text-[10px] text-slate-400">{panel.code}</span>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${
                      isUnavailable
                        ? 'bg-red-500/20 text-red-300 border border-red-500/30'
                        : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    }`}
                  >
                    {panel.status}
                  </span>
                </div>

                {isUnavailable && panel.statusReason && (
                  <div className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 text-[11px] flex items-start space-x-1.5">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                    <span>{panel.statusReason}</span>
                  </div>
                )}

                {/* Specializations */}
                <div className="flex flex-wrap gap-1.5">
                  {panel.specialization.map((spec, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-800 text-[10px] text-slate-300 font-medium"
                    >
                      {spec}
                    </span>
                  ))}
                </div>

                {/* Members */}
                <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
                  <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block">
                    Panel Members ({panel.members.length})
                  </span>
                  {panel.members.map((m, i) => (
                    <div key={i} className="text-xs">
                      <div className="font-medium text-slate-200">{m.name}</div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {m.designation} • {m.companyOrDept}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800/60 flex items-center justify-between text-[11px] text-slate-400 font-mono">
                <span>Daily Max: {panel.maxDailyInterviews} slots</span>
                <span className="text-blue-400">Campus Verified</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
