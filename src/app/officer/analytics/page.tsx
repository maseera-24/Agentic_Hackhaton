'use client';

import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  TrendingUp,
  Award,
  Users,
  Building2,
  Briefcase,
  Layers,
  ArrowUpRight,
  ShieldCheck,
  Sparkles,
  RefreshCw,
  PieChart,
  Percent,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';

interface AnalyticsData {
  overview: {
    totalStudents: number;
    totalPlaced: number;
    overallPlacementRate: number;
    highestPackageLpa: number;
    averagePackageLpa: number;
    medianPackageLpa: number;
    totalDrivesConducted: number;
    activeDrivesCount: number;
    totalOffersReleased: number;
  };
  branchMetrics: Array<{
    branch: string;
    totalStudents: number;
    placedStudents: number;
    placementRate: number;
    avgPackageLpa: number;
    topPackageLpa: number;
  }>;
  funnelMetrics: Array<{
    stage: string;
    count: number;
    percentage: number;
  }>;
  salaryTiers: Array<{
    tier: string;
    range: string;
    count: number;
    percentage: number;
  }>;
  skillGaps: Array<{
    skillName: string;
    category: string;
    demandCount: number;
    avgOfferedPackageLpa: number;
    studentsProficientCount: number;
    skillGapPercentage: number;
  }>;
}

export default function OfficerAnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch('/api/officer/analytics');
      const json = await res.json();
      if (json.success) {
        setData(json.data);
      } else {
        setError(json.error || 'Failed to load analytics.');
      }
    } catch {
      setError('Network error loading analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
            <BarChart3 className="h-5 w-5 text-purple-400" />
            <span>Institutional Placement & Skill Intelligence</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time conversion metrics, branch performance breakdowns, recruitment funnel telemetry, and skill gaps.
          </p>
        </div>

        <button
          onClick={fetchAnalytics}
          disabled={loading}
          className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-semibold text-slate-200 hover:text-white flex items-center space-x-2 self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Analytics</span>
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs">
          {error}
        </div>
      )}

      {/* Overview Metric Cards */}
      {data && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-[#0f172a]/90 border border-slate-800 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold text-purple-400 uppercase tracking-wider">
                  Placement Rate
                </span>
                <Percent className="h-3.5 w-3.5 text-purple-400" />
              </div>
              <div className="text-2xl font-bold text-white font-mono">
                {data.overview.overallPlacementRate}%
              </div>
              <span className="text-[11px] text-slate-500 block">
                {data.overview.totalPlaced} of {data.overview.totalStudents} students placed
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-[#0f172a]/90 border border-slate-800 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold text-emerald-400 uppercase tracking-wider">
                  Highest Package
                </span>
                <Award className="h-3.5 w-3.5 text-emerald-400" />
              </div>
              <div className="text-2xl font-bold text-emerald-400 font-mono">
                ₹{data.overview.highestPackageLpa} LPA
              </div>
              <span className="text-[11px] text-slate-500 block">FinEdge Global Quant Systems</span>
            </div>

            <div className="p-4 rounded-2xl bg-[#0f172a]/90 border border-slate-800 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold text-blue-400 uppercase tracking-wider">
                  Average Package
                </span>
                <TrendingUp className="h-3.5 w-3.5 text-blue-400" />
              </div>
              <div className="text-2xl font-bold text-blue-400 font-mono">
                ₹{data.overview.averagePackageLpa} LPA
              </div>
              <span className="text-[11px] text-slate-500 block">
                Median: ₹{data.overview.medianPackageLpa} LPA
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-[#0f172a]/90 border border-slate-800 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold text-amber-400 uppercase tracking-wider">
                  Total Offers Released
                </span>
                <Briefcase className="h-3.5 w-3.5 text-amber-400" />
              </div>
              <div className="text-2xl font-bold text-amber-400 font-mono">
                {data.overview.totalOffersReleased}
              </div>
              <span className="text-[11px] text-slate-500 block">
                Across {data.overview.totalDrivesConducted} recruitment drives
              </span>
            </div>
          </div>

          {/* Grid Layout: Branch Performance & Recruitment Funnel */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Branch-wise Placement Table */}
            <div className="lg:col-span-2 rounded-2xl bg-[#0f172a]/90 border border-slate-800 shadow-xl p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center space-x-2">
                  <Layers className="h-4 w-4 text-purple-400" />
                  <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                    Branch-Wise Placement Performance
                  </h2>
                </div>
                <span className="text-xs text-slate-400 font-mono">52 Registered Students</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900/90 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                    <tr>
                      <th className="py-2.5 px-3">Branch</th>
                      <th className="py-2.5 px-3 text-center">Placed / Total</th>
                      <th className="py-2.5 px-3">Placement Rate</th>
                      <th className="py-2.5 px-3">Avg CTC</th>
                      <th className="py-2.5 px-3 text-right">Top CTC</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {data.branchMetrics.map((b, idx) => (
                      <tr key={idx} className="hover:bg-slate-800/40">
                        <td className="py-3 px-3">
                          <div className="font-semibold text-white truncate max-w-xs">{b.branch}</div>
                        </td>
                        <td className="py-3 px-3 text-center font-mono text-slate-300">
                          {b.placedStudents} / {b.totalStudents}
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex items-center space-x-2">
                            <div className="flex-1 bg-slate-800 h-2 rounded-full overflow-hidden min-w-[60px]">
                              <div
                                className="bg-gradient-to-r from-purple-500 to-indigo-500 h-full rounded-full"
                                style={{ width: `${b.placementRate}%` }}
                              />
                            </div>
                            <span className="font-mono text-[11px] font-bold text-white">
                              {b.placementRate}%
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-3 font-mono text-emerald-400">
                          ₹{b.avgPackageLpa} LPA
                        </td>
                        <td className="py-3 px-3 font-mono text-white font-semibold text-right">
                          ₹{b.topPackageLpa} LPA
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Salary Tier Breakdown */}
            <div className="rounded-2xl bg-[#0f172a]/90 border border-slate-800 shadow-xl p-5 space-y-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center space-x-2 border-b border-slate-800 pb-3">
                  <PieChart className="h-4 w-4 text-emerald-400" />
                  <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                    Salary Tier Distribution
                  </h2>
                </div>

                <div className="space-y-4 mt-4">
                  {data.salaryTiers.map((t, idx) => (
                    <div key={idx} className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-white">{t.tier}</span>
                        <span className="font-mono text-emerald-400 font-bold">{t.range}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className="flex-1 bg-slate-800 h-2 rounded-full overflow-hidden">
                          <div
                            className="bg-emerald-500 h-full rounded-full"
                            style={{ width: `${t.percentage}%` }}
                          />
                        </div>
                        <span className="text-[10px] font-mono text-slate-400">{t.percentage}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-300 text-xs mt-4">
                <div className="font-bold flex items-center space-x-1.5">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>AI Insight</span>
                </div>
                <p className="text-[11px] text-purple-200/80 mt-1">
                  60% of active drives belong to Tier 1 (₹15+ LPA) with highest demand in Distributed Systems and Cloud Architecture.
                </p>
              </div>
            </div>
          </div>

          {/* Recruitment Funnel Telemetry */}
          <div className="rounded-2xl bg-[#0f172a]/90 border border-slate-800 shadow-xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-2">
                <TrendingUp className="h-4 w-4 text-blue-400" />
                <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                  Autonomous Recruitment Funnel Telemetry
                </h2>
              </div>
              <span className="text-xs text-slate-400">Campus-Wide Conversion</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {data.funnelMetrics.map((stage, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 text-center space-y-1 relative"
                >
                  <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block truncate">
                    {stage.stage}
                  </span>
                  <div className="text-xl font-bold text-white font-mono">{stage.count}</div>
                  <span className="text-[10px] text-blue-400 font-semibold block">
                    {stage.percentage}% of applications
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Skill Gap Analysis Matrix */}
          <div className="rounded-2xl bg-[#0f172a]/90 border border-slate-800 shadow-xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-2">
                <Award className="h-4 w-4 text-amber-400" />
                <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                  Campus Skill Gap & Industry Demand Matrix
                </h2>
              </div>
              <span className="text-xs text-amber-400 font-medium">Curriculum Intervention Priority</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {data.skillGaps.slice(0, 6).map((skill, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="font-bold text-white text-xs block">{skill.skillName}</span>
                      <span className="text-[10px] text-slate-500">{skill.category}</span>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                      {skill.demandCount} Drives
                    </span>
                  </div>

                  <div className="space-y-1 text-xs">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">Campus Gap:</span>
                      <span
                        className={`font-bold font-mono ${
                          skill.skillGapPercentage >= 50
                            ? 'text-red-400'
                            : skill.skillGapPercentage >= 25
                            ? 'text-amber-400'
                            : 'text-emerald-400'
                        }`}
                      >
                        {skill.skillGapPercentage}%
                      </span>
                    </div>
                    <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          skill.skillGapPercentage >= 50
                            ? 'bg-red-500'
                            : skill.skillGapPercentage >= 25
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                        }`}
                        style={{ width: `${skill.skillGapPercentage}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-800/60">
                    <span>Proficient: {skill.studentsProficientCount} students</span>
                    <span className="font-mono text-slate-400">₹{skill.avgOfferedPackageLpa} LPA Avg</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
