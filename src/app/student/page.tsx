'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  GraduationCap,
  Briefcase,
  Calendar,
  Sparkles,
  TrendingUp,
  BookOpen,
  Code2,
  AlertCircle,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  RefreshCw,
  ChevronRight,
  Bot,
} from 'lucide-react';

interface StudentDashboardData {
  student: {
    id: string;
    name: string;
    email: string;
    usn: string;
    branch: string;
    cgpa: number;
    activeBacklogs: number;
    historyOfBacklogs: number;
    graduationYear: number;
    placementStatus: string;
    placementReadinessScore: number;
    skills: Array<{ name: string; category: string; proficiency: number }>;
  };
  applications: Array<{
    id: string;
    companyName: string;
    role: string;
    packageLpa: number;
    status: string;
    isEligible: boolean;
    eligibilityReason?: string;
    matchScore: number;
    matchedSkills: string[];
    missingSkills: string[];
    appliedAt: string;
  }>;
  upcomingInterviews: Array<{
    id: string;
    companyName: string;
    role: string;
    roundName: string;
    date: string;
    startTime: string;
    endTime: string;
    room: string;
    panelName: string;
    status: string;
    isException: boolean;
    exceptionMessage?: string;
  }>;
  skillGaps: Array<{
    skillName: string;
    category: string;
    currentLevel: number;
    requiredLevel: number;
    gap: number;
    demandCount: number;
  }>;
  recommendedSkills: Array<{
    name: string;
    category: string;
    currentProficiency: number;
    recommendedTarget: number;
    reason: string;
  }>;
}

export default function StudentDashboardPage() {
  const [data, setData] = useState<StudentDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchStudentData = async () => {
    try {
      setRefreshing(true);
      setError(null);
      const res = await fetch('/api/student/dashboard');
      const json = await res.json();

      if (!res.ok || !json.success) {
        setError(json.error || 'Unable to load student dashboard data.');
        return;
      }

      setData(json.data);
    } catch {
      setError('Unable to connect to student placement service.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchStudentData();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-slate-800/60 rounded animate-pulse" />
        <div className="h-36 bg-slate-900/60 border border-slate-800 rounded-2xl animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="h-80 bg-slate-900/60 border border-slate-800 rounded-2xl animate-pulse" />
          <div className="h-80 bg-slate-900/60 border border-slate-800 rounded-2xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 space-y-3">
        <div className="flex items-center space-x-2 font-bold text-sm">
          <AlertCircle className="h-5 w-5" />
          <span>Dashboard Load Error</span>
        </div>
        <p className="text-xs text-red-300">{error}</p>
        <button
          onClick={fetchStudentData}
          className="px-3 py-1.5 rounded-lg bg-red-600/30 hover:bg-red-600/50 text-white text-xs transition-colors"
        >
          Retry
        </button>
      </div>
    );
  }

  const s = data?.student;
  const nextInterview = data?.upcomingInterviews && data.upcomingInterviews.length > 0 ? data.upcomingInterviews[0] : null;

  return (
    <div className="space-y-8 pb-12">
      {/* Student Welcome Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <CheckCircle2 className="h-3 w-3 mr-1" />
              Verified Candidate
            </span>
            <span className="text-xs text-slate-400 font-mono">USN: {s?.usn}</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight mt-1">
            Welcome, {s?.name}
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            {s?.branch} • Class of {s?.graduationYear} • CGPA {s?.cgpa}
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          <button
            onClick={fetchStudentData}
            disabled={refreshing}
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800 transition-colors disabled:opacity-50"
            title="Refresh Data"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin text-emerald-400' : ''}`} />
          </button>

          <Link
            href="/student/assistant"
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-medium text-xs shadow-lg shadow-emerald-600/25 flex items-center space-x-2 transition-all"
          >
            <Bot className="h-3.5 w-3.5" />
            <span>Ask AI Career Copilot</span>
          </Link>
        </div>
      </div>

      {/* AI Career Copilot Banner */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950/40 via-slate-900 to-indigo-950/30 border border-emerald-500/20 flex items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <span className="font-bold text-white text-xs">AI Placement Copilot Ready</span>
            <p className="text-[11px] text-slate-400">
              Check your eligibility across campus drives, analyze readiness scores, and identify specific skills to master.
            </p>
          </div>
        </div>
        <Link
          href="/student/assistant"
          className="px-3.5 py-1.5 rounded-xl bg-emerald-600/30 hover:bg-emerald-600/50 border border-emerald-500/30 text-emerald-200 text-xs font-semibold shrink-0 transition-colors"
        >
          Open Copilot →
        </Link>
      </div>

      {/* Top Banner: Placement Readiness Score & Upcoming Interview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Placement Readiness Gauge Card */}
        <div className="p-5 rounded-2xl bg-[#0f172a]/90 border border-slate-800 shadow-xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Placement Readiness
            </span>
            <TrendingUp className="h-4 w-4 text-emerald-400" />
          </div>

          <div className="flex items-baseline space-x-2">
            <span className="text-4xl font-bold text-emerald-400 font-mono">
              {s?.placementReadinessScore}%
            </span>
            <span className="text-xs text-slate-400">Readiness Index</span>
          </div>

          <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
            <div
              className="bg-gradient-to-r from-emerald-500 to-teal-400 h-2 rounded-full transition-all duration-500"
              style={{ width: `${s?.placementReadinessScore || 75}%` }}
            />
          </div>

          <p className="text-[11px] text-slate-400 leading-relaxed">
            Calculated deterministically from CGPA ({s?.cgpa}), {s?.skills.length} verified technical skills, and 0 active backlogs.
          </p>
        </div>

        {/* Upcoming Interview Card */}
        <div className="p-5 rounded-2xl bg-gradient-to-r from-blue-950/30 via-slate-900 to-indigo-950/20 border border-blue-500/20 shadow-xl md:col-span-2 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Calendar className="h-4 w-4 text-blue-400" />
              <span className="text-xs font-semibold text-white uppercase tracking-wider">
                Upcoming Interview Session
              </span>
            </div>
            {nextInterview && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-500/20 text-blue-300">
                {nextInterview.status}
              </span>
            )}
          </div>

          {nextInterview ? (
            <div className="space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                <div>
                  <h3 className="text-base font-bold text-white">{nextInterview.companyName}</h3>
                  <div className="text-xs text-blue-400">{nextInterview.role} • {nextInterview.roundName}</div>
                </div>
                <div className="font-mono text-xs font-semibold text-emerald-400 sm:text-right">
                  {nextInterview.date} @ {nextInterview.startTime} - {nextInterview.endTime}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-slate-800/80">
                <div>
                  <span className="text-slate-400">Allocated Room:</span>{' '}
                  <span className="font-medium text-slate-200">{nextInterview.room}</span>
                </div>
                <div>
                  <span className="text-slate-400">Assigned Panel:</span>{' '}
                  <span className="font-medium text-slate-200">{nextInterview.panelName}</span>
                </div>
              </div>

              {nextInterview.isException && (
                <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-300 flex items-center space-x-2">
                  <Clock className="h-3.5 w-3.5 shrink-0" />
                  <span>{nextInterview.exceptionMessage || 'Panel re-allocation pending officer approval.'}</span>
                </div>
              )}
            </div>
          ) : (
            <div className="py-6 text-center text-xs text-slate-400 space-y-1">
              <p>No upcoming interviews scheduled yet.</p>
              <p className="text-[11px] text-slate-500">Your scheduled technical rounds will appear here once shortlisted.</p>
            </div>
          )}
        </div>
      </div>

      {/* Main Row: Active Applications (Left) & Skill Gaps / Recommendations (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Active Applications */}
        <div className="lg:col-span-2 p-5 rounded-2xl bg-[#0f172a]/90 border border-slate-800 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
            <div className="flex items-center space-x-2">
              <Briefcase className="h-4 w-4 text-emerald-400" />
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">My Applications</h2>
            </div>
            <span className="text-xs text-slate-400">{data?.applications.length || 0} Total</span>
          </div>

          <div className="space-y-3">
            {data?.applications && data.applications.length > 0 ? (
              data.applications.map((app) => (
                <div
                  key={app.id}
                  className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 hover:border-slate-700 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-white text-sm">{app.companyName}</span>
                      <span className="text-xs font-mono text-emerald-400 font-medium">₹{app.packageLpa} LPA</span>
                    </div>
                    <div className="text-xs text-slate-400">{app.role}</div>
                    {app.matchedSkills && app.matchedSkills.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {app.matchedSkills.map((sk, idx) => (
                          <span
                            key={idx}
                            className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700"
                          >
                            ✓ {sk}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="sm:text-right space-y-1.5 shrink-0">
                    <div className="text-xs">
                      <span className="text-slate-400">Match Score:</span>{' '}
                      <span className="font-mono font-bold text-white">{app.matchScore}%</span>
                    </div>
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${
                        app.status === 'INTERVIEW_SCHEDULED'
                          ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                          : app.status === 'SHORTLISTED'
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : app.status === 'ASSESSMENT'
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                          : 'bg-slate-800 text-slate-300 border border-slate-700'
                      }`}
                    >
                      {app.status.replace('_', ' ')}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 text-center text-xs text-slate-500">
                You have not submitted applications for any drives yet.
              </div>
            )}
          </div>
        </div>

        {/* Skill Gaps & Recommendations */}
        <div className="space-y-6">
          {/* Skill Gaps Breakdown */}
          <div className="p-5 rounded-2xl bg-[#0f172a]/90 border border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
              <div className="flex items-center space-x-2">
                <Code2 className="h-4 w-4 text-purple-400" />
                <h2 className="text-sm font-bold text-white uppercase tracking-wider">Campus Skill Gaps</h2>
              </div>
              <span className="text-[10px] text-slate-400">Target 80%</span>
            </div>

            <div className="space-y-3">
              {data?.skillGaps && data.skillGaps.length > 0 ? (
                data.skillGaps.map((gap, idx) => (
                  <div key={idx} className="space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="font-medium text-slate-200">{gap.skillName}</span>
                      <span className="font-mono text-slate-400">
                        {gap.currentLevel}% / {gap.requiredLevel}%
                      </span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                      <div
                        className={`h-1.5 rounded-full transition-all ${
                          gap.gap === 0 ? 'bg-emerald-400' : gap.gap <= 25 ? 'bg-blue-400' : 'bg-amber-400'
                        }`}
                        style={{ width: `${gap.currentLevel}%` }}
                      />
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-xs text-slate-500">No skill gaps analyzed.</div>
              )}
            </div>
          </div>

          {/* Recommended Skills */}
          <div className="p-5 rounded-2xl bg-[#0f172a]/90 border border-slate-800 shadow-xl space-y-3.5">
            <div className="flex items-center space-x-2 border-b border-slate-800/80 pb-3">
              <Sparkles className="h-4 w-4 text-emerald-400" />
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">Recommended Skills</h2>
            </div>

            <div className="space-y-2.5">
              {data?.recommendedSkills && data.recommendedSkills.length > 0 ? (
                data.recommendedSkills.map((rec, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-slate-900/60 border border-slate-800/80 space-y-1"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-200">{rec.name}</span>
                      <span className="text-[10px] font-mono text-emerald-400">Target {rec.recommendedTarget}%</span>
                    </div>
                    <p className="text-[10px] text-slate-400">{rec.reason}</p>
                  </div>
                ))
              ) : (
                <div className="text-xs text-slate-500">Your skillset currently matches campus drive demands!</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
