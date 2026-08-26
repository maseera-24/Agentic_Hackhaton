'use client';

import React, { useEffect, useState } from 'react';
import {
  Calendar,
  Clock,
  Users,
  Building2,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
  RefreshCw,
  Search,
  Filter,
  Check,
  X,
  Eye,
  AlertCircle,
  Layers,
  ArrowRight,
  ChevronRight,
  DoorClosed,
  HelpCircle,
  Zap,
  Bot,
} from 'lucide-react';

interface DriveItem {
  id: string;
  title: string;
  companyName: string;
  role: string;
  packageLpa: number;
}

interface InterviewItem {
  id: string;
  studentId: string;
  studentName: string;
  studentUsn: string;
  studentEmail: string;
  driveId: string;
  driveTitle: string;
  companyName: string;
  panelId: string;
  panelName: string;
  panelStatus: string;
  panelSpecialization: string[];
  roomId: string;
  roomNumber: string;
  roomBuilding: string;
  roundName: string;
  interviewDate: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  status: string;
  isException: boolean;
  exceptionType?: string;
  exceptionMessage?: string;
  schedulingReason?: string;
  conflictStatus: string;
}

interface ProposalItem {
  _id: string;
  proposalCode: string;
  placementDrive: string;
  driveTitle: string;
  companyName: string;
  proposedInterviews: Array<{
    student: string;
    candidateName: string;
    candidateUsn: string;
    panelName: string;
    roomNumber: string;
    roundName: string;
    interviewDate: string;
    startTime: string;
    endTime: string;
    reason: string;
  }>;
  conflicts: Array<{
    type: string;
    severity: string;
    message: string;
  }>;
  status: string;
  createdAt: string;
}

interface ExceptionApproval {
  _id: string;
  title: string;
  description: string;
  impactSummary: string;
  status: string;
  proposedResolution?: {
    sourcePanelName?: string;
    targetPanelName?: string;
    targetRoomNumber?: string;
    reallocations?: Array<{
      interviewId: string;
      studentName: string;
      studentUsn: string;
      originalTime: string;
      newTime: string;
      targetPanelName: string;
      targetRoomNumber: string;
    }>;
  };
}

const TIME_SLOTS = ['09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00'];

export default function OfficerInterviewsPage() {
  const [drives, setDrives] = useState<DriveItem[]>([]);
  const [selectedDriveId, setSelectedDriveId] = useState<string>('');
  const [interviews, setInterviews] = useState<InterviewItem[]>([]);
  const [proposals, setProposals] = useState<ProposalItem[]>([]);
  const [exceptionApproval, setExceptionApproval] = useState<ExceptionApproval | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // View Mode: Timetable vs List
  const [viewMode, setViewMode] = useState<'TIMETABLE' | 'TABLE'>('TIMETABLE');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Detail Modal
  const [detailInterview, setDetailInterview] = useState<InterviewItem | null>(null);
  const [conflictReport, setConflictReport] = useState<{ totalConflicts: number; conflicts: any[] } | null>(null);

  // 1. Fetch drives
  useEffect(() => {
    async function loadDrives() {
      try {
        const res = await fetch('/api/officer/drives');
        const json = await res.json();
        if (json.success && json.data && json.data.length > 0) {
          setDrives(json.data);
          setSelectedDriveId(json.data[0].id);
        }
      } catch (e) {
        console.error(e);
      }
    }
    loadDrives();
  }, []);

  // 2. Fetch interviews, proposals, conflicts, and pending exception approvals
  const refreshData = async (driveId?: string) => {
    try {
      setLoading(true);
      setError(null);

      const [interviewsRes, proposalsRes, conflictsRes, approvalsRes] = await Promise.all([
        fetch(`/api/officer/interviews${driveId ? `?driveId=${driveId}` : ''}`),
        fetch(`/api/officer/interviews/proposals${driveId ? `?driveId=${driveId}` : ''}`),
        fetch(`/api/officer/interviews/conflicts/check${driveId ? `?driveId=${driveId}` : ''}`),
        fetch('/api/officer/dashboard'),
      ]);

      const [interviewsJson, proposalsJson, conflictsJson, dashJson] = await Promise.all([
        interviewsRes.json(),
        proposalsRes.json(),
        conflictsRes.json(),
        approvalsRes.json(),
      ]);

      if (interviewsJson.success) setInterviews(interviewsJson.data);
      if (proposalsJson.success) setProposals(proposalsJson.data);
      if (conflictsJson.success) setConflictReport(conflictsJson.data);

      if (dashJson.success && dashJson.data?.pendingApprovals) {
        const exApp = dashJson.data.pendingApprovals.find(
          (a: any) => a.type === 'EXCEPTION_RESOLUTION' && a.status === 'PENDING'
        );
        if (exApp) setExceptionApproval(exApp);
        else setExceptionApproval(null);
      }
    } catch {
      setError('Unable to load interview schedules.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedDriveId) {
      refreshData(selectedDriveId);
    }
  }, [selectedDriveId]);

  // Action: Generate Proposed Schedule
  const handleGenerateSchedule = async () => {
    if (!selectedDriveId) return;
    try {
      setActionLoading('GENERATE');
      setError(null);
      setSuccessMessage(null);

      const res = await fetch('/api/officer/interviews/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ driveId: selectedDriveId }),
      });
      const json = await res.json();

      if (!res.ok || !json.success) {
        setError(json.error || 'Failed to generate schedule proposal.');
        return;
      }

      setSuccessMessage(`Schedule proposal generated (${json.data.proposedInterviews.length} slots proposed). Officer review required.`);
      await refreshData(selectedDriveId);
    } catch {
      setError('Network error generating schedule proposal.');
    } finally {
      setActionLoading(null);
    }
  };

  // Action: Run Conflict Check
  const handleCheckConflicts = async () => {
    try {
      setActionLoading('CONFLICTS');
      setError(null);

      const res = await fetch('/api/officer/interviews/conflicts/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ driveId: selectedDriveId }),
      });
      const json = await res.json();

      if (json.success) {
        setConflictReport(json.data);
        setSuccessMessage(json.message);
      }
    } catch {
      setError('Failed to scan conflicts.');
    } finally {
      setActionLoading(null);
    }
  };

  // Action: Autonomous Exception Resolution (Panel A)
  const handleGenerateExceptionResolution = async () => {
    try {
      setActionLoading('RESOLVE_EXCEPTION');
      setError(null);
      setSuccessMessage(null);

      const res = await fetch('/api/officer/exceptions/resolve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const json = await res.json();

      if (!res.ok || !json.success) {
        setError(json.error || 'Failed to generate exception resolution proposal.');
        return;
      }

      setExceptionApproval(json.data);
      setSuccessMessage(json.message);
      await refreshData(selectedDriveId);
    } catch {
      setError('Network error generating exception resolution proposal.');
    } finally {
      setActionLoading(null);
    }
  };

  // Action: Apply Exception Resolution
  const handleApplyExceptionResolution = async (approvalId: string) => {
    try {
      setActionLoading('APPLY_EXCEPTION');
      setError(null);

      const res = await fetch('/api/officer/exceptions/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ approvalId }),
      });
      const json = await res.json();

      if (!res.ok || !json.success) {
        setError(json.error || 'Failed to apply exception resolution.');
        return;
      }

      setSuccessMessage(json.data.message);
      setExceptionApproval(null);
      await refreshData(selectedDriveId);
    } catch {
      setError('Network error applying exception resolution.');
    } finally {
      setActionLoading(null);
    }
  };

  // Action: Approve Proposal
  const handleApproveProposal = async (proposalId: string) => {
    try {
      setActionLoading('APPROVE');
      setError(null);

      const res = await fetch('/api/officer/interviews/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ proposalId }),
      });
      const json = await res.json();

      if (!res.ok || !json.success) {
        setError(json.error || 'Failed to approve schedule.');
        return;
      }

      setSuccessMessage(json.message);
      await refreshData(selectedDriveId);
    } catch {
      setError('Network error approving schedule.');
    } finally {
      setActionLoading(null);
    }
  };

  // Action: Reject Proposal
  const handleRejectProposal = async (proposalId: string) => {
    try {
      setActionLoading('REJECT');
      setError(null);

      const res = await fetch('/api/officer/interviews/reject', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ proposalId, reason: 'Rejected by officer.' }),
      });
      const json = await res.json();

      if (!res.ok || !json.success) {
        setError(json.error || 'Failed to reject schedule.');
        return;
      }

      setSuccessMessage(json.message);
      await refreshData(selectedDriveId);
    } catch {
      setError('Network error rejecting schedule.');
    } finally {
      setActionLoading(null);
    }
  };

  // Metrics from DB
  const pendingProposal = proposals.find((p) => p.status === 'PENDING');
  const exceptionInterviews = interviews.filter((i) => i.isException || i.panelStatus === 'UNAVAILABLE');
  const conflictCount = exceptionInterviews.length;

  // Filtered interviews
  const filteredInterviews = interviews.filter((i) => {
    const matchesSearch =
      i.studentName.toLowerCase().includes(search.toLowerCase()) ||
      i.studentUsn.toLowerCase().includes(search.toLowerCase()) ||
      i.panelName.toLowerCase().includes(search.toLowerCase()) ||
      i.roomNumber.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || i.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Extract unique panels for Timetable columns
  const uniquePanels = Array.from(
    new Set(interviews.map((i) => JSON.stringify({ id: i.panelId, name: i.panelName, status: i.panelStatus })))
  ).map((str) => JSON.parse(str));

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
            <Calendar className="h-5 w-5 text-blue-400" />
            <span>Interview Scheduling & Exception Control Center</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Autonomous exception detection, alternative panel re-allocation, slot generation, and human approval.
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
                {d.companyName} — {d.role}
              </option>
            ))}
          </select>

          <button
            onClick={() => refreshData(selectedDriveId)}
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white"
            title="Refresh"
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
            onClick={handleGenerateSchedule}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold text-xs shadow-lg shadow-blue-600/25 flex items-center space-x-2 transition-all disabled:opacity-50 cursor-pointer"
          >
            {actionLoading === 'GENERATE' ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            <span>Generate Schedule Proposal</span>
          </button>

          {exceptionInterviews.length > 0 && (
            <button
              type="button"
              disabled={!!actionLoading}
              onClick={handleGenerateExceptionResolution}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white font-semibold text-xs shadow-lg shadow-amber-600/25 flex items-center space-x-2 transition-all disabled:opacity-50 cursor-pointer"
            >
              {actionLoading === 'RESOLVE_EXCEPTION' ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Zap className="h-3.5 w-3.5" />
              )}
              <span>Autonomously Resolve Panel A Exception</span>
            </button>
          )}

          <button
            type="button"
            disabled={!!actionLoading}
            onClick={handleCheckConflicts}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center space-x-2 transition-colors cursor-pointer"
          >
            {actionLoading === 'CONFLICTS' ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
            )}
            <span>Scan Schedule Conflicts</span>
          </button>
        </div>

        {/* View Switcher */}
        <div className="flex items-center space-x-1 p-1 rounded-xl bg-slate-900 border border-slate-800">
          <button
            onClick={() => setViewMode('TIMETABLE')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              viewMode === 'TIMETABLE'
                ? 'bg-blue-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Timetable Grid
          </button>
          <button
            onClick={() => setViewMode('TABLE')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              viewMode === 'TABLE'
                ? 'bg-blue-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            List Table
          </button>
        </div>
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

      {/* KPI Metric Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-[#0f172a]/90 border border-slate-800 space-y-1">
          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
            Total Scheduled
          </span>
          <div className="text-2xl font-bold text-white font-mono">{interviews.length}</div>
          <span className="text-[11px] text-slate-500 block">Confirmed sessions</span>
        </div>

        <div className="p-4 rounded-2xl bg-[#0f172a]/90 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold text-purple-400 uppercase tracking-wider">
              Pending Proposals
            </span>
            <Clock className="h-3.5 w-3.5 text-purple-400" />
          </div>
          <div className="text-2xl font-bold text-purple-400 font-mono">
            {proposals.filter((p) => p.status === 'PENDING').length + (exceptionApproval ? 1 : 0)}
          </div>
          <span className="text-[11px] text-slate-500 block">Awaiting officer review</span>
        </div>

        <div className="p-4 rounded-2xl bg-[#0f172a]/90 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold text-amber-400 uppercase tracking-wider">
              Exceptions & Conflicts
            </span>
            <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-amber-400 font-mono">{conflictCount}</div>
          <span className="text-[11px] text-amber-400/80 block">
            {conflictCount > 0 ? 'Panel A Action Required' : '0 Conflicts (Resolved)'}
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-[#0f172a]/90 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold text-emerald-400 uppercase tracking-wider">
              Active Panels
            </span>
            <Users className="h-3.5 w-3.5 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-emerald-400 font-mono">11 / 12</div>
          <span className="text-[11px] text-slate-500 block">Panel A marked Unavailable</span>
        </div>
      </div>

      {/* PROMINENT CONFLICT PANEL: Panel A Exception Alert */}
      {exceptionInterviews.length > 0 && (
        <div className="p-5 rounded-2xl bg-gradient-to-r from-amber-950/40 via-slate-900 to-red-950/30 border border-amber-500/30 shadow-xl space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center space-x-2.5">
              <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <span className="font-bold text-white text-sm">
                  🚨 {exceptionInterviews.length} Interviews Affected — Panel A is Unavailable
                </span>
                <p className="text-xs text-slate-400">
                  Panel lead reported flight delay / sudden emergency. Constraint solver identified <strong className="text-emerald-400 font-semibold">Panel B</strong> as optimal replacement matching Full Stack/Cloud domain with availability starting 11:00 AM.
                </p>
              </div>
            </div>
            <button
              onClick={handleGenerateExceptionResolution}
              disabled={!!actionLoading}
              className="px-4 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-semibold shrink-0 cursor-pointer transition-colors"
            >
              Resolve with Panel B →
            </button>
          </div>

          <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 text-xs text-slate-300 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span className="text-slate-400">Affected Candidates:</span>{' '}
              <span className="font-mono text-slate-200">
                {exceptionInterviews.map((i) => i.studentName).slice(0, 4).join(', ')} (+4 more)
              </span>
            </div>
            <div className="text-emerald-400 text-[11px] font-medium">
              Autonomous Recommendation: Reallocate to Panel B in Room 202 (Aryabhata Block)
            </div>
          </div>
        </div>
      )}

      {/* PHASE 7: EMERGENCY EXCEPTION RESOLUTION APPROVAL CARD */}
      {exceptionApproval && (
        <div className="p-5 rounded-2xl bg-gradient-to-r from-amber-950/40 via-slate-900 to-orange-950/30 border border-amber-500/40 shadow-2xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center space-x-2">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30 uppercase tracking-wider">
                  Autonomous Exception Resolution
                </span>
                <span className="text-xs font-bold text-white">Pending Human Officer Approval</span>
              </div>
              <h3 className="text-base font-bold text-white mt-1">{exceptionApproval.title}</h3>
              <p className="text-xs text-slate-400">{exceptionApproval.description}</p>
            </div>

            <div className="flex items-center space-x-2 shrink-0">
              <button
                type="button"
                disabled={!!actionLoading}
                onClick={() => handleApplyExceptionResolution(exceptionApproval._id)}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-semibold text-xs shadow-lg shadow-emerald-600/30 flex items-center space-x-1.5 transition-all cursor-pointer"
              >
                <Check className="h-4 w-4" />
                <span>Approve & Apply Reallocation (Panel B)</span>
              </button>
            </div>
          </div>

          {/* Reallocation Slot Preview Table */}
          {exceptionApproval.proposedResolution?.reallocations && (
            <div className="max-h-56 overflow-y-auto rounded-xl border border-slate-800/80 bg-slate-900/60">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900 text-slate-400 text-[10px] uppercase tracking-wider sticky top-0">
                  <tr>
                    <th className="py-2 px-3">Candidate</th>
                    <th className="py-2 px-3">Original Time</th>
                    <th className="py-2 px-3">Reallocated Time</th>
                    <th className="py-2 px-3">Target Panel</th>
                    <th className="py-2 px-3">Target Room</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {exceptionApproval.proposedResolution.reallocations.map((r, idx) => (
                    <tr key={idx} className="hover:bg-slate-800/40">
                      <td className="py-2 px-3">
                        <div className="font-semibold text-white">{r.studentName}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{r.studentUsn}</div>
                      </td>
                      <td className="py-2 px-3 font-mono text-red-400 line-through">
                        {r.originalTime}
                      </td>
                      <td className="py-2 px-3 font-mono text-emerald-400 font-bold">
                        {r.newTime}
                      </td>
                      <td className="py-2 px-3 text-slate-200 font-medium">{r.targetPanelName}</td>
                      <td className="py-2 px-3 text-slate-400 font-mono">{r.targetRoomNumber}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* PENDING SCHEDULE PROPOSAL CARD */}
      {pendingProposal && (
        <div className="p-5 rounded-2xl bg-gradient-to-r from-purple-950/40 via-slate-900 to-indigo-950/30 border border-purple-500/30 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center space-x-2">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-purple-500/20 text-purple-300 border border-purple-500/30 uppercase tracking-wider">
                  Pending Schedule Proposal
                </span>
                <span className="font-mono text-xs font-bold text-white">
                  #{pendingProposal.proposalCode}
                </span>
              </div>
              <h3 className="text-base font-bold text-white mt-1">
                {pendingProposal.driveTitle || 'TechNova Solutions Drive'} — {pendingProposal.proposedInterviews.length} Slots Proposed
              </h3>
              <p className="text-xs text-slate-400">
                Deterministic slot allocation across active interview panels and rooms. Review and approve to commit.
              </p>
            </div>

            <div className="flex items-center space-x-2.5 shrink-0">
              <button
                type="button"
                disabled={!!actionLoading}
                onClick={() => handleRejectProposal(pendingProposal._id)}
                className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-slate-300 transition-colors"
              >
                Reject
              </button>
              <button
                type="button"
                disabled={!!actionLoading}
                onClick={() => handleApproveProposal(pendingProposal._id)}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-semibold text-xs shadow-lg shadow-emerald-600/30 flex items-center space-x-1.5 transition-all cursor-pointer"
              >
                <Check className="h-3.5 w-3.5" />
                <span>Approve & Finalize Schedule</span>
              </button>
            </div>
          </div>

          {/* Proposal Slots Table Preview */}
          <div className="max-h-56 overflow-y-auto rounded-xl border border-slate-800/80 bg-slate-900/60">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900 text-slate-400 text-[10px] uppercase tracking-wider sticky top-0">
                <tr>
                  <th className="py-2 px-3">Time</th>
                  <th className="py-2 px-3">Candidate</th>
                  <th className="py-2 px-3">Panel</th>
                  <th className="py-2 px-3">Room</th>
                  <th className="py-2 px-3">Scheduling Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {pendingProposal.proposedInterviews.map((slot, idx) => (
                  <tr key={idx} className="hover:bg-slate-800/40">
                    <td className="py-2 px-3 font-mono text-blue-400 font-semibold">
                      {slot.startTime} - {slot.endTime}
                    </td>
                    <td className="py-2 px-3">
                      <div className="font-semibold text-white">{slot.candidateName}</div>
                      <div className="text-[10px] text-slate-500 font-mono">{slot.candidateUsn}</div>
                    </td>
                    <td className="py-2 px-3 text-slate-300">{slot.panelName}</td>
                    <td className="py-2 px-3 text-slate-300 font-mono">{slot.roomNumber}</td>
                    <td className="py-2 px-3 text-slate-400 text-[11px]">{slot.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 1: TIMETABLE GRID VIEW */}
      {viewMode === 'TIMETABLE' && (
        <div className="rounded-2xl bg-[#0f172a]/90 border border-slate-800 shadow-xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center space-x-2">
              <Layers className="h-4 w-4 text-blue-400" />
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                Interview Timetable & Room Grid
              </h2>
            </div>
            <span className="text-xs text-slate-400">Date: Today</span>
          </div>

          <div className="overflow-x-auto">
            <div className="min-w-[700px]">
              {/* Columns Header: Panels */}
              <div className="grid grid-cols-5 gap-2 border-b border-slate-800 pb-2 text-xs font-semibold text-slate-300">
                <div className="text-slate-500 text-[11px] uppercase">Timeslot</div>
                {uniquePanels.slice(0, 4).map((p: any) => (
                  <div
                    key={p.id}
                    className={`p-2 rounded-lg text-center truncate ${
                      p.status === 'UNAVAILABLE'
                        ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                        : 'bg-slate-900 text-slate-200 border border-slate-800'
                    }`}
                  >
                    <div className="font-bold truncate">{p.name}</div>
                    <span className="text-[10px] text-slate-500 block">
                      {p.status === 'UNAVAILABLE' ? 'UNAVAILABLE' : 'ACTIVE'}
                    </span>
                  </div>
                ))}
              </div>

              {/* Rows: Time slots */}
              <div className="divide-y divide-slate-800/60 pt-2">
                {TIME_SLOTS.map((time) => {
                  return (
                    <div key={time} className="grid grid-cols-5 gap-2 py-2.5 items-center">
                      <div className="font-mono text-xs font-bold text-slate-400">{time}</div>

                      {uniquePanels.slice(0, 4).map((p: any) => {
                        const slotInterview = interviews.find(
                          (i) => i.panelId === p.id && i.startTime.startsWith(time.split(':')[0])
                        );

                        if (!slotInterview) {
                          return (
                            <div
                              key={p.id}
                              className="h-14 rounded-xl border border-dashed border-slate-800/80 bg-slate-900/30 flex items-center justify-center text-[10px] text-slate-600"
                            >
                              Free
                            </div>
                          );
                        }

                        const isException =
                          slotInterview.isException || slotInterview.panelStatus === 'UNAVAILABLE';

                        return (
                          <div
                            key={p.id}
                            onClick={() => setDetailInterview(slotInterview)}
                            className={`h-14 p-2 rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
                              isException
                                ? 'bg-amber-500/10 border-amber-500/30 hover:border-amber-500/60'
                                : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-white text-xs truncate">
                                {slotInterview.studentName}
                              </span>
                              {isException && (
                                <AlertTriangle className="h-3 w-3 text-amber-400 shrink-0" />
                              )}
                            </div>
                            <div className="flex items-center justify-between text-[10px] text-slate-400">
                              <span className="font-mono">{slotInterview.roomNumber}</span>
                              <span className="text-blue-400">{slotInterview.roundName.replace('Technical Round ', 'R')}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: LIST TABLE VIEW */}
      {viewMode === 'TABLE' && (
        <div className="rounded-2xl bg-[#0f172a]/90 border border-slate-800 shadow-xl overflow-hidden">
          <div className="p-4 border-b border-slate-800 flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search candidate, panel, or room..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-900/90 border border-slate-800 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">All Statuses</option>
              <option value="SCHEDULED">Scheduled</option>
              <option value="EXCEPTION_AFFECTED">Exception Affected</option>
              <option value="COMPLETED">Completed</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900/90 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Time & Date</th>
                  <th className="py-3 px-4">Candidate</th>
                  <th className="py-3 px-4">Company & Round</th>
                  <th className="py-3 px-4">Allocated Panel</th>
                  <th className="py-3 px-4">Allocated Room</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredInterviews.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-mono">
                      <div className="font-semibold text-white">{item.startTime} - {item.endTime}</div>
                      <div className="text-[10px] text-slate-500">{item.interviewDate}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-white">{item.studentName}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{item.studentUsn}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-slate-200">{item.companyName}</div>
                      <div className="text-[10px] text-blue-400">{item.roundName}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-slate-200">{item.panelName}</div>
                      {item.panelStatus === 'UNAVAILABLE' && (
                        <span className="text-[9px] text-red-400 font-semibold block">⚠️ Panel Unavailable</span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-300">
                      {item.roomNumber}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${
                          item.isException || item.status === 'EXCEPTION_AFFECTED'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                            : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        }`}
                      >
                        {item.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => setDetailInterview(item)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white"
                        title="View Details"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* INTERVIEW DETAIL MODAL */}
      {detailInterview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-[#0f172a] border border-slate-800 rounded-3xl max-w-lg w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div>
                <span className="text-lg font-bold text-white">{detailInterview.studentName}</span>
                <div className="text-xs text-slate-400 font-mono">
                  {detailInterview.studentUsn} • {detailInterview.roundName}
                </div>
              </div>
              <button
                onClick={() => setDetailInterview(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                <span className="text-slate-400 font-semibold uppercase text-[10px]">Session Schedule</span>
                <div className="font-mono text-blue-400 font-bold">
                  {detailInterview.interviewDate} @ {detailInterview.startTime} - {detailInterview.endTime} ({detailInterview.durationMinutes} mins)
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                  <span className="text-slate-400 font-semibold uppercase text-[10px]">Assigned Panel</span>
                  <div className="font-semibold text-white">{detailInterview.panelName}</div>
                  <span className="text-[10px] text-slate-500 block">Status: {detailInterview.panelStatus}</span>
                </div>

                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                  <span className="text-slate-400 font-semibold uppercase text-[10px]">Allocated Room</span>
                  <div className="font-semibold text-white">{detailInterview.roomNumber}</div>
                  <span className="text-[10px] text-slate-500 block">{detailInterview.roomBuilding}</span>
                </div>
              </div>

              {detailInterview.isException && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 space-y-1">
                  <div className="flex items-center space-x-1.5 font-bold">
                    <AlertTriangle className="h-4 w-4" />
                    <span>Active Scheduling Exception</span>
                  </div>
                  <p className="text-[11px] leading-relaxed">
                    {detailInterview.exceptionMessage || 'Panel A is unavailable. Needs resolution.'}
                  </p>
                </div>
              )}
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setDetailInterview(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-medium"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
