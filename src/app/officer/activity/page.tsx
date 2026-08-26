'use client';

import React, { useEffect, useState } from 'react';
import {
  Activity,
  Shield,
  CheckCircle2,
  Clock,
  RefreshCw,
  Search,
  Filter,
  Terminal,
  Layers,
  Sparkles,
  Bot,
  UserCheck,
  AlertTriangle,
} from 'lucide-react';

interface ActivityItem {
  _id: string;
  agentName: string;
  actionType: string;
  reason: string;
  status: string;
  humanApproved: boolean;
  affectedEntitiesCount?: number;
  affectedSummary?: string;
  inputData?: any;
  outputData?: any;
  timestamp: string;
}

export default function OfficerActivityPage() {
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedItem, setSelectedItem] = useState<ActivityItem | null>(null);

  const fetchActivities = async () => {
    try {
      setRefreshing(true);
      const res = await fetch('/api/officer/activity');
      const json = await res.json();
      if (json.success && json.data) {
        setActivities(json.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchActivities();
  }, []);

  const filtered = activities.filter((a) => {
    const q = search.toLowerCase();
    return (
      a.agentName.toLowerCase().includes(q) ||
      a.actionType.toLowerCase().includes(q) ||
      a.reason.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
            <Activity className="h-5 w-5 text-emerald-400" />
            <span>Agent Operations Audit Trail</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Immutable chronological record of all autonomous tool executions, eligibility checks, and human approvals.
          </p>
        </div>

        <button
          onClick={fetchActivities}
          disabled={refreshing}
          className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white"
          title="Refresh"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin text-emerald-400' : ''}`} />
        </button>
      </div>

      {/* KPI Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-[#0f172a]/90 border border-slate-800 space-y-1">
          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
            Total Actions Logged
          </span>
          <div className="text-2xl font-bold text-white font-mono">{activities.length}</div>
          <span className="text-[11px] text-slate-500 block">Immutable MongoDB logs</span>
        </div>

        <div className="p-4 rounded-2xl bg-[#0f172a]/90 border border-slate-800 space-y-1">
          <span className="text-[10px] font-semibold text-emerald-400 uppercase tracking-wider">
            Human Approved
          </span>
          <div className="text-2xl font-bold text-emerald-400 font-mono">
            {activities.filter((a) => a.humanApproved).length}
          </div>
          <span className="text-[11px] text-slate-500 block">Verified by officer</span>
        </div>

        <div className="p-4 rounded-2xl bg-[#0f172a]/90 border border-slate-800 space-y-1">
          <span className="text-[10px] font-semibold text-purple-400 uppercase tracking-wider">
            Tool Executions
          </span>
          <div className="text-2xl font-bold text-purple-400 font-mono">
            {activities.filter((a) => a.actionType.includes('TOOL') || a.actionType.includes('AGENT')).length}
          </div>
          <span className="text-[11px] text-slate-500 block">Gemini Orchestrator</span>
        </div>

        <div className="p-4 rounded-2xl bg-[#0f172a]/90 border border-slate-800 space-y-1">
          <span className="text-[10px] font-semibold text-blue-400 uppercase tracking-wider">
            Active Engines
          </span>
          <div className="text-2xl font-bold text-blue-400 font-mono">4</div>
          <span className="text-[11px] text-slate-500 block">Eligibility, Matching, Schedule, Agent</span>
        </div>
      </div>

      {/* Activity Table */}
      <div className="rounded-2xl bg-[#0f172a]/90 border border-slate-800 shadow-xl overflow-hidden">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search actions by agent name or action type..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-900/90 border border-slate-800 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
            />
          </div>
          <span className="text-xs text-slate-400 font-mono">{filtered.length} entries</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/90 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Agent / Actor</th>
                <th className="py-3 px-4">Action Type</th>
                <th className="py-3 px-4">Reason / Summary</th>
                <th className="py-3 px-3">Approval</th>
                <th className="py-3 px-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filtered.map((item) => (
                <tr key={item._id} className="hover:bg-slate-800/40">
                  <td className="py-3 px-4 font-mono text-slate-400 whitespace-nowrap">
                    {new Date(item.timestamp).toLocaleString([], {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </td>
                  <td className="py-3 px-4 font-semibold text-white">
                    <div className="flex items-center space-x-1.5">
                      <Bot className="h-3.5 w-3.5 text-purple-400 shrink-0" />
                      <span className="truncate">{item.agentName}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 font-mono text-blue-400">{item.actionType}</td>
                  <td className="py-3 px-4 text-slate-300 max-w-xs truncate">{item.reason}</td>
                  <td className="py-3 px-3">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${
                        item.humanApproved
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : 'bg-slate-800 text-slate-400 border border-slate-700'
                      }`}
                    >
                      {item.humanApproved ? 'Approved' : 'Autonomous'}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right">
                    <button
                      onClick={() => setSelectedItem(item)}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white"
                      title="Inspect Payload"
                    >
                      <Terminal className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payload Inspection Modal */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-[#0f172a] border border-slate-800 rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div>
                <span className="text-base font-bold text-white">{selectedItem.actionType}</span>
                <div className="text-xs text-slate-400">{selectedItem.agentName}</div>
              </div>
              <button
                onClick={() => setSelectedItem(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                <span className="text-slate-400 font-semibold uppercase text-[10px]">Reason & Description</span>
                <p className="text-slate-200">{selectedItem.reason}</p>
              </div>

              {selectedItem.inputData && (
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                  <span className="text-slate-400 font-semibold uppercase text-[10px]">Input Parameters</span>
                  <pre className="p-2 rounded bg-slate-950 font-mono text-[10px] text-slate-300 max-h-32 overflow-y-auto">
                    {JSON.stringify(selectedItem.inputData, null, 2)}
                  </pre>
                </div>
              )}

              {selectedItem.outputData && (
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                  <span className="text-slate-400 font-semibold uppercase text-[10px]">Output Result</span>
                  <pre className="p-2 rounded bg-slate-950 font-mono text-[10px] text-slate-300 max-h-32 overflow-y-auto">
                    {JSON.stringify(selectedItem.outputData, null, 2)}
                  </pre>
                </div>
              )}
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setSelectedItem(null)}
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
