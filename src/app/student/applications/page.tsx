'use client';

import React from 'react';
import { Briefcase } from 'lucide-react';

export default function StudentApplicationsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
          <Briefcase className="h-5 w-5 text-emerald-400" />
          <span>My Applications</span>
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Track company application statuses, match scores, and interview progress.
        </p>
      </div>

      <div className="p-8 rounded-2xl bg-[#0f172a]/90 border border-slate-800 text-center max-w-xl mx-auto space-y-3 my-8">
        <div className="h-12 w-12 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center mx-auto">
          <Briefcase className="h-6 w-6" />
        </div>
        <h2 className="text-base font-bold text-white">Applications Workspace</h2>
        <p className="text-xs text-slate-400">
          Detailed application submission history and live status tracking will be expanded in upcoming phases.
        </p>
      </div>
    </div>
  );
}
