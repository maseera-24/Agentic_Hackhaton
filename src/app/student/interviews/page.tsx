'use client';

import React, { useEffect, useState } from 'react';
import {
  Calendar,
  Clock,
  Building2,
  Users,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';

interface StudentInterviewItem {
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
}

export default function StudentInterviewsPage() {
  const [interviews, setInterviews] = useState<StudentInterviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchStudentInterviews = async () => {
    try {
      setRefreshing(true);
      const res = await fetch('/api/student/dashboard');
      const json = await res.json();
      if (json.success && json.data?.upcomingInterviews) {
        setInterviews(json.data.upcomingInterviews);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchStudentInterviews();
  }, []);

  return (
    <div className="space-y-6 pb-12">
      <div className="flex items-center justify-between border-b border-slate-800/80 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
            <Calendar className="h-5 w-5 text-blue-400" />
            <span>My Scheduled Interviews</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Confirmed assessment and technical evaluation sessions with room allocations and panel assignments.
          </p>
        </div>

        <button
          onClick={fetchStudentInterviews}
          disabled={refreshing}
          className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white"
          title="Refresh"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin text-blue-400' : ''}`} />
        </button>
      </div>

      {loading ? (
        <div className="p-8 text-center text-xs text-slate-400">Loading interview sessions...</div>
      ) : interviews.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {interviews.map((item) => (
            <div
              key={item.id}
              className="p-5 rounded-2xl bg-[#0f172a]/90 border border-slate-800 shadow-xl space-y-4"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-base font-bold text-white">{item.companyName}</h3>
                  <div className="text-xs text-blue-400 font-medium">
                    {item.role} • {item.roundName}
                  </div>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${
                    item.isException
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                      : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  }`}
                >
                  {item.status.replace('_', ' ')}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs pt-1 border-t border-slate-800/80">
                <div className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-1">
                  <span className="text-slate-400 text-[10px] font-semibold uppercase block">
                    Timeslot
                  </span>
                  <div className="font-mono text-emerald-400 font-bold">
                    {item.date} @ {item.startTime} - {item.endTime}
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-1">
                  <span className="text-slate-400 text-[10px] font-semibold uppercase block">
                    Allocated Room
                  </span>
                  <div className="font-semibold text-slate-200 truncate">{item.room}</div>
                </div>
              </div>

              {item.isException && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs flex items-center space-x-2">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>Schedule update required (Panel re-allocation pending officer approval).</span>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="p-12 rounded-2xl bg-[#0f172a]/90 border border-slate-800 text-center space-y-2">
          <Calendar className="h-8 w-8 text-slate-500 mx-auto" />
          <h3 className="text-sm font-semibold text-white">No interviews scheduled yet</h3>
          <p className="text-xs text-slate-400">
            Once you are shortlisted and the placement officer confirms interview slots, your sessions will appear here.
          </p>
        </div>
      )}
    </div>
  );
}
