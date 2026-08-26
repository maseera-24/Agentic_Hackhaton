'use client';

import React, { useEffect, useState, useTransition } from 'react';
import {
  Users,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  TrendingUp,
  Award,
  Sparkles,
  ShieldCheck,
  RefreshCw,
  Eye,
  AlertCircle,
  Check,
  X,
  Clock,
  Layers,
  ChevronRight,
  Briefcase,
  GraduationCap,
  FileCheck,
  BarChart3,
} from 'lucide-react';

interface CandidateItem {
  id: string;
  studentId: string;
  name: string;
  email: string;
  usn: string;
  branch: string;
  cgpa: number;
  activeBacklogs: number;
  graduationYear: number;
  skills: Array<{ name: string; category: string; proficiency: number }>;
  projects: Array<{ title: string; description: string; technologies: string[] }>;
  certifications: Array<{ title: string; issuer: string; year: number }>;
  driveId: string;
  driveTitle: string;
  companyName: string;
  isEligible: boolean;
  eligibilityReason?: string;
  failedRules: string[];
  status: string;
  matchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  scoreBreakdown: {
    skillsScore: number;
    cgpaScore: number;
    projectsScore: number;
    certsScore: number;
  };
  rank: number | null;
  shortlistRecommendation: boolean;
  explanation: string;
  appliedAt: string;
}

interface DriveOption {
  id: string;
  title: string;
  companyName: string;
  role: string;
  packageLpa: number;
  minCgpa: number;
  eligibleCount: number;
  shortlistedCount: number;
}

export default function OfficerCandidatesPage() {
  const [drives, setDrives] = useState<DriveOption[]>([]);
  const [selectedDriveId, setSelectedDriveId] = useState<string>('');
  const [candidates, setCandidates] = useState<CandidateItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Filters & Search
  const [search, setSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState('ALL');
  const [eligibilityFilter, setEligibilityFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [minScoreFilter, setMinScoreFilter] = useState<number>(0);

  // Selection & Detail Modal
  const [selectedCandidateIds, setSelectedCandidateIds] = useState<string[]>([]);
  const [detailCandidate, setDetailCandidate] = useState<CandidateItem | null>(null);

  // Pending Approval State
  const [pendingApproval, setPendingApproval] = useState<{
    id: string;
    title: string;
    description: string;
    count: number;
  } | null>(null);

  // 1. Fetch available drives
  useEffect(() => {
    async function loadDrives() {
      try {
        const res = await fetch('/api/officer/drives');
        const json = await res.json();
        if (json.success && json.data && json.data.length > 0) {
          setDrives(json.data);
          setSelectedDriveId(json.data[0].id);
        }
      } catch (err) {
        console.error(err);
      }
    }
    loadDrives();
  }, []);

  // 2. Fetch candidates whenever selectedDriveId changes
  const fetchCandidates = async (driveId: string) => {
    if (!driveId) return;
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(`/api/officer/candidates?driveId=${driveId}`);
      const json = await res.json();
      if (json.success) {
        setCandidates(json.data);
        setSelectedCandidateIds([]);
      } else {
        setError(json.error || 'Failed to load candidates.');
      }
    } catch {
      setError('Unable to connect to candidates service.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedDriveId) {
      fetchCandidates(selectedDriveId);
    }
  }, [selectedDriveId]);

  // Action: Run Bulk Eligibility Check
  const handleBulkEligibility = async () => {
    if (!selectedDriveId) return;
    try {
      setActionLoading('ELIGIBILITY');
      setError(null);
      setSuccessMessage(null);

      const res = await fetch('/api/officer/eligibility/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ driveId: selectedDriveId }),
      });
      const json = await res.json();

      if (!res.ok || !json.success) {
        setError(json.error || 'Eligibility check failed.');
        return;
      }

      setSuccessMessage(json.message);
      await fetchCandidates(selectedDriveId);
    } catch {
      setError('Network error executing bulk eligibility check.');
    } finally {
      setActionLoading(null);
    }
  };

  // Action: Calculate Matches & Rank
  const handleRankCandidates = async () => {
    if (!selectedDriveId) return;
    try {
      setActionLoading('RANKING');
      setError(null);
      setSuccessMessage(null);

      const res = await fetch('/api/officer/candidates/rank', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ driveId: selectedDriveId }),
      });
      const json = await res.json();

      if (!res.ok || !json.success) {
        setError(json.error || 'Candidate ranking failed.');
        return;
      }

      setSuccessMessage(json.message);
      await fetchCandidates(selectedDriveId);
    } catch {
      setError('Network error executing candidate ranking.');
    } finally {
      setActionLoading(null);
    }
  };

  // Action: Request Shortlist Approval
  const handleRequestShortlist = async () => {
    if (selectedCandidateIds.length === 0 || !selectedDriveId) return;
    try {
      setActionLoading('SHORTLIST_REQ');
      setError(null);

      const res = await fetch('/api/officer/candidates/request-shortlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          driveId: selectedDriveId,
          candidateIds: selectedCandidateIds,
        }),
      });
      const json = await res.json();

      if (!res.ok || !json.success) {
        setError(json.error || 'Failed to submit shortlist request.');
        return;
      }

      setPendingApproval({
        id: json.data._id,
        title: json.data.title,
        description: json.data.description,
        count: selectedCandidateIds.length,
      });
      setSuccessMessage(`Shortlist request created for ${selectedCandidateIds.length} candidates. Human approval required.`);
    } catch {
      setError('Network error submitting shortlist request.');
    } finally {
      setActionLoading(null);
    }
  };

  // Action: Process Human Approval (Approve / Reject)
  const handleApprovalDecision = async (decision: 'APPROVE' | 'REJECT') => {
    if (!pendingApproval) return;
    try {
      setActionLoading('APPROVE_DECISION');
      setError(null);

      const res = await fetch('/api/officer/candidates/approval', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          approvalId: pendingApproval.id,
          decision,
          decisionNotes: decision === 'APPROVE' ? 'Approved for technical assessment rounds.' : 'Rejected.',
        }),
      });
      const json = await res.json();

      if (!res.ok || !json.success) {
        setError(json.error || 'Failed to process approval.');
        return;
      }

      setSuccessMessage(json.message);
      setPendingApproval(null);
      setSelectedCandidateIds([]);
      await fetchCandidates(selectedDriveId);
    } catch {
      setError('Network error processing approval decision.');
    } finally {
      setActionLoading(null);
    }
  };

  // Selection toggle
  const toggleSelectCandidate = (id: string) => {
    if (selectedCandidateIds.includes(id)) {
      setSelectedCandidateIds(selectedCandidateIds.filter((item) => item !== id));
    } else {
      setSelectedCandidateIds([...selectedCandidateIds, id]);
    }
  };

  const selectAllRecommended = () => {
    const recIds = filteredCandidates
      .filter((c) => c.isEligible && (c.shortlistRecommendation || (c.rank && c.rank <= 15)))
      .map((c) => c.id);
    setSelectedCandidateIds(recIds);
  };

  // Compute Metrics
  const totalChecked = candidates.length;
  const eligibleCount = candidates.filter((c) => c.isEligible).length;
  const ineligibleCount = candidates.filter((c) => !c.isEligible).length;
  const shortlistedCount = candidates.filter((c) => c.status === 'SHORTLISTED').length;
  const recommendedCount = candidates.filter((c) => c.shortlistRecommendation).length;

  const cgpaFailedCount = candidates.filter((c) => c.failedRules.includes('MIN_CGPA')).length;
  const branchFailedCount = candidates.filter((c) => c.failedRules.includes('BRANCH_RESTRICTION')).length;
  const backlogFailedCount = candidates.filter((c) => c.failedRules.includes('BACKLOG_RESTRICTION')).length;

  // Filter candidates
  const filteredCandidates = candidates.filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.usn.toLowerCase().includes(search.toLowerCase()) ||
      c.email.toLowerCase().includes(search.toLowerCase());
    const matchesBranch = branchFilter === 'ALL' || c.branch === branchFilter;
    const matchesEligibility =
      eligibilityFilter === 'ALL' ||
      (eligibilityFilter === 'ELIGIBLE' && c.isEligible) ||
      (eligibilityFilter === 'NOT_ELIGIBLE' && !c.isEligible);
    const matchesStatus = statusFilter === 'ALL' || c.status === statusFilter;
    const matchesMinScore = minScoreFilter === 0 || c.matchScore >= minScoreFilter;

    return matchesSearch && matchesBranch && matchesEligibility && matchesStatus && matchesMinScore;
  });

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
            <Users className="h-5 w-5 text-blue-400" />
            <span>Candidate Intelligence & Matching Workspace</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Deterministic eligibility verification, 4-part candidate scoring, rank engine, and human shortlist approval.
          </p>
        </div>

        {/* Drive Selector */}
        <div className="flex items-center space-x-3">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider hidden sm:inline">
            Placement Drive:
          </span>
          <select
            value={selectedDriveId}
            onChange={(e) => setSelectedDriveId(e.target.value)}
            className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-semibold text-white focus:outline-none focus:ring-2 focus:ring-blue-500 max-w-xs truncate"
          >
            {drives.map((d) => (
              <option key={d.id} value={d.id}>
                {d.companyName} — {d.role} (₹{d.packageLpa} LPA)
              </option>
            ))}
          </select>

          <button
            onClick={() => fetchCandidates(selectedDriveId)}
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white"
            title="Refresh Data"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[#0f172a]/90 border border-slate-800 shadow-xl">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={!!actionLoading}
            onClick={handleBulkEligibility}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold text-xs shadow-lg shadow-blue-600/25 flex items-center space-x-2 transition-all disabled:opacity-50 cursor-pointer"
          >
            {actionLoading === 'ELIGIBILITY' ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <FileCheck className="h-3.5 w-3.5" />
            )}
            <span>Run Eligibility Check</span>
          </button>

          <button
            type="button"
            disabled={!!actionLoading || eligibleCount === 0}
            onClick={handleRankCandidates}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-semibold text-xs shadow-lg shadow-emerald-600/25 flex items-center space-x-2 transition-all disabled:opacity-50 cursor-pointer"
          >
            {actionLoading === 'RANKING' ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <TrendingUp className="h-3.5 w-3.5" />
            )}
            <span>Calculate Matches & Rank</span>
          </button>

          {recommendedCount > 0 && (
            <button
              type="button"
              onClick={selectAllRecommended}
              className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-slate-300 transition-colors"
            >
              Select Top {Math.min(15, recommendedCount)} Recommended
            </button>
          )}
        </div>

        {selectedCandidateIds.length > 0 && (
          <div className="flex items-center space-x-3">
            <span className="text-xs text-emerald-400 font-semibold font-mono">
              {selectedCandidateIds.length} Selected
            </span>
            <button
              type="button"
              disabled={!!actionLoading}
              onClick={handleRequestShortlist}
              className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs shadow-lg shadow-purple-600/25 flex items-center space-x-1.5 transition-all cursor-pointer"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Request Shortlist Approval</span>
            </button>
          </div>
        )}
      </div>

      {/* Alerts */}
      {error && (
        <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center space-x-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs flex items-center space-x-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Pending Human Approval Banner */}
      {pendingApproval && (
        <div className="p-5 rounded-2xl bg-gradient-to-r from-purple-950/40 via-slate-900 to-indigo-950/30 border border-purple-500/30 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-500/20 text-purple-300 border border-purple-500/30 uppercase tracking-wider">
                Human Approval Required
              </span>
              <span className="text-xs text-white font-bold">{pendingApproval.title}</span>
            </div>
            <p className="text-xs text-slate-400">{pendingApproval.description}</p>
          </div>

          <div className="flex items-center space-x-2.5 shrink-0">
            <button
              type="button"
              disabled={!!actionLoading}
              onClick={() => handleApprovalDecision('REJECT')}
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-slate-300 transition-colors"
            >
              Reject
            </button>
            <button
              type="button"
              disabled={!!actionLoading}
              onClick={() => handleApprovalDecision('APPROVE')}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-lg shadow-emerald-600/30 flex items-center space-x-1.5 transition-all"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Approve Shortlist</span>
            </button>
          </div>
        </div>
      )}

      {/* KPI Metric Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {/* Total Checked */}
        <div className="p-4 rounded-2xl bg-[#0f172a]/90 border border-slate-800 space-y-1">
          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
            Total Candidates
          </span>
          <div className="text-2xl font-bold text-white font-mono">{totalChecked}</div>
          <span className="text-[11px] text-slate-500 block">Evaluated in batch</span>
        </div>

        {/* Eligible */}
        <div className="p-4 rounded-2xl bg-[#0f172a]/90 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold text-emerald-400 uppercase tracking-wider">
              Eligible
            </span>
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-emerald-400 font-mono">{eligibleCount}</div>
          <span className="text-[11px] text-slate-500 block">
            {totalChecked > 0 ? `${Math.round((eligibleCount / totalChecked) * 100)}% pass rate` : '0%'}
          </span>
        </div>

        {/* Ineligible Breakdown */}
        <div className="p-4 rounded-2xl bg-[#0f172a]/90 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold text-red-400 uppercase tracking-wider">
              Ineligible
            </span>
            <XCircle className="h-3.5 w-3.5 text-red-400" />
          </div>
          <div className="text-2xl font-bold text-red-400 font-mono">{ineligibleCount}</div>
          <div className="flex flex-wrap gap-1 text-[10px] text-slate-400">
            <span>CGPA: {cgpaFailedCount}</span> • <span>Branch: {branchFailedCount}</span>
          </div>
        </div>

        {/* Shortlisted */}
        <div className="p-4 rounded-2xl bg-[#0f172a]/90 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold text-purple-400 uppercase tracking-wider">
              Shortlisted
            </span>
            <Award className="h-3.5 w-3.5 text-purple-400" />
          </div>
          <div className="text-2xl font-bold text-purple-400 font-mono">{shortlistedCount}</div>
          <span className="text-[11px] text-slate-500 block">Ready for Assessment</span>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search candidate by name, USN, or email..."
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
          <option value="ALL">All Departments</option>
          <option value="Computer Science and Engineering">CSE</option>
          <option value="Information Science and Engineering">ISE</option>
          <option value="Electronics and Communication Engineering">ECE</option>
          <option value="Artificial Intelligence and Data Science">AI&DS</option>
          <option value="Mechanical Engineering">ME</option>
          <option value="Electrical and Electronics Engineering">EEE</option>
        </select>

        <select
          value={eligibilityFilter}
          onChange={(e) => setEligibilityFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="ALL">All Eligibility</option>
          <option value="ELIGIBLE">Eligible Only</option>
          <option value="NOT_ELIGIBLE">Ineligible Only</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="ALL">All Statuses</option>
          <option value="ELIGIBLE">Eligible</option>
          <option value="SHORTLISTED">Shortlisted</option>
          <option value="INTERVIEW_SCHEDULED">Interview Scheduled</option>
          <option value="NOT_ELIGIBLE">Not Eligible</option>
        </select>

        <select
          value={minScoreFilter}
          onChange={(e) => setMinScoreFilter(parseInt(e.target.value))}
          className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value={0}>Any Score</option>
          <option value={85}>Score &ge; 85%</option>
          <option value={75}>Score &ge; 75%</option>
          <option value={60}>Score &ge; 60%</option>
        </select>
      </div>

      {/* Candidate Table */}
      <div className="rounded-2xl bg-[#0f172a]/90 border border-slate-800 shadow-xl overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400 space-y-2">
            <RefreshCw className="h-6 w-6 animate-spin mx-auto text-blue-400" />
            <p>Loading candidate evaluation records from database...</p>
          </div>
        ) : filteredCandidates.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900/90 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                <tr>
                  <th className="py-3 px-3 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={
                        filteredCandidates.length > 0 &&
                        selectedCandidateIds.length === filteredCandidates.length
                      }
                      onChange={() => {
                        if (selectedCandidateIds.length === filteredCandidates.length) {
                          setSelectedCandidateIds([]);
                        } else {
                          setSelectedCandidateIds(filteredCandidates.map((c) => c.id));
                        }
                      }}
                      className="rounded border-slate-700 text-blue-600 focus:ring-blue-500"
                    />
                  </th>
                  <th className="py-3 px-3">Rank</th>
                  <th className="py-3 px-4">Candidate</th>
                  <th className="py-3 px-3">Branch</th>
                  <th className="py-3 px-3">CGPA</th>
                  <th className="py-3 px-3">Eligibility</th>
                  <th className="py-3 px-4">Match Score</th>
                  <th className="py-3 px-4">Matched Skills</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredCandidates.map((c) => {
                  const isSelected = selectedCandidateIds.includes(c.id);

                  return (
                    <tr
                      key={c.id}
                      className={`hover:bg-slate-800/40 transition-colors ${
                        isSelected ? 'bg-blue-950/20' : ''
                      }`}
                    >
                      <td className="py-3 px-3 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectCandidate(c.id)}
                          className="rounded border-slate-700 text-blue-600 focus:ring-blue-500 cursor-pointer"
                        />
                      </td>

                      {/* Rank */}
                      <td className="py-3 px-3">
                        {c.rank ? (
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full font-mono text-[10px] font-bold ${
                              c.rank <= 3
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                : c.rank <= 10
                                ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                                : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            #{c.rank}
                          </span>
                        ) : (
                          <span className="text-slate-600 font-mono text-[11px]">—</span>
                        )}
                      </td>

                      {/* Candidate Name & USN */}
                      <td className="py-3 px-4">
                        <div className="font-semibold text-white">{c.name}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{c.usn}</div>
                      </td>

                      {/* Branch */}
                      <td className="py-3 px-3 text-slate-300">
                        <span className="truncate max-w-[120px] block" title={c.branch}>
                          {c.branch.replace('Engineering', 'Engg')}
                        </span>
                      </td>

                      {/* CGPA */}
                      <td className="py-3 px-3 font-mono font-bold text-slate-200">
                        {c.cgpa.toFixed(2)}
                      </td>

                      {/* Eligibility */}
                      <td className="py-3 px-3">
                        {c.isEligible ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                            <Check className="h-3 w-3 mr-1" />
                            Eligible
                          </span>
                        ) : (
                          <span
                            className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-500/20 text-red-400 border border-red-500/30"
                            title={c.eligibilityReason}
                          >
                            <X className="h-3 w-3 mr-1" />
                            Ineligible
                          </span>
                        )}
                      </td>

                      {/* Match Score Meter */}
                      <td className="py-3 px-4">
                        {c.matchScore > 0 ? (
                          <div className="space-y-1 min-w-[100px]">
                            <div className="flex justify-between text-[11px] font-mono">
                              <span
                                className={`font-bold ${
                                  c.matchScore >= 85
                                    ? 'text-emerald-400'
                                    : c.matchScore >= 70
                                    ? 'text-blue-400'
                                    : 'text-amber-400'
                                }`}
                              >
                                {c.matchScore}%
                              </span>
                              {c.shortlistRecommendation && (
                                <span className="text-[9px] text-purple-400 font-semibold">★ Rec</span>
                              )}
                            </div>
                            <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                              <div
                                className={`h-1.5 rounded-full ${
                                  c.matchScore >= 85
                                    ? 'bg-emerald-400'
                                    : c.matchScore >= 70
                                    ? 'bg-blue-400'
                                    : 'bg-amber-400'
                                }`}
                                style={{ width: `${c.matchScore}%` }}
                              />
                            </div>
                          </div>
                        ) : (
                          <span className="text-[10px] text-slate-500 italic">Not calculated</span>
                        )}
                      </td>

                      {/* Matched Skills */}
                      <td className="py-3 px-4">
                        {c.matchedSkills && c.matchedSkills.length > 0 ? (
                          <div className="flex flex-wrap gap-1 max-w-xs">
                            {c.matchedSkills.slice(0, 3).map((sk, idx) => (
                              <span
                                key={idx}
                                className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20"
                              >
                                ✓ {sk}
                              </span>
                            ))}
                            {c.matchedSkills.length > 3 && (
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                                +{c.matchedSkills.length - 3}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-[10px] text-slate-500">—</span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3 px-3">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${
                            c.status === 'SHORTLISTED'
                              ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                              : c.status === 'INTERVIEW_SCHEDULED'
                              ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                              : c.status === 'ELIGIBLE'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {c.status.replace('_', ' ')}
                        </span>
                      </td>

                      {/* Detail View CTA */}
                      <td className="py-3 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => setDetailCandidate(c)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
                          title="Inspect Candidate Intelligence Breakdown"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-12 text-center text-xs text-slate-400 space-y-2">
            <Users className="h-8 w-8 text-slate-500 mx-auto" />
            <h3 className="text-sm font-semibold text-white">No candidates found</h3>
            <p>Click &quot;Run Eligibility Check&quot; above to evaluate campus students for this drive.</p>
          </div>
        )}
      </div>

      {/* Candidate Detail Inspection Modal */}
      {detailCandidate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-[#0f172a] border border-slate-800 rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl p-6 space-y-6">
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-800 pb-4">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="text-lg font-bold text-white">{detailCandidate.name}</span>
                  <span className="text-xs text-slate-400 font-mono">({detailCandidate.usn})</span>
                  {detailCandidate.rank && (
                    <span className="px-2 py-0.5 rounded-full text-xs font-mono font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                      Rank #{detailCandidate.rank}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  {detailCandidate.branch} • Class of {detailCandidate.graduationYear} • CGPA {detailCandidate.cgpa.toFixed(2)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setDetailCandidate(null)}
                className="p-1.5 rounded-xl bg-slate-900 text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Match Score & 4-Part Breakdown */}
            <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                  4-Part Weighted Match Score
                </span>
                <span className="text-xl font-bold font-mono text-emerald-400">
                  {detailCandidate.matchScore}%
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="p-2.5 rounded-xl bg-slate-800/60">
                  <span className="text-[10px] text-slate-400 block">Skills (40%)</span>
                  <span className="text-sm font-bold text-white font-mono">
                    {detailCandidate.scoreBreakdown.skillsScore}%
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-800/60">
                  <span className="text-[10px] text-slate-400 block">CGPA (30%)</span>
                  <span className="text-sm font-bold text-white font-mono">
                    {detailCandidate.scoreBreakdown.cgpaScore}%
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-800/60">
                  <span className="text-[10px] text-slate-400 block">Projects (20%)</span>
                  <span className="text-sm font-bold text-white font-mono">
                    {detailCandidate.scoreBreakdown.projectsScore}%
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-800/60">
                  <span className="text-[10px] text-slate-400 block">Certs (10%)</span>
                  <span className="text-sm font-bold text-white font-mono">
                    {detailCandidate.scoreBreakdown.certsScore}%
                  </span>
                </div>
              </div>
            </div>

            {/* Eligibility Rule Checkmarks */}
            <div className="space-y-2">
              <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                Deterministic Eligibility Verification
              </span>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
                  <span className="text-slate-400">CGPA Requirement:</span>
                  {!detailCandidate.failedRules.includes('MIN_CGPA') ? (
                    <span className="text-emerald-400 font-semibold flex items-center">
                      <Check className="h-3.5 w-3.5 mr-1" /> Passed
                    </span>
                  ) : (
                    <span className="text-red-400 font-semibold flex items-center">
                      <X className="h-3.5 w-3.5 mr-1" /> Failed Cutoff
                    </span>
                  )}
                </div>

                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
                  <span className="text-slate-400">Allowed Branch:</span>
                  {!detailCandidate.failedRules.includes('BRANCH_RESTRICTION') ? (
                    <span className="text-emerald-400 font-semibold flex items-center">
                      <Check className="h-3.5 w-3.5 mr-1" /> Passed
                    </span>
                  ) : (
                    <span className="text-red-400 font-semibold flex items-center">
                      <X className="h-3.5 w-3.5 mr-1" /> Restricted
                    </span>
                  )}
                </div>

                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
                  <span className="text-slate-400">Active Backlogs:</span>
                  {!detailCandidate.failedRules.includes('BACKLOG_RESTRICTION') ? (
                    <span className="text-emerald-400 font-semibold flex items-center">
                      <Check className="h-3.5 w-3.5 mr-1" /> {detailCandidate.activeBacklogs} Backlogs
                    </span>
                  ) : (
                    <span className="text-red-400 font-semibold flex items-center">
                      <X className="h-3.5 w-3.5 mr-1" /> Exceeded
                    </span>
                  )}
                </div>

                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
                  <span className="text-slate-400">Graduation Batch:</span>
                  <span className="text-emerald-400 font-semibold flex items-center">
                    <Check className="h-3.5 w-3.5 mr-1" /> {detailCandidate.graduationYear}
                  </span>
                </div>
              </div>
            </div>

            {/* Matched vs Missing Skills */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2">
                <span className="text-xs font-semibold text-emerald-400 flex items-center">
                  <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Matched Skills ({detailCandidate.matchedSkills.length})
                </span>
                <div className="flex flex-wrap gap-1">
                  {detailCandidate.matchedSkills.map((sk, idx) => (
                    <span
                      key={idx}
                      className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20"
                    >
                      {sk}
                    </span>
                  ))}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2">
                <span className="text-xs font-semibold text-amber-400 flex items-center">
                  <AlertCircle className="h-3.5 w-3.5 mr-1" /> Missing Skills ({detailCandidate.missingSkills.length})
                </span>
                <div className="flex flex-wrap gap-1">
                  {detailCandidate.missingSkills.length > 0 ? (
                    detailCandidate.missingSkills.map((sk, idx) => (
                      <span
                        key={idx}
                        className="text-[10px] px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20"
                      >
                        {sk}
                      </span>
                    ))
                  ) : (
                    <span className="text-[10px] text-slate-500">100% skill coverage achieved!</span>
                  )}
                </div>
              </div>
            </div>

            {/* Close Button */}
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setDetailCandidate(null)}
                className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold"
              >
                Close Inspection
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
