'use client';

import React from 'react';
import { User } from 'lucide-react';

export default function StudentProfilePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
          <User className="h-5 w-5 text-emerald-400" />
          <span>Student Candidate Profile</span>
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Academic records, verified technical skills, project portfolio, and resume.
        </p>
      </div>

      <div className="p-8 rounded-2xl bg-[#0f172a]/90 border border-slate-800 text-center max-w-xl mx-auto space-y-3 my-8">
        <div className="h-12 w-12 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center mx-auto">
          <User className="h-6 w-6" />
        </div>
        <h2 className="text-base font-bold text-white">Profile Management</h2>
        <p className="text-xs text-slate-400">
          Resume text extraction, project portfolio updates, and skill endorsement tools will be active here.
        </p>
      </div>
    </div>
  );
}
