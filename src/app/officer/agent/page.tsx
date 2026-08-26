'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Bot,
  Send,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ChevronRight,
  ChevronDown,
  RefreshCw,
  Terminal,
  Shield,
  Layers,
  Database,
  ArrowUpRight,
  Code,
  Zap,
  Play,
  Check,
  Building2,
  Users,
  Calendar,
  Award,
  TrendingUp,
  FileCheck,
  AlertCircle,
  HelpCircle,
  Eye,
  SlidersHorizontal,
} from 'lucide-react';

interface ToolExecution {
  toolName: string;
  args: Record<string, any>;
  result: Record<string, any>;
  durationMs?: number;
  timestamp?: string;
  status?: 'COMPLETED' | 'RUNNING' | 'REQUIRES_APPROVAL' | 'FAILED';
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  toolCalls?: ToolExecution[];
  requiresApproval?: boolean;
  approvalData?: {
    type: 'SHORTLIST' | 'SCHEDULE' | 'EXCEPTION_RESOLUTION' | 'FINAL_SELECTION';
    approvalId?: string;
    title?: string;
    impactSummary?: string;
    isApproved?: boolean;
  };
  timestamp: string;
}

// 10 Key Hackathon Demo Guide Steps
const DEMO_STEPS = [
  { step: 1, label: '1. Drives', prompt: 'Show active placement drives and requirements.' },
  { step: 2, label: '2. JD Analysis', prompt: 'What are the required skills and cutoff for TechNova?' },
  { step: 3, label: '3. Eligibility', prompt: 'Who is eligible for TechNova?' },
  { step: 4, label: '4. Ranking', prompt: 'Show the top 5 ranked candidates for TechNova.' },
  { step: 5, label: '5. Schedule', prompt: 'Generate an interview schedule proposal for TechNova.' },
  { step: 6, label: '6. Conflict Scan', prompt: 'Are there any schedule conflicts or panel disruptions?' },
  { step: 7, label: '7. Resolve Panel A', prompt: 'Resolve the Panel A conflict.' },
  { step: 8, label: '8. Analytics', prompt: 'What is our campus placement rate?' },
  { step: 9, label: '9. Skill Gaps', prompt: 'What are our biggest campus skill gaps?' },
  { step: 10, label: '10. Final Selection', prompt: 'Generate final selection proposal for TechNova.' },
];

// Categorized Quick Actions
const QUICK_ACTION_CATEGORIES = [
  {
    category: 'Candidates',
    actions: [
      { label: 'Check Eligibility', prompt: 'Who is eligible for TechNova?' },
      { label: 'Top Candidates', prompt: 'Show the top 5 candidates for TechNova.' },
      { label: 'Candidate Matching', prompt: 'What are the match scores for candidates in TechNova?' },
    ],
  },
  {
    category: 'Scheduling',
    actions: [
      { label: 'Generate Schedule', prompt: 'Generate an interview schedule for TechNova.' },
      { label: 'Resolve Panel Conflict', prompt: 'Resolve the Panel A conflict.' },
      { label: 'Today Interviews', prompt: 'What interviews are scheduled for today?' },
    ],
  },
  {
    category: 'Analytics',
    actions: [
      { label: 'Placement Rate', prompt: 'What is our campus placement rate?' },
      { label: 'Skill Gaps', prompt: 'What are our biggest campus skill gaps?' },
      { label: 'Recruitment Funnel', prompt: 'What is the recruitment funnel conversion across drives?' },
    ],
  },
  {
    category: 'Selection',
    actions: [
      { label: 'Final Selection Proposal', prompt: 'Generate final selection proposal for TechNova.' },
      { label: 'Pending Approvals', prompt: 'What approvals are currently pending?' },
    ],
  },
];

// Autonomous Placement Lifecycle Stages
const LIFECYCLE_STAGES = [
  { id: 'jd', label: 'JD Upload', status: 'COMPLETED' },
  { id: 'eligibility', label: 'Eligibility', status: 'COMPLETED' },
  { id: 'ranking', label: 'Ranking', status: 'COMPLETED' },
  { id: 'scheduling', label: 'Scheduling', status: 'CURRENT' },
  { id: 'exception', label: 'Exception Solver', status: 'CURRENT' },
  { id: 'selection', label: 'Final Selection', status: 'PENDING' },
  { id: 'offers', label: 'Offers Released', status: 'PENDING' },
];

export default function OfficerAgentPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: `### 🤖 PLACEMENT AI Operations Command Center Ready
Welcome, Placement Officer. I am grounded in your live campus MongoDB database with access to **17 protected placement tools**.

- **Deterministic Intelligence**: All eligibility, matching, and schedules are computed by verified backend services.
- **Human-in-the-Loop Safeguards**: Sensitive actions require explicit officer authorization before committing.
- **Live Tool Trace**: Full transparency into tool invocations and execution telemetry.

Select a quick action, follow the **Hackathon Demo Guide**, or ask in natural language.`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'CHAT' | 'ACTIONS' | 'TRACE'>('CHAT');
  const [activeDemoStep, setActiveDemoStep] = useState<number>(1);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [lastExecutedTools, setLastExecutedTools] = useState<ToolExecution[]>([]);
  const [expandedTracePayloads, setExpandedTracePayloads] = useState<Record<string, boolean>>({});
  const [approvingIds, setApprovingIds] = useState<Record<string, boolean>>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const togglePayloadExpand = (key: string) => {
    setExpandedTracePayloads((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSendMessage = async (textToSend?: string) => {
    const query = textToSend || input;
    if (!query.trim() || loading) return;

    const startTime = Date.now();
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

      const durationMs = Date.now() - startTime;
      const json = await res.json();

      if (json.success && json.data) {
        if (json.data.conversationId) setConversationId(json.data.conversationId);

        const formattedToolCalls: ToolExecution[] = (json.data.toolCalls || []).map((t: any) => ({
          toolName: t.toolName,
          args: t.args,
          result: t.result,
          durationMs: durationMs,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          status: json.data.requiresApproval ? 'REQUIRES_APPROVAL' : 'COMPLETED',
        }));

        if (formattedToolCalls.length > 0) {
          setLastExecutedTools(formattedToolCalls);
        }

        // Determine approval details if present
        let approvalData: Message['approvalData'] = undefined;
        if (json.data.requiresApproval) {
          const toolCall = formattedToolCalls[0];
          const approvalId = toolCall?.result?.approvalId;
          const isException = toolCall?.toolName === 'resolveException';
          const isSelection = toolCall?.toolName === 'proposeFinalSelection';
          const isShortlist = toolCall?.toolName === 'rankCandidates';

          approvalData = {
            type: isException ? 'EXCEPTION_RESOLUTION' : isSelection ? 'FINAL_SELECTION' : 'SCHEDULE',
            approvalId: approvalId,
            title: isException
              ? 'Emergency Reallocation to Panel B'
              : isSelection
              ? 'Final Selection & Offer Letter Release'
              : 'Proposed Interview Schedule Timetable',
            impactSummary: toolCall?.result?.message || 'Human Officer authorization required to commit.',
            isApproved: false,
          };
        }

        const aiMsg: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: json.data.response,
          toolCalls: formattedToolCalls,
          requiresApproval: json.data.requiresApproval,
          approvalData,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages((prev) => [...prev, aiMsg]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: (Date.now() + 1).toString(),
            role: 'assistant',
            content: `⚠️ **Execution Error**: ${json.error || 'Agent failed to process request.'}`,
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
          content: '⚠️ **Network Error**: Unable to communicate with Placement AI backend service.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  // Human-in-the-Loop Direct Approval Handler
  const handleDirectApprove = async (msgId: string, approvalData?: Message['approvalData']) => {
    if (!approvalData) return;
    setApprovingIds((prev) => ({ ...prev, [msgId]: true }));

    try {
      let endpoint = '/api/officer/interviews/approve';
      let payload: any = { approvalId: approvalData.approvalId };

      if (approvalData.type === 'EXCEPTION_RESOLUTION') {
        endpoint = '/api/officer/exceptions/apply';
      } else if (approvalData.type === 'FINAL_SELECTION') {
        endpoint = '/api/officer/selection/approve';
      }

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === msgId && m.approvalData
              ? {
                  ...m,
                  approvalData: { ...m.approvalData, isApproved: true },
                }
              : m
          )
        );
      }
    } catch (err) {
      console.error('Approval failed:', err);
    } finally {
      setApprovingIds((prev) => ({ ...prev, [msgId]: false }));
    }
  };

  return (
    <div className="space-y-5 pb-16 font-sans animate-fade-in">
      {/* 1. Header & Live Indicator */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2.5">
            <div className="h-7 w-7 rounded-lg bg-gradient-to-tr from-purple-600 to-indigo-500 flex items-center justify-center shadow-md shadow-purple-500/20">
              <Bot className="h-4 w-4 text-white" />
            </div>
            <span>AI Placement Operations Command Center</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Grounded Gemini agent orchestrating candidate intelligence, conflict-aware scheduling, exception solvers, and offer releases.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <span className="px-3 py-1 rounded-full text-[11px] font-semibold bg-purple-500/15 text-purple-300 border border-purple-500/30 flex items-center space-x-1.5 shadow-sm">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Grounded in MongoDB</span>
          </span>
          <span className="px-3 py-1 rounded-full text-[11px] font-semibold bg-blue-500/15 text-blue-300 border border-blue-500/30 flex items-center space-x-1.5 shadow-sm">
            <Shield className="h-3 w-3 text-blue-400" />
            <span>Human-in-the-Loop Active</span>
          </span>
        </div>
      </div>

      {/* 2. Hackathon Demo Guide Bar (10 Guided Scenarios) */}
      <div className="glass-card p-3.5 border-purple-500/30 bg-gradient-to-r from-purple-950/30 via-slate-900/90 to-blue-950/20 shadow-lg space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Sparkles className="h-4 w-4 text-purple-400 animate-pulse" />
            <span className="text-xs font-bold text-white uppercase tracking-wider">
              Hackathon Live Demo Story Guide (10 Scenarios)
            </span>
          </div>
          <span className="text-[10px] text-purple-300 bg-purple-500/20 px-2 py-0.5 rounded-full font-mono">
            Step {activeDemoStep} of 10
          </span>
        </div>

        {/* Scrollable Step Pills */}
        <div className="flex items-center space-x-2 overflow-x-auto pb-1 pt-0.5">
          {DEMO_STEPS.map((stepItem) => {
            const isActive = activeDemoStep === stepItem.step;
            return (
              <button
                key={stepItem.step}
                onClick={() => {
                  setActiveDemoStep(stepItem.step);
                  handleSendMessage(stepItem.prompt);
                }}
                disabled={loading}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all flex items-center space-x-1.5 shrink-0 cursor-pointer disabled:opacity-50 ${
                  isActive
                    ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30 border border-purple-400'
                    : 'bg-slate-900/80 hover:bg-slate-800 text-slate-300 border border-slate-800 hover:border-slate-700'
                }`}
              >
                <Play className={`h-2.5 w-2.5 ${isActive ? 'text-white' : 'text-purple-400'}`} />
                <span>{stepItem.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Autonomous Placement Lifecycle Visualizer */}
      <div className="glass-card p-3.5 border-slate-800/80 shadow-md">
        <div className="text-[11px] font-semibold uppercase text-slate-400 tracking-wider mb-2.5 flex items-center space-x-1.5">
          <Layers className="h-3.5 w-3.5 text-blue-400" />
          <span>Autonomous Placement Operations Lifecycle</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {LIFECYCLE_STAGES.map((stage, idx) => (
            <div
              key={stage.id}
              className={`p-2 rounded-xl text-center border transition-all ${
                stage.status === 'COMPLETED'
                  ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-300'
                  : stage.status === 'CURRENT'
                  ? 'bg-purple-950/30 border-purple-500/40 text-purple-200 shadow-sm shadow-purple-500/10'
                  : 'bg-slate-900/40 border-slate-800 text-slate-500'
              }`}
            >
              <div className="text-[10px] font-mono font-bold flex items-center justify-center space-x-1">
                {stage.status === 'COMPLETED' ? (
                  <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                ) : stage.status === 'CURRENT' ? (
                  <span className="h-2 w-2 rounded-full bg-purple-400 animate-ping mr-0.5" />
                ) : (
                  <span className="text-[9px] text-slate-600">#{idx + 1}</span>
                )}
                <span className="truncate">{stage.label}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Responsive Segmented Control for Mobile/Tablet (<1024px) */}
      <div className="lg:hidden flex rounded-xl bg-slate-900/90 border border-slate-800 p-1">
        <button
          onClick={() => setActiveTab('CHAT')}
          className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
            activeTab === 'CHAT' ? 'bg-purple-600 text-white' : 'text-slate-400'
          }`}
        >
          Chat Feed
        </button>
        <button
          onClick={() => setActiveTab('ACTIONS')}
          className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
            activeTab === 'ACTIONS' ? 'bg-purple-600 text-white' : 'text-slate-400'
          }`}
        >
          Quick Actions
        </button>
        <button
          onClick={() => setActiveTab('TRACE')}
          className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
            activeTab === 'TRACE' ? 'bg-purple-600 text-white' : 'text-slate-400'
          }`}
        >
          Tool Trace ({lastExecutedTools.length})
        </button>
      </div>

      {/* 4. Main 3-Column AI Command Center Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Categorized Quick Action Pills */}
        <div
          className={`lg:col-span-3 space-y-3.5 ${
            activeTab === 'ACTIONS' ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="glass-card p-4 space-y-3.5">
            <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center space-x-1.5 border-b border-slate-800/80 pb-2">
              <SlidersHorizontal className="h-3.5 w-3.5 text-purple-400" />
              <span>Categorized Actions</span>
            </span>

            <div className="space-y-3">
              {QUICK_ACTION_CATEGORIES.map((cat, cIdx) => (
                <div key={cIdx} className="space-y-1.5">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    {cat.category}
                  </div>
                  <div className="flex flex-col gap-1">
                    {cat.actions.map((act, aIdx) => (
                      <button
                        key={aIdx}
                        onClick={() => {
                          handleSendMessage(act.prompt);
                          setActiveTab('CHAT');
                        }}
                        disabled={loading}
                        className="text-left px-2.5 py-1.5 rounded-lg bg-slate-900/60 hover:bg-slate-800 border border-slate-800/80 hover:border-slate-700 text-xs text-slate-300 hover:text-white transition-all flex items-center justify-between group cursor-pointer disabled:opacity-50"
                      >
                        <span className="truncate">{act.label}</span>
                        <ArrowUpRight className="h-3 w-3 text-slate-500 group-hover:text-purple-400 shrink-0 ml-1" />
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card p-3.5 space-y-2 text-xs">
            <div className="flex items-center space-x-1.5 font-bold text-white">
              <Shield className="h-3.5 w-3.5 text-emerald-400" />
              <span>Deterministic Policy Guard</span>
            </div>
            <p className="text-slate-400 text-[11px] leading-relaxed">
              No simulated data. Direct execution against MongoDB via type-safe operations services.
            </p>
          </div>
        </div>

        {/* Center Column: Live Conversation & Inline Approval Cards */}
        <div
          className={`lg:col-span-6 flex flex-col h-[650px] glass-card overflow-hidden ${
            activeTab === 'CHAT' ? 'block' : 'hidden lg:flex'
          }`}
        >
          {/* Chat Messages Feed */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'} animate-fade-in-up`}
              >
                <div
                  className={`max-w-[92%] rounded-2xl p-4 text-xs leading-relaxed space-y-2.5 ${
                    msg.role === 'user'
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-br-none shadow-lg shadow-blue-600/20'
                      : 'bg-slate-900/90 border border-slate-800 text-slate-200 rounded-bl-none shadow-xl'
                  }`}
                >
                  {/* Tool Executions Chips */}
                  {msg.toolCalls && msg.toolCalls.length > 0 && (
                    <div className="space-y-1.5 pb-2 border-b border-slate-800">
                      <span className="text-[10px] font-semibold uppercase text-slate-400 tracking-wider block">
                        Deterministic Tools Executed:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {msg.toolCalls.map((t, tIdx) => (
                          <span
                            key={tIdx}
                            className="px-2 py-0.5 rounded-md bg-purple-500/20 text-purple-300 border border-purple-500/30 text-[10px] font-mono flex items-center space-x-1"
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

                  {/* Inline Interactive Human Approval Card */}
                  {msg.requiresApproval && msg.approvalData && (
                    <div className="mt-3 p-3.5 rounded-xl bg-amber-950/30 border border-amber-500/40 text-amber-200 space-y-2 shadow-lg">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-1.5 font-bold text-xs">
                          <AlertTriangle className="h-4 w-4 text-amber-400" />
                          <span>{msg.approvalData.title || 'Human Approval Required'}</span>
                        </div>
                        <span
                          className={`text-[9px] font-semibold px-2 py-0.5 rounded-full font-mono ${
                            msg.approvalData.isApproved
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                              : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                          }`}
                        >
                          {msg.approvalData.isApproved ? 'APPROVED' : 'PENDING APPROVAL'}
                        </span>
                      </div>

                      <p className="text-[11px] text-amber-200/90 leading-snug">
                        {msg.approvalData.impactSummary}
                      </p>

                      <div className="pt-1 flex items-center justify-end space-x-2">
                        {msg.approvalData.isApproved ? (
                          <div className="flex items-center space-x-1 text-emerald-400 text-xs font-semibold">
                            <Check className="h-4 w-4" />
                            <span>Approved & Executed to MongoDB</span>
                          </div>
                        ) : (
                          <button
                            onClick={() => handleDirectApprove(msg.id, msg.approvalData)}
                            disabled={approvingIds[msg.id]}
                            className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-md shadow-emerald-600/30 transition-all flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
                          >
                            {approvingIds[msg.id] ? (
                              <>
                                <RefreshCw className="h-3 w-3 animate-spin" />
                                <span>Committing...</span>
                              </>
                            ) : (
                              <>
                                <Check className="h-3.5 w-3.5" />
                                <span>Authorize & Apply</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  <div
                    className={`text-[9px] ${
                      msg.role === 'user' ? 'text-blue-200' : 'text-slate-500'
                    } text-right pt-0.5`}
                  >
                    {msg.timestamp}
                  </div>
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex items-center space-x-2 text-xs text-purple-300 p-3 rounded-2xl bg-slate-900/80 border border-slate-800 w-fit animate-pulse">
                <RefreshCw className="h-3.5 w-3.5 animate-spin text-purple-400" />
                <span>Placement AI evaluating database constraints...</span>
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
              placeholder="Ask about candidate rankings, conflict resolution, interview schedules, or analytics..."
              className="flex-1 px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="p-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white shadow-lg shadow-purple-600/30 transition-all disabled:opacity-50 cursor-pointer"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>

        {/* Right Column: Live Tool Trace with Collapsible Payloads & Telemetry */}
        <div
          className={`lg:col-span-3 space-y-3.5 ${
            activeTab === 'TRACE' ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="glass-card p-4 space-y-3.5">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
              <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center space-x-1.5">
                <Terminal className="h-3.5 w-3.5 text-blue-400" />
                <span>Live Tool Trace</span>
              </span>
              <span className="text-[10px] text-slate-400 font-mono">
                {lastExecutedTools.length} executed
              </span>
            </div>

            {lastExecutedTools.length > 0 ? (
              <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
                {lastExecutedTools.map((t, idx) => {
                  const inputKey = `in_${idx}`;
                  const outputKey = `out_${idx}`;

                  return (
                    <div
                      key={idx}
                      className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2 text-xs shadow-md"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-purple-400 font-semibold">{t.toolName}</span>
                        <span
                          className={`text-[9px] font-semibold px-1.5 py-0.5 rounded font-mono ${
                            t.status === 'REQUIRES_APPROVAL'
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-emerald-500/20 text-emerald-300'
                          }`}
                        >
                          {t.status || 'COMPLETED'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                        <span>Latency: {t.durationMs ? `${t.durationMs}ms` : '<100ms'}</span>
                        <span>{t.timestamp}</span>
                      </div>

                      {/* Collapsible Input Payload */}
                      <div>
                        <button
                          type="button"
                          onClick={() => togglePayloadExpand(inputKey)}
                          className="text-[10px] font-mono text-blue-400 hover:text-blue-300 flex items-center space-x-1"
                        >
                          {expandedTracePayloads[inputKey] ? (
                            <ChevronDown className="h-3 w-3" />
                          ) : (
                            <ChevronRight className="h-3 w-3" />
                          )}
                          <span>Input Payload</span>
                        </button>
                        {expandedTracePayloads[inputKey] && (
                          <pre className="mt-1 p-2 rounded bg-slate-950 font-mono text-[9px] text-slate-300 overflow-x-auto">
                            {JSON.stringify(t.args, null, 2)}
                          </pre>
                        )}
                      </div>

                      {/* Collapsible Output Payload */}
                      <div>
                        <button
                          type="button"
                          onClick={() => togglePayloadExpand(outputKey)}
                          className="text-[10px] font-mono text-emerald-400 hover:text-emerald-300 flex items-center space-x-1"
                        >
                          {expandedTracePayloads[outputKey] ? (
                            <ChevronDown className="h-3 w-3" />
                          ) : (
                            <ChevronRight className="h-3 w-3" />
                          )}
                          <span>Output Payload</span>
                        </button>
                        {expandedTracePayloads[outputKey] && (
                          <pre className="mt-1 p-2 rounded bg-slate-950 font-mono text-[9px] text-slate-300 overflow-x-auto max-h-36 overflow-y-auto">
                            {JSON.stringify(t.result, null, 2)}
                          </pre>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-6 text-center text-xs text-slate-500 space-y-1">
                <Database className="h-6 w-6 text-slate-600 mx-auto" />
                <p>Run a demo query to observe live tool execution traces.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
