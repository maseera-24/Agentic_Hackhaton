'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Building2,
  Users,
  Calendar,
  ShieldAlert,
  AlertTriangle,
  Sparkles,
  Bot,
  ArrowUpRight,
  Clock,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Activity,
  Layers,
  ChevronRight,
  TrendingUp,
  RefreshCw,
} from 'lucide-react';

interface OfficerDashboardData {
  metrics: {
    activeDrives: number;
    totalStudents: number;
    eligibleCandidates: number;
    interviewsToday: number;
    pendingApprovals: number;
    exceptions: number;
  };
  activeDrives: Array<{
    id: string;
    companyName: string;
    role: string;
    packageLpa: number;
    location: string;
    status: string;
    applicationCount: number;
    eligibleCount: number;
    shortlistedCount: number;
  }>;
  upcomingInterviews: Array<{
    id: string;
    studentName: string;
    studentUsn: string;
    companyName: string;
    roundName: string;
    date: string;
    startTime: string;
    endTime: string;
    room: string;
    panelName: string;
    panelStatus?: string;
    status: string;
    isException: boolean;
  }>;
  pendingApprovals: Array<{
    id: string;
    type: string;
    title: string;
    description: string;
    impactSummary: string;
    requestedByAgent: string;
    status: string;
    createdAt: string;
  }>;
  exceptions: {
    count: number;
    affectedInterviewsCount: number;
    unavailablePanels: Array<{ name: string; code: string; reason: string }>;
    affectedInterviews: Array<{
      id: string;
      studentName: string;
      studentUsn: string;
      companyName: string;
      startTime: string;
      endTime: string;
      panelName: string;
      exceptionMessage: string;
    }>;
  };
  recentAgentActions: Array<{
    id: string;
    agentName: string;
    actionType: string;
    reason: string;
    status: string;
    affectedEntitiesCount: number;
    affectedSummary?: string;
    timestamp: string;
  }>;
}

export default function OfficerDashboardPage() {
  const [data, setData] = useState<OfficerDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchDashboardData = async () => {
    try {
      setRefreshing(true);
      setError(null);
      const res = await fetch('/api/officer/dashboard');
      const json = await res.json();

      if (!res.ok || !json.success) {
        setError(json.error || 'Unable to load dashboard data. Please try again.');
        return;
      }

      setData(json.data);
    } catch {
      setError('Unable to connect to placement operations service.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-slate-800/60 rounded animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-28 bg-slate-900/60 border border-slate-800 rounded-2xl animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-96 bg-slate-900/60 border border-slate-800 rounded-2xl animate-pulse" />
          <div className="h-96 bg-slate-900/60 border border-slate-800 rounded-2xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 space-y-3">
        <div className="flex items-center space-x-2 font-bold text-sm">
          <AlertTriangle className="h-5 w-5" />
          <span>Dashboard Error</span>
        </div>
        <p className="text-xs text-red-300">{error}</p>
        <button
          onClick={fetchDashboardData}
          className="px-3 py-1.5 rounded-lg bg-red-600/30 hover:bg-red-600/50 text-white text-xs transition-colors"
        >
          Retry Connection
        </button>
      </div>
    );
  }

  const metrics = data?.metrics || {
    activeDrives: 0,
    totalStudents: 0,
    eligibleCandidates: 0,
    interviewsToday: 0,
    pendingApprovals: 0,
    exceptions: 0,
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Top Banner / Operations Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2.5">
            <h1 className="text-2xl font-bold text-white tracking-tight">
              Placement Operations Control Center
            </h1>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse mr-1" />
              Live DB Sync
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Real-time autonomous campus recruitment telemetry, exceptions, and candidate pipelines.
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          <button
            onClick={fetchDashboardData}
            disabled={refreshing}
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800 transition-colors disabled:opacity-50"
            title="Refresh Metrics"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin text-blue-400' : ''}`} />
          </button>

          <Link
            href="/officer/agent"
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-medium text-xs shadow-lg shadow-purple-600/25 flex items-center space-x-2 transition-all"
          >
            <Bot className="h-3.5 w-3.5 text-purple-200" />
            <span>Ask Placement AI</span>
          </Link>
        </div>
      </div>

      {/* Autonomous Agent Banner */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-purple-950/40 via-slate-900 to-blue-950/30 border border-purple-500/20 flex items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="p-2 rounded-xl bg-purple-500/20 text-purple-400">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <span className="font-bold text-white text-xs">Autonomous Agent Ready</span>
            <p className="text-[11px] text-slate-400">
              Query candidate intelligence, run bulk eligibility checks, detect scheduling conflicts, or generate interview timetables with natural language.
            </p>
          </div>
        </div>
        <Link
          href="/officer/agent"
          className="px-3.5 py-1.5 rounded-xl bg-purple-600/30 hover:bg-purple-600/50 border border-purple-500/30 text-purple-200 text-xs font-semibold shrink-0 transition-colors"
        >
          Open AI Center →
        </Link>
      </div>

      {/* Real Metric KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {/* Active Drives */}
        <div className="p-4 rounded-2xl bg-[#0f172a]/90 border border-slate-800/90 shadow-lg relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Active Drives</span>
            <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400">
              <Building2 className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline space-x-2">
            <span className="text-2xl font-bold text-white font-mono">{metrics.activeDrives}</span>
            <span className="text-[11px] text-slate-500">Live</span>
          </div>
          <div className="text-[10px] text-slate-500 mt-1 truncate">TechNova, FinEdge, DataBridge</div>
        </div>

        {/* Eligible Candidates */}
        <div className="p-4 rounded-2xl bg-[#0f172a]/90 border border-slate-800/90 shadow-lg relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Eligible Candidates</span>
            <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline space-x-2">
            <span className="text-2xl font-bold text-white font-mono">{metrics.eligibleCandidates}</span>
            <span className="text-[11px] text-slate-500">/ {metrics.totalStudents} total</span>
          </div>
          <div className="text-[10px] text-emerald-400 mt-1">Deterministic verified</div>
        </div>

        {/* Interviews Today */}
        <div className="p-4 rounded-2xl bg-[#0f172a]/90 border border-slate-800/90 shadow-lg relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Interviews Today</span>
            <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400">
              <Calendar className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline space-x-2">
            <span className="text-2xl font-bold text-white font-mono">{metrics.interviewsToday}</span>
            <span className="text-[11px] text-slate-500">slots</span>
          </div>
          <div className="text-[10px] text-slate-500 mt-1">Across active panels</div>
        </div>

        {/* Pending Approvals */}
        <div className="p-4 rounded-2xl bg-[#0f172a]/90 border border-slate-800/90 shadow-lg relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Pending Approvals</span>
            <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400">
              <ShieldAlert className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline space-x-2">
            <span className="text-2xl font-bold text-white font-mono">{metrics.pendingApprovals}</span>
            <span className="text-[11px] text-amber-400 font-medium">Requires Action</span>
          </div>
          <div className="text-[10px] text-slate-500 mt-1">Human-in-the-loop</div>
        </div>

        {/* Scheduling Exceptions */}
        <div className="p-4 rounded-2xl bg-[#0f172a]/90 border border-red-500/30 bg-red-950/10 shadow-lg relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-red-300">Active Exceptions</span>
            <div className="p-1.5 rounded-lg bg-red-500/20 text-red-400">
              <AlertTriangle className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline space-x-2">
            <span className="text-2xl font-bold text-red-400 font-mono">{metrics.exceptions}</span>
            <span className="text-[11px] text-red-300">Panel A Issue</span>
          </div>
          <div className="text-[10px] text-red-400 mt-1">8 interviews affected</div>
        </div>
      </div>

      {/* Exception Alert Banner (Demonstrating Panel A Scenario) */}
      {data?.exceptions && data.exceptions.count > 0 && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-red-950/40 via-slate-900 to-amber-950/20 border border-red-500/30 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start space-x-3">
            <div className="p-2 rounded-xl bg-red-500/20 text-red-400 shrink-0 mt-0.5">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-white text-sm">
                  Autonomous Exception Detected: {data.exceptions.unavailablePanels[0]?.name || 'Panel A'}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-500/20 text-red-300 uppercase">
                  High Severity
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1">
                {data.exceptions.unavailablePanels[0]?.reason || 'Panel lead reported emergency unavailability.'}{' '}
                <strong className="text-white">8 scheduled interviews</strong> for TechNova SDE-1 require panel re-allocation.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            <Link
              href="/officer/interviews"
              className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-medium text-xs shadow-md shadow-red-600/30 transition-all"
            >
              Review Affected Slots (8)
            </Link>
          </div>
        </div>
      )}

      {/* Main Grid: Left Column (Drives & Interviews) / Right Column (Approvals & Agent Feed) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 Cols wide) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Active Placement Drives */}
          <div className="p-5 rounded-2xl bg-[#0f172a]/90 border border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
              <div className="flex items-center space-x-2">
                <Building2 className="h-4 w-4 text-blue-400" />
                <h2 className="text-sm font-bold text-white uppercase tracking-wider">Active Placement Drives</h2>
              </div>
              <Link
                href="/officer/drives"
                className="text-xs text-blue-400 hover:text-blue-300 flex items-center space-x-1"
              >
                <span>View All ({data?.activeDrives?.length || 0})</span>
                <ChevronRight className="h-3 w-3" />
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 uppercase text-[10px] tracking-wider">
                    <th className="py-2.5 px-3">Company & Role</th>
                    <th className="py-2.5 px-3">Package</th>
                    <th className="py-2.5 px-3">Applicants</th>
                    <th className="py-2.5 px-3">Eligible</th>
                    <th className="py-2.5 px-3">Shortlisted</th>
                    <th className="py-2.5 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {data?.activeDrives && data.activeDrives.length > 0 ? (
                    data.activeDrives.map((drive) => (
                      <tr key={drive.id} className="hover:bg-slate-900/50 transition-colors">
                        <td className="py-3 px-3">
                          <div className="font-semibold text-white">{drive.companyName}</div>
                          <div className="text-[11px] text-slate-400 truncate max-w-[200px]">{drive.role}</div>
                        </td>
                        <td className="py-3 px-3 font-mono font-medium text-emerald-400">
                          ₹{drive.packageLpa} LPA
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-300">{drive.applicationCount}</td>
                        <td className="py-3 px-3 font-mono text-emerald-300">{drive.eligibleCount}</td>
                        <td className="py-3 px-3 font-mono text-blue-300">{drive.shortlistedCount}</td>
                        <td className="py-3 px-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                              drive.status === 'ACTIVE'
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                : 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                            }`}
                          >
                            {drive.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="text-center py-6 text-slate-500">
                        No active placement drives found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Today's / Upcoming Interviews Schedule */}
          <div className="p-5 rounded-2xl bg-[#0f172a]/90 border border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
              <div className="flex items-center space-x-2">
                <Calendar className="h-4 w-4 text-indigo-400" />
                <h2 className="text-sm font-bold text-white uppercase tracking-wider">Scheduled Interviews Today</h2>
              </div>
              <Link
                href="/officer/interviews"
                className="text-xs text-blue-400 hover:text-blue-300 flex items-center space-x-1"
              >
                <span>Full Schedule</span>
                <ChevronRight className="h-3 w-3" />
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 uppercase text-[10px] tracking-wider">
                    <th className="py-2 px-3">Time</th>
                    <th className="py-2 px-3">Candidate</th>
                    <th className="py-2 px-3">Company & Round</th>
                    <th className="py-2 px-3">Panel</th>
                    <th className="py-2 px-3">Room</th>
                    <th className="py-2 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {data?.upcomingInterviews && data.upcomingInterviews.length > 0 ? (
                    data.upcomingInterviews.map((inv) => (
                      <tr
                        key={inv.id}
                        className={`transition-colors ${
                          inv.isException ? 'bg-red-500/5 hover:bg-red-500/10' : 'hover:bg-slate-900/50'
                        }`}
                      >
                        <td className="py-2.5 px-3 font-mono text-slate-300 whitespace-nowrap">
                          {inv.startTime} - {inv.endTime}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-white">{inv.studentName}</div>
                          <div className="text-[10px] text-slate-400 font-mono">{inv.studentUsn}</div>
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="text-slate-200">{inv.companyName}</div>
                          <div className="text-[10px] text-slate-400">{inv.roundName}</div>
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`text-[11px] font-medium ${
                              inv.panelStatus === 'UNAVAILABLE' ? 'text-red-400' : 'text-slate-300'
                            }`}
                          >
                            {inv.panelName}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-slate-400">{inv.room}</td>
                        <td className="py-2.5 px-3">
                          {inv.isException ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-500/20 text-red-300 border border-red-500/30 flex items-center space-x-1 w-fit">
                              <AlertTriangle className="h-3 w-3 mr-0.5" />
                              Affected
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                              {inv.status}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="text-center py-6 text-slate-500">
                        No upcoming interviews scheduled for today.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Column (Pending Approvals & Agent Audit Feed) */}
        <div className="space-y-6">
          {/* Pending Human Approvals Queue */}
          <div className="p-5 rounded-2xl bg-[#0f172a]/90 border border-slate-800 shadow-xl space-y-3.5">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
              <div className="flex items-center space-x-2">
                <ShieldAlert className="h-4 w-4 text-amber-400" />
                <h2 className="text-sm font-bold text-white uppercase tracking-wider">Pending Approvals</h2>
              </div>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20">
                {data?.pendingApprovals?.length || 0} Pending
              </span>
            </div>

            <div className="space-y-3">
              {data?.pendingApprovals && data.pendingApprovals.length > 0 ? (
                data.pendingApprovals.map((appr) => (
                  <div
                    key={appr.id}
                    className="p-3.5 rounded-xl bg-slate-900/70 border border-slate-800 hover:border-slate-700 transition-all space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-200 leading-snug">
                        {appr.title}
                      </span>
                      <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-300 font-mono shrink-0">
                        {appr.type}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-relaxed">{appr.description}</p>
                    <div className="text-[10px] text-slate-500 flex items-center justify-between pt-1">
                      <span>By: {appr.requestedByAgent}</span>
                      <span className="text-amber-400/80 font-medium">Review in Agent Center →</span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-6 text-center text-xs text-slate-500">No pending approvals.</div>
              )}
            </div>
          </div>

          {/* Autonomous Agent Activity Audit Log */}
          <div className="p-5 rounded-2xl bg-[#0f172a]/90 border border-slate-800 shadow-xl space-y-3.5">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
              <div className="flex items-center space-x-2">
                <Activity className="h-4 w-4 text-purple-400" />
                <h2 className="text-sm font-bold text-white uppercase tracking-wider">Agent Activity Log</h2>
              </div>
              <Link
                href="/officer/activity"
                className="text-xs text-purple-400 hover:text-purple-300 flex items-center space-x-1"
              >
                <span>Full Audit</span>
                <ChevronRight className="h-3 w-3" />
              </Link>
            </div>

            <div className="space-y-3">
              {data?.recentAgentActions && data.recentAgentActions.length > 0 ? (
                data.recentAgentActions.map((action) => (
                  <div key={action.id} className="flex items-start space-x-3 text-xs">
                    <div className="p-1.5 rounded-lg bg-purple-500/10 text-purple-400 mt-0.5 shrink-0">
                      <Bot className="h-3.5 w-3.5" />
                    </div>
                    <div className="flex-1 overflow-hidden space-y-0.5">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-200 text-[11px]">{action.agentName}</span>
                        <span className="text-[9px] text-slate-500 font-mono">
                          {new Date(action.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 leading-snug">{action.reason}</p>
                      {action.affectedSummary && (
                        <div className="text-[10px] text-purple-300/80 font-mono">{action.affectedSummary}</div>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-6 text-center text-xs text-slate-500">No agent actions recorded yet.</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
