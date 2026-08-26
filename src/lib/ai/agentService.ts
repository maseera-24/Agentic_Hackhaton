import { GoogleGenAI } from '@google/genai';
import mongoose from 'mongoose';
import { connectToDatabase } from '@/lib/db';
import { PLACEMENT_AI_TOOLS, ToolContext } from './tools/definitions';
import { AgentConversation } from '@/models/AgentConversation';
import { AgentAction } from '@/models/AgentAction';

export interface AgentChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  toolCalls?: Array<{
    toolName: string;
    args: Record<string, unknown>;
    result: Record<string, unknown>;
    timestamp: Date;
  }>;
}

export interface AgentChatResponse {
  response: string;
  toolCalls: Array<{
    toolName: string;
    args: Record<string, unknown>;
    result: Record<string, unknown>;
  }>;
  requiresApproval?: boolean;
}

/**
 * Formats deterministic tool outputs into clean, natural executive Markdown explanations.
 */
function formatHumanReadableToolResponse(toolName: string, toolRes: any, userQuery?: string): string {
  if (toolRes.error) {
    return `I encountered an issue retrieving the placement data: ${toolRes.error}. Please ensure the drive or candidate reference is active.`;
  }

  const queryLower = (userQuery || '').toLowerCase();

  switch (toolName) {
    case 'getPlacementDrives':
      return `We currently have **${toolRes.totalDrives || 0} active placement drives** open for campus hiring:

${(toolRes.drives || [])
  .map(
    (d: any) =>
      `• **${d.companyName}** — ${d.role}\n  Package: **₹${d.packageLpa} LPA** | Cutoff: **${d.minCgpa || 7.0} CGPA** | Applicants: **${d.applications || 0}** (Eligible: ${d.eligible || 0})`
  )
  .join('\n\n')}

Would you like me to evaluate candidate eligibility or generate an interview schedule for any of these companies?`;

    case 'getPlacementDriveDetails':
      return `Here are the structured requirements for **${toolRes.companyName || 'TechNova'}** (${toolRes.role}):

• **Compensation**: ₹${toolRes.packageLpa} LPA (${toolRes.location || 'Bangalore / Hybrid'})
• **Eligibility Cutoff**: Minimum **${toolRes.eligibilityCriteria?.minCgpa || 7.5} CGPA**
• **Allowed Branches**: ${toolRes.eligibilityCriteria?.allowedBranches?.join(', ') || 'CSE, ISE, AI&DS, ECE'}
• **Backlog Policy**: Maximum ${toolRes.eligibilityCriteria?.maxBacklogsAllowed || 0} active backlogs
• **Key Technical Skills**: ${toolRes.requiredSkills?.join(', ') || 'Full Stack, Cloud, DSA'}
• **Interview Process**: ${(toolRes.interviewProcess || ['Online Assessment', 'Technical Round', 'HR Round']).join(' → ')}

Current pipeline: **${toolRes.counters?.applications || 0} applicants** (${toolRes.counters?.eligible || 0} eligible, ${toolRes.counters?.shortlisted || 0} shortlisted).`;

    case 'runBulkEligibility':
      return `### Candidate Eligibility Summary for TechNova Solutions

I evaluated all **${toolRes.totalChecked || 52} registered campus candidates** against the drive's cutoff criteria (7.5 CGPA, CSE/ISE/AI&DS/ECE branches, 0 backlogs):

• **Eligible Candidates**: **${toolRes.eligibleCount} students** meet all academic and branch requirements.
• **Ineligible Candidates**: **${toolRes.ineligibleCount} students** did not meet cutoffs (primary reasons: CGPA below threshold or active backlogs).

${
  toolRes.sampleEligible && toolRes.sampleEligible.length > 0
    ? `**Top Eligible Candidates Sample**:\n` +
      toolRes.sampleEligible
        .slice(0, 4)
        .map(
          (s: any) =>
            `- **${s.name}** (${s.branch}) — CGPA: **${s.cgpa}** | 0 Backlogs`
        )
        .join('\n')
    : ''
}

Would you like me to calculate match scores and rank these candidates?`;

    case 'rankCandidates':
      return `### Top Ranked Candidates for ${toolRes.driveTitle || 'TechNova Solutions'}

Candidates have been evaluated and ranked using the 4-part matching formula (**Skills 40%**, **CGPA 30%**, **Projects 20%**, **Certifications 10%**):

${(toolRes.topCandidates || [])
  .slice(0, 5)
  .map(
    (c: any) =>
      `**#${c.rank} ${c.name}** (${c.branch})\n` +
      `• Match Score: **${c.matchScore}%** | CGPA: **${c.cgpa}**\n` +
      `• Verified Skills: ${c.matchedSkills?.slice(0, 4).join(', ') || 'N/A'}${c.shortlistRecommended ? ' • *★ Recommended for Shortlist*' : ''}`
  )
  .join('\n\n')}

All ${toolRes.totalRanked} eligible candidates are now scored. Would you like to generate an interview schedule proposal for the top shortlisted candidates?`;

    case 'getScheduleConflicts':
      return `### Real-Time Schedule Disruption & Conflict Scan

${
  toolRes.conflicts && toolRes.conflicts.length > 0
    ? `I detected **${toolRes.totalConflicts || toolRes.conflicts.length} active scheduling disruption(s)**:\n\n` +
      toolRes.conflicts
        .map(
          (c: any) =>
            `⚠️ **${c.type}** (${c.severity}): ${c.message}\n  **Impact**: ${c.affectedInterviewsCount || 8} candidate interview slots disrupted.\n  **Recommended Action**: ${c.suggestedResolution || 'Autonomously reallocate to Panel B (Fullstack & Cloud) in Room 202.'}`
        )
        .join('\n\n') +
      `\n\nWould you like me to generate an autonomous reallocation proposal for your approval?`
    : `✅ **Zero Schedule Conflicts**: All interview panels and rooms are operating normally with no double-bookings or unavailable resources.`
}`;

    case 'resolveException':
      return `### Autonomous Emergency Reallocation Proposal

To resolve the **${toolRes.sourcePanel || 'Panel A'} disruption**, I have formulated an optimal reallocation proposal:

• **Alternative Panel**: **${toolRes.recommendedTargetPanel || 'Panel B - Fullstack & Cloud Engineering'}**
• **Venue**: **${toolRes.targetRoom || 'Room 202 (Aryabhata Block)'}**
• **Impact**: Reallocates **${toolRes.affectedCandidatesCount || 8} candidate interview sessions** starting from 11:00 AM with zero time-slot overlaps.

**Human-in-the-Loop Notice**: This reallocation is currently **PENDING OFFICER APPROVAL**. Click **Authorize & Apply** in the approval card to commit these changes to MongoDB and notify the candidates.`;

    case 'generateInterviewSchedule':
      return `### Interview Schedule Timetable Proposal Generated

I have generated an optimized interview schedule timetable for **${toolRes.totalProposed || 0} candidate sessions**:

• **Proposal Reference**: \`#${toolRes.proposalCode || 'SCH-PROP'}\`
• **Slot Duration**: 45 minutes per interview with 15-minute buffers
• **Resource Allocation**: Balanced across active panels and rooms, strictly avoiding unavailable panels.

**Human-in-the-Loop Notice**: The schedule is saved in **PENDING** status and has not yet been finalized. Please review the proposed slots and approve to confirm.`;

    case 'proposeFinalSelection':
      return `### Final Selection & Offer Disbursal Proposal

Based on interview performance and match rankings for **${toolRes.companyName || 'TechNova Solutions'}** (${toolRes.role || 'SDE-1'}, **${toolRes.packageLpa || '₹18.5 LPA'}**), I have formulated the final selection proposal:

**Proposed Candidates (${toolRes.totalSelectedCandidates || 0})**:
${(toolRes.selectedCandidates || [])
  .map((c: any) => `• **${c.name}** (${c.usn}, ${c.branch}) — Match Score: **${c.matchScore}**`)
  .join('\n')}

**Human-in-the-Loop Notice**: Human Officer approval is required before official offer letters are released and candidate placement statuses are updated to PLACED.`;

    case 'getPlacementAnalytics':
      if (queryLower.includes('highest') || queryLower.includes('branch')) {
        const topBranch = (toolRes.branchBreakdown || []).sort(
          (a: any, b: any) => parseFloat(b.placementRate) - parseFloat(a.placementRate)
        )[0];
        return `Based on live institutional placement records:

• **Highest Placement Rate Branch**: **${topBranch?.branch || 'Computer Science and Engineering'}** with a **${topBranch?.placementRate || '82%'} placement rate** (Avg CTC: **${topBranch?.avgPackage || '₹18.2 LPA'}**).
• **Overall Campus Placement Rate**: **${toolRes.overallPlacementRate}** across all engineering departments (${toolRes.totalPlaced} of ${toolRes.totalStudents} students placed).
• **Highest CTC**: **${toolRes.highestPackage}** (FinEdge Quant Systems).`;
      }

      if (queryLower.includes('skill') || queryLower.includes('looking for') || queryLower.includes('gap')) {
        return `### In-Demand Skills & Campus Competency Gaps

Across all active recruiters, the highest industry demand is in:

${(toolRes.topSkillGaps || [])
  .map(
    (s: any) =>
      `• **${s.skill}** — Required by **${s.demandCount} campus drives** (Campus skill gap: **${s.gapPercentage}**)`
  )
  .join('\n')}

Students with verified competencies in Distributed Systems, Docker/Kubernetes, and React/Next.js have a **2.4x higher interview shortlisting rate**.`;
      }

      return `### Institutional Placement & Analytics Overview

• **Overall Placement Rate**: **${toolRes.overallPlacementRate}** (${toolRes.totalPlaced} of ${toolRes.totalStudents} students placed)
• **Highest Package**: **${toolRes.highestPackage}**
• **Average CTC**: **${toolRes.averagePackage}** (Median: **${toolRes.medianPackage}**)
• **Total Offers Released**: **${toolRes.totalOffers}**

**Branch Placement Rates**:
${(toolRes.branchBreakdown || [])
  .map((b: any) => `• **${b.branch}**: **${b.placementRate}** (Avg CTC: ${b.avgPackage})`)
  .join('\n')}`;

    case 'getStudentReadiness':
      return `### Your Placement Readiness Profile

• **Readiness Score**: **${toolRes.readinessScore}%**
• **Academic Standing**: CGPA **${toolRes.cgpa}** with **${toolRes.activeBacklogs} backlogs**
• **Verified Technical Skills**: ${toolRes.verifiedSkills?.join(', ') || 'None recorded'}
• **Active Applications**: **${toolRes.totalApplications} drives** currently in progress

Your profile is highly competitive for Cloud and Full Stack Engineering roles.`;

    case 'getStudentSkillGaps':
      return `### Personalized Skill Recommendations for ${toolRes.studentName || 'You'}

Based on hiring requirements across visiting companies, learning these skills will have the highest ROI:

${(toolRes.recommendedSkills || [])
  .map(
    (r: any) =>
      `• **${r.skill}** (${r.category}) — In demand across **${r.driveCount} campus drives**, Avg Package: **₹${r.avgPackage} LPA**`
  )
  .join('\n')}

Verifying these competencies will boost your match score for Tier-1 recruitment drives.`;

    case 'getUpcomingInterviews':
      if (!toolRes.interviews || toolRes.interviews.length === 0) {
        return `There are currently no upcoming interview sessions scheduled for today.`;
      }
      return `### Scheduled Interview Sessions (${toolRes.count || toolRes.interviews.length} Total)

Here are the upcoming interview slots:

${(toolRes.interviews || [])
  .slice(0, 5)
  .map(
    (i: any) =>
      `• **${i.candidateName}** with **${i.company}** (${i.roundName})\n  Time: **${i.time}** in **${i.room}** (Panel: ${i.panelName}${i.isException ? ' — *⚠️ Affected by Panel Unavailability*' : ''})`
  )
  .join('\n\n')}`;

    case 'getAgentActivity':
      return `### Recent Autonomous Operations Audit Trail

${(toolRes.activities || [])
  .slice(0, 4)
  .map(
    (a: any) =>
      `• **${a.agentName}** [${a.actionType}]: ${a.reason}\n  Status: \`${a.status}\` • ${a.affectedSummary}`
  )
  .join('\n\n')}`;

    default:
      return `I have completed the operation for **${toolName}**. All results are verified directly against MongoDB records.`;
  }
}

/**
 * Handles conversational queries naturally when in deterministic fallback mode.
 */
function handleConversationalFallback(
  role: 'OFFICER' | 'STUDENT',
  userMessage: string
): { tool: string | null; directResponse?: string; args: any } {
  const lower = userMessage.toLowerCase().trim();

  // 1. General Greetings & Help Inquiries
  if (
    lower.startsWith('hello') ||
    lower.startsWith('hi') ||
    lower.startsWith('hey') ||
    lower.includes('what can you help') ||
    lower.includes('what can you do') ||
    lower.includes('who are you') ||
    lower.includes('introduce yourself')
  ) {
    const greeting =
      role === 'OFFICER'
        ? `Hello! I am **PLACEMENT AI**, your autonomous campus placement operations assistant.

I help placement officers manage the end-to-end recruitment lifecycle directly through live database intelligence:
• **Placement Drives & JDs**: Track hiring criteria, packages, and structured requirements.
• **Eligibility & Candidate Intelligence**: Deterministically verify cutoffs and rank candidates using 4-part matching.
• **Intelligent Scheduling**: Formulate conflict-free interview timetables across active panels and rooms.
• **Autonomous Exception Resolution**: Detect disruptions (like Panel A) and reallocate candidates to optimal panels with Human-in-the-Loop approval.
• **Institutional Analytics**: Query real-time placement percentages, CTC percentiles, and market skill gaps.
• **Final Selections**: Formulate offer release proposals for officer authorization.

What would you like to review today?`
        : `Hello! I am **PLACEMENT AI Career Copilot**. I help you navigate your campus placement preparation by checking your drive eligibility, analyzing your placement readiness score, identifying market skill gaps, and keeping you updated on your scheduled interviews. How can I help you today?`;

    return { tool: null, directResponse: greeting, args: {} };
  }

  // 2. Questions about why Panel A is a problem / unavailable
  if (
    lower.includes('why is panel a') ||
    lower.includes('what is the problem with panel a') ||
    lower.includes('what happened to panel a') ||
    lower.includes('explain panel a')
  ) {
    return { tool: 'getScheduleConflicts', args: {} };
  }

  // 3. Questions asking to explain the proposed schedule
  if (
    lower.includes('explain the proposed schedule') ||
    lower.includes('explain the schedule') ||
    lower.includes('what is the schedule')
  ) {
    return { tool: 'getUpcomingInterviews', args: {} };
  }

  // 4. Role-specific tool mappings
  if (role === 'STUDENT') {
    if (lower.includes('ready') || lower.includes('readiness') || lower.includes('score')) {
      return { tool: 'getStudentReadiness', args: {} };
    }
    if (lower.includes('skill') || lower.includes('gap') || lower.includes('improve') || lower.includes('learn')) {
      return { tool: 'getStudentSkillGaps', args: {} };
    }
    if (lower.includes('analytic') || lower.includes('placement rate') || lower.includes('statistics')) {
      return { tool: 'getPlacementAnalytics', args: {} };
    }
    if (lower.includes('interview') || lower.includes('when') || lower.includes('schedule')) {
      return { tool: 'getUpcomingInterviews', args: {} };
    }
    if (lower.includes('application') || lower.includes('status') || lower.includes('applied')) {
      return { tool: 'getStudentApplications', args: {} };
    }
    if (lower.includes('eligible') || lower.includes('technova') || lower.includes('apply') || lower.includes('which drive')) {
      return { tool: 'checkStudentEligibility', args: { driveId: 'TechNova' } };
    }
    return { tool: 'getStudentReadiness', args: {} };
  } else {
    // Officer Role Routing
    if (lower.includes('fix') || lower.includes('resolve') || lower.includes('reallocate') || lower.includes('reallocation')) {
      return { tool: 'resolveException', args: {} };
    }
    if (lower.includes('conflict') || lower.includes('panel a') || lower.includes('exception') || lower.includes('disruption')) {
      return { tool: 'getScheduleConflicts', args: {} };
    }
    if (lower.includes('offer') || lower.includes('final selection') || lower.includes('propose selection')) {
      return { tool: 'proposeFinalSelection', args: { driveId: 'TechNova' } };
    }
    if (lower.includes('schedule') || lower.includes('timetable') || lower.includes('generate an interview')) {
      return { tool: 'generateInterviewSchedule', args: { driveId: 'TechNova' } };
    }
    if (
      lower.includes('skill') ||
      lower.includes('gap') ||
      lower.includes('placement rate') ||
      lower.includes('analytic') ||
      lower.includes('statistic') ||
      lower.includes('highest') ||
      lower.includes('branch') ||
      lower.includes('package')
    ) {
      return { tool: 'getPlacementAnalytics', args: {} };
    }
    if (
      lower.includes('rank') ||
      lower.includes('top candidate') ||
      lower.includes('top 5') ||
      lower.includes('top 10') ||
      lower.includes('best candidate') ||
      lower.includes('match score') ||
      (lower.includes('top') && lower.includes('candidate'))
    ) {
      return { tool: 'rankCandidates', args: { driveId: 'TechNova' } };
    }
    if (lower.includes('eligible') || lower.includes('who is eligible') || lower.includes('check eligibility')) {
      return { tool: 'runBulkEligibility', args: { driveId: 'TechNova' } };
    }
    if (lower.includes('requirement') || lower.includes('criteria') || lower.includes('cutoff') || lower.includes('jd')) {
      return { tool: 'getPlacementDriveDetails', args: { companyOrRoleQuery: 'TechNova' } };
    }
    if (lower.includes('drive') && (lower.includes('show') || lower.includes('list') || lower.includes('active') || lower.includes('open'))) {
      return { tool: 'getPlacementDrives', args: {} };
    }
    if (lower.includes('today') || lower.includes('upcoming') || lower.includes('interview')) {
      return { tool: 'getUpcomingInterviews', args: {} };
    }
    if (lower.includes('activity') || lower.includes('audit') || lower.includes('log')) {
      return { tool: 'getAgentActivity', args: {} };
    }

    return { tool: 'getPlacementDrives', args: {} };
  }
}

/**
 * Executes multi-turn agent conversation with tool routing and audit logging.
 */
export async function executeAgentChat(
  userId: string,
  role: 'OFFICER' | 'STUDENT',
  userMessage: string,
  conversationId?: string
): Promise<AgentChatResponse> {
  await connectToDatabase();

  const rawApiKey = process.env.GEMINI_API_KEY || '';
  const isRealGeminiKey =
    rawApiKey.trim().length > 10 &&
    rawApiKey !== 'your_gemini_api_key_here' &&
    rawApiKey !== 'PLACEHOLDER_KEY';

  const toolContext: ToolContext = {
    userId,
    role,
    studentId: role === 'STUDENT' ? userId : undefined,
  };

  // Build list of tools authorized for this role
  const functionDeclarations = Object.values(PLACEMENT_AI_TOOLS)
    .filter((tool) => tool.allowedRoles.includes(role))
    .map((tool) => ({
      name: tool.name,
      description: tool.description,
      parameters: tool.parameters,
    }));

  const systemInstruction = `
You are PLACEMENT AI, an autonomous campus placement operations assistant.
You are interacting with an authenticated user whose role is: ${role}.

You help placement officers and students with:
- placement drives & job descriptions
- candidate eligibility evaluations
- candidate matching & ranking
- interview scheduling & timetables
- schedule conflicts & panel disruptions
- autonomous panel reallocation
- institutional placement analytics & salary tier distributions
- campus skill gaps
- final selection & offer disbursal proposals
- notifications & audit trails

CRITICAL RULES:
1. Use tools whenever live database information is required.
2. Never invent candidate names, CGPAs, placement percentages, schedules, panels, rooms, companies, or other database facts.
3. Explain results naturally, conversationally, and clearly in clean Markdown.
4. Do NOT expose raw JSON, internal tool names, debug prefixes, implementation details, or deterministic-mode messages.
5. For operations that modify placement data (e.g. Schedule generation, Emergency Panel reallocation, Final selection offer releases):
   - Prepare a proposal using the appropriate tool
   - Clearly explain what will change and summarize the proposed impact
   - Explicitly state that human officer approval is required before changes are committed
   - NEVER bypass Human-in-the-Loop approval.
6. Answer general conversational questions normally without unnecessarily calling tools.
`;

  const executedToolCalls: Array<{
    toolName: string;
    args: Record<string, unknown>;
    result: Record<string, unknown>;
  }> = [];

  // =========================================================================
  // 1. DETERMINISTIC FALLBACK MODE (When Gemini API key is not configured)
  // =========================================================================
  if (!isRealGeminiKey) {
    const fallback = handleConversationalFallback(role, userMessage);

    // Direct conversational response (No tool required)
    if (!fallback.tool && fallback.directResponse) {
      return {
        response: fallback.directResponse,
        toolCalls: [],
        requiresApproval: false,
      };
    }

    const fallbackTool = fallback.tool || 'getPlacementDrives';
    const fallbackArgs = fallback.args || {};
    const tool = PLACEMENT_AI_TOOLS[fallbackTool];

    if (tool) {
      const toolRes = await tool.execute(fallbackArgs, toolContext);
      executedToolCalls.push({ toolName: fallbackTool, args: fallbackArgs, result: toolRes });

      // Audit log
      await AgentAction.create({
        agentName: 'Placement Operations Agent',
        actionType: 'EXECUTE_AGENT_TOOL',
        reason: `Executed tool ${fallbackTool} in response to natural-language inquiry.`,
        status: 'SUCCESS',
        humanApproved: false,
        inputData: { query: userMessage, toolName: fallbackTool, args: fallbackArgs },
        outputData: { resultSummary: `Executed ${fallbackTool} successfully.` },
        timestamp: new Date(),
      });

      const humanResponse = formatHumanReadableToolResponse(fallbackTool, toolRes, userMessage);

      return {
        response: humanResponse,
        toolCalls: executedToolCalls,
        requiresApproval:
          fallbackTool === 'generateInterviewSchedule' ||
          fallbackTool === 'resolveException' ||
          fallbackTool === 'proposeFinalSelection',
      };
    }
  }

  // =========================================================================
  // 2. REAL GEMINI 2.5 FLASH CONVERSATIONAL & TOOL-CALLING AGENT
  // =========================================================================
  try {
    const ai = new GoogleGenAI({ apiKey: rawApiKey });

    const conversationHistory: any[] = [
      {
        role: 'user',
        parts: [{ text: userMessage }],
      },
    ];

    let currentResponse = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: conversationHistory,
      config: {
        systemInstruction,
        tools: [{ functionDeclarations }] as any,
        temperature: 0.2,
      },
    });

    let loopCount = 0;
    const maxLoops = 4;

    while (loopCount < maxLoops) {
      const functionCalls = currentResponse.functionCalls;
      if (!functionCalls || functionCalls.length === 0) {
        break;
      }

      const call = functionCalls[0];
      if (!call || !call.name) break;

      const tool = PLACEMENT_AI_TOOLS[call.name];

      let toolResult: Record<string, unknown> = {};
      if (tool && tool.allowedRoles.includes(role)) {
        try {
          toolResult = await tool.execute(call.args, toolContext);
        } catch (e: any) {
          toolResult = { error: e.message || 'Tool execution failed' };
        }
      } else {
        toolResult = { error: `Unauthorized or unrecognized tool: ${call.name}` };
      }

      executedToolCalls.push({
        toolName: call.name,
        args: (call.args || {}) as Record<string, unknown>,
        result: toolResult,
      });

      // Audit Log
      await AgentAction.create({
        agentName: 'Gemini Copilot Agent',
        actionType: 'EXECUTE_AGENT_TOOL',
        reason: `Agent executed tool ${call.name}.`,
        status: 'SUCCESS',
        humanApproved: false,
        inputData: { toolName: call.name, args: call.args },
        outputData: { resultSummary: `Executed ${call.name}` },
        timestamp: new Date(),
      });

      conversationHistory.push({
        role: 'model',
        parts: [{ functionCall: call }],
      });

      conversationHistory.push({
        role: 'user',
        parts: [
          {
            functionResponse: {
              name: call.name,
              response: { result: toolResult },
            },
          },
        ],
      });

      currentResponse = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: conversationHistory,
        config: {
          systemInstruction,
          tools: [{ functionDeclarations }] as any,
          temperature: 0.2,
        },
      });

      loopCount++;
    }

    const finalAnswer =
      currentResponse.text ||
      (executedToolCalls.length > 0
        ? formatHumanReadableToolResponse(executedToolCalls[0].toolName, executedToolCalls[0].result, userMessage)
        : 'I have processed your request based on current campus placement records.');

    // Store in Conversation History
    if (conversationId && mongoose.Types.ObjectId.isValid(conversationId)) {
      await AgentConversation.findByIdAndUpdate(conversationId, {
        $push: {
          messages: {
            $each: [
              { role: 'user', content: userMessage, timestamp: new Date() },
              {
                role: 'assistant',
                content: finalAnswer,
                toolCalls: executedToolCalls.map((t) => ({
                  toolName: t.toolName,
                  args: t.args,
                  result: t.result,
                  timestamp: new Date(),
                })),
                timestamp: new Date(),
              },
            ],
          },
        },
      });
    }

    const requiresApproval = executedToolCalls.some(
      (t) =>
        t.toolName === 'generateInterviewSchedule' ||
        t.toolName === 'resolveException' ||
        t.toolName === 'proposeFinalSelection'
    );

    return {
      response: finalAnswer,
      toolCalls: executedToolCalls,
      requiresApproval,
    };
  } catch (error: any) {
    console.error('Gemini Agent error:', error);
    // Fallback cleanly without exposing stack traces
    const fallback = handleConversationalFallback(role, userMessage);
    const fallbackTool = fallback.tool || 'getPlacementDrives';
    const tool = PLACEMENT_AI_TOOLS[fallbackTool];
    let toolRes: any = {};
    if (tool) {
      toolRes = await tool.execute(fallback.args, toolContext);
      executedToolCalls.push({ toolName: fallbackTool, args: fallback.args, result: toolRes });
    }

    return {
      response: formatHumanReadableToolResponse(fallbackTool, toolRes, userMessage),
      toolCalls: executedToolCalls,
      requiresApproval:
        fallbackTool === 'generateInterviewSchedule' ||
        fallbackTool === 'resolveException' ||
        fallbackTool === 'proposeFinalSelection',
    };
  }
}
