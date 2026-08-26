'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Bot,
  Sparkles,
  Upload,
  FileText,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  Building2,
  Calendar,
  Layers,
  Check,
  Edit3,
  RefreshCw,
  Clock,
  ShieldCheck,
} from 'lucide-react';

const SAMPLE_JDS = [
  {
    label: 'TechNova SDE-1 (₹18.5 LPA)',
    text: `TechNova Solutions is hiring Software Development Engineers (SDE-I) for our Bengaluru engineering campus.

Role: Software Development Engineer - I
Location: Bengaluru, India (Hybrid)
Package / CTC: ₹18.5 LPA

Eligibility Criteria:
- Degree: B.Tech / B.E in Computer Science, Information Science, or AI & Data Science
- Minimum CGPA: 7.5 and above throughout academics
- Backlogs: 0 active backlogs allowed
- Batch: 2026 Graduating Batch

Core Technical Requirements:
- Strong proficiency in Data Structures and Algorithms (DSA)
- Hands-on experience with React, TypeScript, and Node.js
- Good understanding of MongoDB and PostgreSQL databases
- Basic knowledge of Docker containers and AWS cloud services

Preferred Qualifications:
- Familiarity with Kubernetes, Kafka, and Redis caching
- Contributions to open-source software or hackathon projects

Recruitment Selection Process:
1. Online Coding Assessment (DSA & CS Fundamentals)
2. Technical Interview Round 1 (Data Structures & Coding)
3. Technical Interview Round 2 (System Architecture & Fullstack)
4. HR & Cultural Alignment Interview`,
  },
  {
    label: 'FinEdge Quant MTS (₹24 LPA)',
    text: `FinEdge Global is hiring Member of Technical Staff - Quantitative Systems for Mumbai trading floor.

Role: Member of Technical Staff - FinTech
Location: Mumbai, India (On-site)
Package: ₹24.0 LPA

Eligibility Criteria:
- B.Tech / B.E in CSE, ISE, ECE
- Minimum CGPA: 8.0
- No active backlogs
- Batch: 2026

Required Skills:
- Advanced C++, Java, Multi-threading, Low-latency systems
- Data Structures & Algorithms
- SQL, Distributed consensus

Preferred Skills:
- Kafka, Redis, Financial ledger architectures

Interview Process:
1. Quantitative Problem Solving Test
2. Core Algorithmic Round
3. System Design & Low Latency Round
4. Managing Director Round`,
  },
];

export default function CreateDriveWithAIPage() {
  const router = useRouter();

  // Input states
  const [activeTab, setActiveTab] = useState<'PASTE' | 'UPLOAD'>('PASTE');
  const [jdText, setJdText] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // Workflow states
  const [step, setStep] = useState<'INPUT' | 'ANALYZING' | 'REVIEW' | 'SUCCESS'>('INPUT');
  const [pipelineProgress, setPipelineProgress] = useState<'UPLOADING' | 'PARSING' | 'GEMINI' | 'DONE'>('UPLOADING');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Extracted Data Editable Form state
  const [extractedData, setExtractedData] = useState({
    companyName: '',
    role: '',
    packageLpa: 12.0,
    location: '',
    jobType: 'FULL_TIME' as 'FULL_TIME' | 'INTERN_TO_FTE' | 'INTERNSHIP',
    minimumCgpa: 7.0,
    allowedBranches: [] as string[],
    maxBacklogs: 0,
    graduationYear: 2026,
    requiredSkills: [] as string[],
    preferredSkills: [] as string[],
    interviewProcess: [] as string[],
    otherEligibilityCriteria: [] as string[],
    applicationDeadline: '',
    driveDate: '',
    rawText: '',
  });

  const [createdDriveInfo, setCreatedDriveInfo] = useState<{ id: string; title: string; companyName: string } | null>(null);

  // Analyze JD Handler
  const handleAnalyze = async () => {
    setError(null);

    if (activeTab === 'PASTE' && (!jdText || jdText.trim().length < 30)) {
      setError('Please enter a complete job description (at least 30 characters).');
      return;
    }

    if (activeTab === 'UPLOAD' && !selectedFile) {
      setError('Please select a valid PDF or text document.');
      return;
    }

    setStep('ANALYZING');
    setPipelineProgress('PARSING');

    try {
      let res: Response;

      if (activeTab === 'UPLOAD' && selectedFile) {
        setPipelineProgress('PARSING');
        const formData = new FormData();
        formData.append('file', selectedFile);

        setPipelineProgress('GEMINI');
        res = await fetch('/api/officer/jd/analyze', {
          method: 'POST',
          body: formData,
        });
      } else {
        setPipelineProgress('GEMINI');
        res = await fetch('/api/officer/jd/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: jdText.trim() }),
        });
      }

      const result = await res.json();

      if (!res.ok || !result.success) {
        setError(result.error || 'Gemini was unable to analyze this job description.');
        setStep('INPUT');
        return;
      }

      const d = result.data;
      setExtractedData({
        companyName: d.companyName || 'Tech Company',
        role: d.role || 'Software Engineer',
        packageLpa: d.packageLpa || 12.0,
        location: d.location || 'Bengaluru, India',
        jobType: d.jobType || 'FULL_TIME',
        minimumCgpa: d.minimumCgpa ?? 7.0,
        allowedBranches: d.allowedBranches || ['Computer Science and Engineering', 'Information Science and Engineering'],
        maxBacklogs: d.maxBacklogs ?? 0,
        graduationYear: d.graduationYears?.[0] || 2026,
        requiredSkills: d.requiredSkills || ['DSA', 'Problem Solving'],
        preferredSkills: d.preferredSkills || [],
        interviewProcess: d.interviewProcess || ['Technical Round', 'HR Round'],
        otherEligibilityCriteria: d.otherEligibilityCriteria || [],
        applicationDeadline: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
        driveDate: new Date(Date.now() + 10 * 86400000).toISOString().split('T')[0],
        rawText: result.rawText || jdText,
      });

      setPipelineProgress('DONE');
      setStep('REVIEW');
    } catch {
      setError('Network error while communicating with AI service.');
      setStep('INPUT');
    }
  };

  // Human Approval & Drive Creation
  const handleApproveAndCreate = async () => {
    setSaving(true);
    setError(null);

    try {
      const res = await fetch('/api/officer/drives/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(extractedData),
      });

      const result = await res.json();

      if (!res.ok || !result.success) {
        setError(result.error || 'Failed to create placement drive.');
        setSaving(false);
        return;
      }

      setCreatedDriveInfo(result.drive);
      setStep('SUCCESS');
    } catch {
      setError('Network error while saving placement drive.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-16">
      {/* Top Header */}
      <div className="flex items-center justify-between border-b border-slate-800/80 pb-4">
        <div>
          <div className="flex items-center space-x-2">
            <Link
              href="/officer/drives"
              className="text-xs text-slate-400 hover:text-white flex items-center space-x-1 transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Drives</span>
            </Link>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight mt-1 flex items-center space-x-2.5">
            <Sparkles className="h-6 w-6 text-blue-400" />
            <span>Create Placement Drive with Gemini GenAI</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Autonomous JD parsing, structured eligibility extraction, and human-in-the-loop drive approval.
          </p>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-start space-x-2.5">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span className="leading-relaxed">{error}</span>
        </div>
      )}

      {/* STEP 1: INPUT SCREEN */}
      {step === 'INPUT' && (
        <div className="space-y-6">
          {/* Quick Presets Banner */}
          <div className="p-4 rounded-2xl bg-[#0f172a]/80 border border-slate-800 space-y-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Demo Preset Job Descriptions (Click to load):
            </span>
            <div className="flex flex-wrap gap-2 pt-1">
              {SAMPLE_JDS.map((sample, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setJdText(sample.text);
                    setActiveTab('PASTE');
                    setError(null);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-xs text-slate-200 hover:text-blue-400 transition-colors flex items-center space-x-1.5 cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5 text-blue-400" />
                  <span>{sample.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Tab Switcher: Paste vs Upload */}
          <div className="p-6 rounded-2xl bg-[#0f172a]/90 border border-slate-800 shadow-xl space-y-5">
            <div className="flex border-b border-slate-800 space-x-4">
              <button
                type="button"
                onClick={() => setActiveTab('PASTE')}
                className={`pb-3 text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                  activeTab === 'PASTE'
                    ? 'text-blue-400 border-b-2 border-blue-500'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Paste Job Description
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('UPLOAD')}
                className={`pb-3 text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                  activeTab === 'UPLOAD'
                    ? 'text-blue-400 border-b-2 border-blue-500'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Upload PDF Document
              </button>
            </div>

            {activeTab === 'PASTE' ? (
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                  Company Job Description Text
                </label>
                <textarea
                  rows={12}
                  value={jdText}
                  onChange={(e) => setJdText(e.target.value)}
                  placeholder="Paste complete company JD including role, CTC package, minimum CGPA, eligible branches, required skills, and interview rounds..."
                  className="w-full p-4 rounded-xl bg-slate-900/90 border border-slate-700/80 text-slate-100 placeholder-slate-500 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 leading-relaxed"
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                  Upload PDF Job Description
                </label>
                <div className="border-2 border-dashed border-slate-700 hover:border-blue-500/60 rounded-2xl p-8 text-center transition-colors bg-slate-900/50">
                  <Upload className="h-8 w-8 text-blue-400 mx-auto mb-3" />
                  <p className="text-xs font-medium text-slate-200">
                    {selectedFile ? selectedFile.name : 'Drag & drop your PDF file here, or browse files'}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">PDF documents up to 10MB supported</p>
                  <input
                    type="file"
                    accept=".pdf,.txt"
                    onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                    className="mt-4 text-xs text-slate-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:bg-blue-600 file:text-white hover:file:bg-blue-500 cursor-pointer"
                  />
                </div>
              </div>
            )}

            {/* Submit Action */}
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={handleAnalyze}
                className="px-5 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold text-xs shadow-lg shadow-blue-600/30 flex items-center space-x-2 transition-all cursor-pointer"
              >
                <Sparkles className="h-4 w-4" />
                <span>Analyze with Gemini</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: ANALYZING PIPELINE PROGRESS */}
      {step === 'ANALYZING' && (
        <div className="p-8 rounded-2xl bg-[#0f172a]/90 border border-slate-800 shadow-xl max-w-lg mx-auto text-center space-y-6">
          <div className="h-14 w-14 rounded-2xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center mx-auto text-blue-400">
            <Bot className="h-7 w-7 animate-pulse" />
          </div>

          <div>
            <h2 className="text-base font-bold text-white">AI Extraction in Progress</h2>
            <p className="text-xs text-slate-400 mt-1">
              Google Gemini is parsing eligibility requirements and normalizing skills.
            </p>
          </div>

          <div className="space-y-3 text-left max-w-xs mx-auto text-xs">
            <div className="flex items-center space-x-2.5 text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              <span>Document content loaded</span>
            </div>
            <div className="flex items-center space-x-2.5 text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              <span>Text extraction complete</span>
            </div>
            <div className="flex items-center space-x-2.5 text-blue-400 font-semibold animate-pulse">
              <RefreshCw className="h-4 w-4 animate-spin" />
              <span>Gemini GenAI structuring JSON criteria...</span>
            </div>
            <div className="flex items-center space-x-2.5 text-slate-500">
              <Clock className="h-4 w-4" />
              <span>Officer review pending</span>
            </div>
          </div>
        </div>
      )}

      {/* STEP 3: HUMAN REVIEW & EDIT SCREEN */}
      {step === 'REVIEW' && (
        <div className="space-y-6">
          {/* AI Banner */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-950/40 via-slate-900 to-indigo-950/30 border border-blue-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-xl bg-blue-500/20 text-blue-400 shrink-0">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <span className="font-bold text-white text-sm">
                  Extracted by Gemini — Review before creating drive
                </span>
                <p className="text-xs text-slate-400">
                  Review and adjust any extracted criteria below. Changes will be saved upon your approval.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setStep('INPUT')}
              className="text-xs text-slate-400 hover:text-slate-200 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800/60"
            >
              Analyze Again
            </button>
          </div>

          {/* Interactive Edit Form */}
          <div className="p-6 rounded-2xl bg-[#0f172a]/90 border border-slate-800 shadow-xl space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Company Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                  Company Name
                </label>
                <input
                  type="text"
                  value={extractedData.companyName}
                  onChange={(e) => setExtractedData({ ...extractedData, companyName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Role Title */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                  Job Role / Designation
                </label>
                <input
                  type="text"
                  value={extractedData.role}
                  onChange={(e) => setExtractedData({ ...extractedData, role: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Package LPA */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                  CTC Package (LPA in ₹)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={extractedData.packageLpa}
                  onChange={(e) => setExtractedData({ ...extractedData, packageLpa: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-emerald-400 font-mono font-bold text-xs focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Location */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                  Job Location
                </label>
                <input
                  type="text"
                  value={extractedData.location}
                  onChange={(e) => setExtractedData({ ...extractedData, location: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Minimum CGPA */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                  Minimum CGPA Cutoff (Scale of 10)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="10"
                  value={extractedData.minimumCgpa}
                  onChange={(e) => setExtractedData({ ...extractedData, minimumCgpa: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-blue-400 font-mono font-bold text-xs focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Max Backlogs */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                  Maximum Active Backlogs Allowed
                </label>
                <input
                  type="number"
                  min="0"
                  max="10"
                  value={extractedData.maxBacklogs}
                  onChange={(e) => setExtractedData({ ...extractedData, maxBacklogs: parseInt(e.target.value) || 0 })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono text-xs focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* Allowed Branches */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Eligible Engineering Branches (Comma separated)
              </label>
              <input
                type="text"
                value={extractedData.allowedBranches.join(', ')}
                onChange={(e) =>
                  setExtractedData({
                    ...extractedData,
                    allowedBranches: e.target.value.split(',').map((b) => b.trim()).filter(Boolean),
                  })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs font-mono focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Required Skills */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Required Technical Skills (Comma separated)
              </label>
              <input
                type="text"
                value={extractedData.requiredSkills.join(', ')}
                onChange={(e) =>
                  setExtractedData({
                    ...extractedData,
                    requiredSkills: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                  })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-emerald-400 text-xs font-mono focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Preferred Skills */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Preferred / Nice-to-Have Skills (Comma separated)
              </label>
              <input
                type="text"
                value={extractedData.preferredSkills.join(', ')}
                onChange={(e) =>
                  setExtractedData({
                    ...extractedData,
                    preferredSkills: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                  })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 text-xs font-mono focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Interview Process */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Interview Selection Rounds (Comma separated)
              </label>
              <input
                type="text"
                value={extractedData.interviewProcess.join(', ')}
                onChange={(e) =>
                  setExtractedData({
                    ...extractedData,
                    interviewProcess: e.target.value.split(',').map((r) => r.trim()).filter(Boolean),
                  })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs font-mono focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Deadlines & Dates */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-800">
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                  Application Deadline
                </label>
                <input
                  type="date"
                  value={extractedData.applicationDeadline}
                  onChange={(e) => setExtractedData({ ...extractedData, applicationDeadline: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                  Drive / Assessment Date
                </label>
                <input
                  type="date"
                  value={extractedData.driveDate}
                  onChange={(e) => setExtractedData({ ...extractedData, driveDate: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* Approval CTA */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setStep('INPUT')}
                className="px-4 py-2.5 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs font-medium transition-colors cursor-pointer"
              >
                Back / Cancel
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={handleApproveAndCreate}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-semibold text-xs shadow-lg shadow-emerald-600/30 flex items-center space-x-2 transition-all cursor-pointer disabled:opacity-50"
              >
                {saving ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    <span>Creating Placement Drive...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-4 w-4" />
                    <span>Approve & Create Placement Drive</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 4: SUCCESS CONFIRMATION SCREEN */}
      {step === 'SUCCESS' && (
        <div className="p-8 rounded-2xl bg-[#0f172a]/90 border border-emerald-500/30 shadow-2xl max-w-lg mx-auto text-center space-y-6">
          <div className="h-14 w-14 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center mx-auto text-emerald-400">
            <CheckCircle2 className="h-8 w-8" />
          </div>

          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
              Drive Successfully Created
            </span>
            <h2 className="text-xl font-bold text-white mt-1">
              {createdDriveInfo?.companyName} — {extractedData.role}
            </h2>
            <div className="text-xs text-emerald-400 font-mono font-semibold mt-1">
              ₹{extractedData.packageLpa} LPA • Minimum CGPA: {extractedData.minimumCgpa}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 text-left text-xs space-y-2 text-slate-300">
            <div className="flex items-center space-x-2 text-emerald-400">
              <Check className="h-3.5 w-3.5" />
              <span>Job description analyzed by Gemini</span>
            </div>
            <div className="flex items-center space-x-2 text-emerald-400">
              <Check className="h-3.5 w-3.5" />
              <span>Structured criteria validated</span>
            </div>
            <div className="flex items-center space-x-2 text-emerald-400">
              <Check className="h-3.5 w-3.5" />
              <span>Placement Officer approval received</span>
            </div>
            <div className="flex items-center space-x-2 text-emerald-400">
              <Check className="h-3.5 w-3.5" />
              <span>PlacementDrive record created in MongoDB</span>
            </div>
          </div>

          <div className="flex items-center justify-center space-x-3 pt-2">
            <Link
              href="/officer/drives"
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs shadow-lg shadow-blue-600/30 transition-all"
            >
              View All Drives
            </Link>

            <button
              type="button"
              onClick={() => {
                setStep('INPUT');
                setJdText('');
                setSelectedFile(null);
                setCreatedDriveInfo(null);
              }}
              className="px-4 py-2.5 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs font-medium transition-colors"
            >
              Create Another Drive
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
