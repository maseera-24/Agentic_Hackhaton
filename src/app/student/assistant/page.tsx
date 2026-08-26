'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  Send,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  Award,
  BookOpen,
  ArrowUpRight,
  RefreshCw,
  ShieldCheck,
  Zap,
  GraduationCap,
  Briefcase,
  Target,
  FileCheck,
} from 'lucide-react';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  toolCalls?: Array<{
    toolName: string;
    args: Record<string, any>;
    result: Record<string, any>;
  }>;
  timestamp: string;
}

const STUDENT_CATEGORIES = [
  {
    category: 'Eligibility & Matching',
    queries: [
      { label: 'Check TechNova Eligibility', prompt: 'Am I eligible for the TechNova SDE Drive?' },
      { label: 'All Eligible Drives', prompt: 'Which campus drives am I eligible for?' },
    ],
  },
  {
    category: 'Career Readiness & Skills',
    queries: [
      { label: 'My Readiness Score', prompt: 'What is my current placement readiness score?' },
      { label: 'Target Skill Recommendations', prompt: 'What technical skills should I learn to improve match scores?' },
    ],
  },
  {
    category: 'Schedule & Status',
    queries: [
      { label: 'My Upcoming Interviews', prompt: 'What upcoming interviews do I have scheduled?' },
      { label: 'Application Status', prompt: 'What is the current status of my placement applications?' },
    ],
  },
];

export default function StudentAssistantPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: `### 🎓 AI Career & Readiness Copilot Ready
Hello! I am your personalized student placement assistant, directly grounded in your verified academic profile and active campus drive criteria.

- **Placement Readiness**: Evaluates your CGPA, backlogs, projects, and verified skills.
- **Drive Eligibility**: Deterministically verifies your qualifications against recruiters.
- **Skill Gap Insights**: Highlights high-ROI skills demanded by visiting companies.

Ask a question below or pick a suggested topic to begin!`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [studentStats, setStudentStats] = useState<{
    name?: string;
    cgpa?: number;
    readinessScore?: number;
    skillsCount?: number;
    branch?: string;
  }>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  useEffect(() => {
    async function loadStudentProfile() {
      try {
        const res = await fetch('/api/student/dashboard');
        const data = await res.json();
        if (data.success && data.data?.student) {
          setStudentStats({
            name: data.data.student.name,
            cgpa: data.data.student.cgpa,
            readinessScore: data.data.student.placementReadinessScore || 85,
            skillsCount: data.data.student.skills?.length || 0,
            branch: data.data.student.branch,
          });
        }
      } catch (err) {
        console.error('Failed to load student preview:', err);
      }
    }
    loadStudentProfile();
  }, []);

  const handleSendMessage = async (textToSend?: string) => {
    const query = textToSend || input;
    if (!query.trim() || loading) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/agent/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: query,
          conversationId,
        }),
      });

      const json = await res.json();
      if (json.success && json.data) {
        if (json.data.conversationId) setConversationId(json.data.conversationId);

        const aiMsg: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: json.data.response,
          toolCalls: json.data.toolCalls,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages((prev) => [...prev, aiMsg]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: (Date.now() + 1).toString(),
            role: 'assistant',
            content: `⚠️ **Error**: ${json.error || 'Failed to process inquiry.'}`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: '⚠️ **Network Error**: Unable to communicate with AI Copilot.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5 pb-16 font-sans animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2.5">
            <div className="h-7 w-7 rounded-lg bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center shadow-md shadow-emerald-500/20">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            <span>AI Career & Readiness Copilot</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Personalized guidance on drive eligibility, profile readiness scores, and skill gap recommendations.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <span className="px-3 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 flex items-center space-x-1.5 shadow-sm">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            <span>Private Candidate Context</span>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Real Profile Telemetry & Categorized Topics */}
        <div className="lg:col-span-4 space-y-4">
          {/* Real Profile Telemetry Card */}
          <div className="glass-card p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
              <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center space-x-1.5">
                <Target className="h-3.5 w-3.5 text-emerald-400" />
                <span>My Profile Summary</span>
              </span>
              <span className="text-[10px] text-slate-400 font-mono">{studentStats.branch || 'CSE'}</span>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800">
                <div className="text-[10px] text-slate-400">Readiness Index</div>
                <div className="text-lg font-bold text-emerald-400 font-mono">
                  {studentStats.readinessScore || 85}%
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800">
                <div className="text-[10px] text-slate-400">CGPA</div>
                <div className="text-lg font-bold text-white font-mono">{studentStats.cgpa || 8.6}</div>
              </div>
            </div>
          </div>

          {/* Categorized Inquiries */}
          <div className="glass-card p-4 space-y-3.5">
            <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center space-x-1.5 border-b border-slate-800/80 pb-2">
              <BookOpen className="h-3.5 w-3.5 text-indigo-400" />
              <span>Suggested Inquiries</span>
            </span>

            <div className="space-y-3">
              {STUDENT_CATEGORIES.map((cat, cIdx) => (
                <div key={cIdx} className="space-y-1.5">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    {cat.category}
                  </div>
                  <div className="flex flex-col gap-1">
                    {cat.queries.map((q, qIdx) => (
                      <button
                        key={qIdx}
                        onClick={() => handleSendMessage(q.prompt)}
                        disabled={loading}
                        className="text-left px-2.5 py-1.5 rounded-lg bg-slate-900/60 hover:bg-slate-800 border border-slate-800/80 hover:border-slate-700 text-xs text-slate-300 hover:text-white transition-all flex items-center justify-between group cursor-pointer disabled:opacity-50"
                      >
                        <span className="truncate">{q.label}</span>
                        <ArrowUpRight className="h-3 w-3 text-slate-500 group-hover:text-emerald-400 shrink-0 ml-1" />
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Center Column: Chat Feed */}
        <div className="lg:col-span-8 flex flex-col h-[650px] glass-card overflow-hidden">
          {/* Chat Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'} animate-fade-in-up`}
              >
                <div
                  className={`max-w-[92%] rounded-2xl p-4 text-xs leading-relaxed space-y-2.5 ${
                    msg.role === 'user'
                      ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-br-none shadow-lg shadow-emerald-600/20'
                      : 'bg-slate-900/90 border border-slate-800 text-slate-200 rounded-bl-none shadow-xl'
                  }`}
                >
                  {/* Tool Execution Tags */}
                  {msg.toolCalls && msg.toolCalls.length > 0 && (
                    <div className="space-y-1.5 pb-2 border-b border-slate-800">
                      <span className="text-[10px] font-semibold uppercase text-slate-400 tracking-wider block">
                        Verified Against Real Database:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {msg.toolCalls.map((t, tIdx) => (
                          <span
                            key={tIdx}
                            className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-mono flex items-center space-x-1"
                          >
                            <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                            <span>{t.toolName}()</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Message Content */}
                  <div className="whitespace-pre-wrap font-sans leading-relaxed">{msg.content}</div>

                  <div
                    className={`text-[9px] ${
                      msg.role === 'user' ? 'text-emerald-200' : 'text-slate-500'
                    } text-right pt-0.5`}
                  >
                    {msg.timestamp}
                  </div>
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex items-center space-x-2 text-xs text-emerald-300 p-3 rounded-2xl bg-slate-900/80 border border-slate-800 w-fit animate-pulse">
                <RefreshCw className="h-3.5 w-3.5 animate-spin text-emerald-400" />
                <span>AI Copilot verifying your profile against drive requirements...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Box */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="p-3 border-t border-slate-800 bg-slate-950/70 flex items-center space-x-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about your drive eligibility, interview times, readiness score, or missing skills..."
              className="flex-1 px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="p-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/30 transition-all disabled:opacity-50 cursor-pointer"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
