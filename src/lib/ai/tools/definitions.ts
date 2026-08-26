import { z } from 'zod';
import mongoose from 'mongoose';
import { connectToDatabase } from '@/lib/db';
import { PlacementDrive } from '@/models/PlacementDrive';
import { JobDescription } from '@/models/JobDescription';
import { Student } from '@/models/Student';
import { Application } from '@/models/Application';
import { Interview } from '@/models/Interview';
import { Panel } from '@/models/Panel';
import { Room } from '@/models/Room';
import { Approval } from '@/models/Approval';
import { AgentAction } from '@/models/AgentAction';
import { Company } from '@/models/Company';
import { UserRole } from '@/models/User';
import { runBulkEligibilityCheck, checkSingleStudentEligibility } from '@/lib/services/eligibilityService';
import { rankCandidatesForDrive } from '@/lib/services/rankingService';
import { generateProposedSchedule, getExistingScheduleConflicts } from '@/lib/services/schedulingService';
import { generateExceptionResolutionProposal, detectActiveExceptions } from '@/lib/services/exceptionService';
import { getInstitutionalAnalytics } from '@/lib/services/analyticsService';
import { proposeFinalSelection } from '@/lib/services/selectionService';
import { getStudentDashboardData } from '@/lib/services/studentService';

export interface ToolContext {
  userId: string;
  role: UserRole;
  name?: string;
  email?: string;
  studentId?: string; // If role === 'STUDENT'
}

export interface ToolDefinition {
  name: string;
  description: string;
  parameters: {
    type: string;
    properties: Record<string, { type: string; description: string; enum?: string[] }>;
    required?: string[];
  };
  allowedRoles: UserRole[];
  execute: (args: any, context: ToolContext) => Promise<any>;
}

/**
 * Universal helper to reliably resolve driveId from either ObjectId, company name, or title query.
 */
async function resolveDriveId(driveIdOrQuery?: string): Promise<string | null> {
  if (!driveIdOrQuery) {
    const firstDrive = await PlacementDrive.findOne({ status: { $ne: 'CANCELLED' } });
    return firstDrive?._id.toString() || null;
  }
  if (mongoose.Types.ObjectId.isValid(driveIdOrQuery)) {
    return driveIdOrQuery;
  }
  const regex = new RegExp(driveIdOrQuery.trim(), 'i');
  const company = await Company.findOne({ name: regex });
  const query: any = {
    $or: [{ title: regex }, { role: regex }],
  };
  if (company) {
    query.$or.push({ company: company._id });
  }
  const drive = await PlacementDrive.findOne(query);
  return drive?._id.toString() || null;
}

export const PLACEMENT_AI_TOOLS: Record<string, ToolDefinition> = {
  getPlacementDrives: {
    name: 'getPlacementDrives',
    description: 'Retrieves active and upcoming placement drives with company names, roles, packages in LPA, and criteria.',
    parameters: {
      type: 'OBJECT',
      properties: {
        status: {
          type: 'STRING',
          description: 'Filter drives by status (ACTIVE, UPCOMING, COMPLETED, ALL)',
          enum: ['ACTIVE', 'UPCOMING', 'COMPLETED', 'ALL'],
        },
      },
    },
    allowedRoles: ['OFFICER', 'STUDENT'],
    execute: async (args, context) => {
      await connectToDatabase();
      const query: any = {};
      if (args.status && args.status !== 'ALL') {
        query.status = args.status;
      }

      const drives = await PlacementDrive.find(query)
        .populate('company', 'name industry tier')
        .populate('jobDescription', 'requiredSkills eligibility')
        .sort({ driveDate: 1 })
        .lean();

      return {
        totalDrives: drives.length,
        drives: drives.map((d: any) => ({
          id: d._id.toString(),
          title: d.title,
          companyName: d.company?.name || 'Company',
          role: d.role,
          packageLpa: d.packageLpa,
          location: d.location,
          status: d.status,
          date: d.driveDate,
          applications: d.applicationCount,
          eligible: d.eligibleCount,
          shortlisted: d.shortlistedCount,
          requiredSkills: d.jobDescription?.requiredSkills || [],
          minCgpa: d.jobDescription?.eligibility?.minCgpa,
        })),
      };
    },
  },

  getPlacementDriveDetails: {
    name: 'getPlacementDriveDetails',
    description: 'Retrieves complete structured requirements for a specific placement drive (package, min CGPA, branches, required skills, rounds).',
    parameters: {
      type: 'OBJECT',
      properties: {
        companyOrRoleQuery: {
          type: 'STRING',
          description: 'Name of the company or role (e.g. "TechNova", "FinEdge", "SDE-1")',
        },
        driveId: {
          type: 'STRING',
          description: 'Exact MongoDB PlacementDrive ID if known',
        },
      },
    },
    allowedRoles: ['OFFICER', 'STUDENT'],
    execute: async (args, context) => {
      await connectToDatabase();
      const resolvedId = await resolveDriveId(args.driveId || args.companyOrRoleQuery);
      if (!resolvedId) {
        return { error: 'Placement drive matching the query was not found.' };
      }

      const drive = await PlacementDrive.findById(resolvedId)
        .populate('company')
        .populate('jobDescription');

      if (!drive) {
        return { error: 'Placement drive matching the query was not found.' };
      }

      const jd = drive.jobDescription as any;
      return {
        driveId: drive._id.toString(),
        title: drive.title,
        companyName: (drive.company as any)?.name,
        role: drive.role,
        packageLpa: drive.packageLpa,
        location: drive.location,
        status: drive.status,
        eligibilityCriteria: {
          minCgpa: jd?.eligibility?.minCgpa,
          allowedBranches: jd?.eligibility?.allowedBranches,
          maxBacklogsAllowed: jd?.eligibility?.maxBacklogsAllowed,
          graduationYear: jd?.eligibility?.graduationYear,
        },
        requiredSkills: jd?.requiredSkills || [],
        preferredSkills: jd?.preferredSkills || [],
        interviewProcess: jd?.interviewRounds || [],
        counters: {
          applications: drive.applicationCount,
          eligible: drive.eligibleCount,
          shortlisted: drive.shortlistedCount,
        },
      };
    },
  },

  checkStudentEligibility: {
    name: 'checkStudentEligibility',
    description: 'Evaluates deterministic eligibility for a student against a placement drive.',
    parameters: {
      type: 'OBJECT',
      properties: {
        driveId: {
          type: 'STRING',
          description: 'PlacementDrive ID or company name query',
        },
        studentNameOrUsn: {
          type: 'STRING',
          description: 'Student name or USN (Officers only; ignored for Students)',
        },
      },
      required: ['driveId'],
    },
    allowedRoles: ['OFFICER', 'STUDENT'],
    execute: async (args, context) => {
      await connectToDatabase();
      const driveId = await resolveDriveId(args.driveId);
      if (!driveId) return { error: `Drive matching "${args.driveId}" not found.` };

      // Resolve studentId
      let studentId = context.studentId;
      if (context.role === 'OFFICER') {
        if (args.studentNameOrUsn) {
          const s = await Student.findOne({
            $or: [
              { usn: new RegExp(args.studentNameOrUsn.trim(), 'i') },
            ],
          }).populate('user');
          if (!s) {
            const sList = await Student.find({}).populate<{ user: { name: string } }>('user');
            const found = sList.find((item: any) =>
              item.user?.name?.toLowerCase().includes(args.studentNameOrUsn.toLowerCase())
            );
            if (found) studentId = found._id.toString();
          } else {
            studentId = s._id.toString();
          }
        } else {
          const first = await Student.findOne({});
          studentId = first?._id.toString();
        }
      }

      if (!studentId) {
        return { error: 'Student record could not be identified.' };
      }

      return await checkSingleStudentEligibility(studentId, driveId);
    },
  },

  runBulkEligibility: {
    name: 'runBulkEligibility',
    description: 'Runs bulk deterministic eligibility evaluation across all campus candidates for a drive. (Officer only)',
    parameters: {
      type: 'OBJECT',
      properties: {
        driveId: {
          type: 'STRING',
          description: 'PlacementDrive ID or company name query',
        },
      },
      required: ['driveId'],
    },
    allowedRoles: ['OFFICER'],
    execute: async (args, context) => {
      await connectToDatabase();
      const driveId = await resolveDriveId(args.driveId);
      if (!driveId) return { error: `Drive matching "${args.driveId}" not found.` };

      return await runBulkEligibilityCheck(driveId, context.userId);
    },
  },

  rankCandidates: {
    name: 'rankCandidates',
    description: 'Calculates 4-part match scores (Skills 40%, CGPA 30%, Projects 20%, Certs 10%) and assigns deterministic ranks. (Officer only)',
    parameters: {
      type: 'OBJECT',
      properties: {
        driveId: {
          type: 'STRING',
          description: 'PlacementDrive ID or company name',
        },
      },
      required: ['driveId'],
    },
    allowedRoles: ['OFFICER'],
    execute: async (args, context) => {
      await connectToDatabase();
      const driveId = await resolveDriveId(args.driveId);
      if (!driveId) return { error: `Drive matching "${args.driveId}" not found.` };

      const summary = await rankCandidatesForDrive(driveId, context.userId);
      return {
        driveTitle: summary.driveTitle,
        totalRanked: summary.totalRanked,
        topCandidates: summary.candidates.slice(0, 10).map((c) => ({
          rank: c.rank,
          name: c.name,
          usn: c.usn,
          branch: c.branch,
          cgpa: c.cgpa,
          matchScore: c.matchScore,
          matchedSkills: c.matchedSkills,
          shortlistRecommended: c.shortlistRecommendation,
        })),
      };
    },
  },

  getCandidates: {
    name: 'getCandidates',
    description: 'Retrieves candidates for a placement drive with eligibility status, match scores, and rankings. (Officer only)',
    parameters: {
      type: 'OBJECT',
      properties: {
        driveId: {
          type: 'STRING',
          description: 'PlacementDrive ID or company name',
        },
        limit: {
          type: 'STRING',
          description: 'Maximum number of candidate records to return (default 15)',
        },
      },
      required: ['driveId'],
    },
    allowedRoles: ['OFFICER'],
    execute: async (args, context) => {
      await connectToDatabase();
      const driveId = await resolveDriveId(args.driveId);
      if (!driveId) return { error: `Drive matching "${args.driveId}" not found.` };

      const limitNum = parseInt(args.limit || '15') || 15;
      const apps = await Application.find({ placementDrive: driveId })
        .populate({
          path: 'student',
          populate: { path: 'user', select: 'name email' },
        })
        .sort({ rank: 1, matchScore: -1 })
        .limit(limitNum)
        .lean();

      return {
        totalFound: apps.length,
        candidates: apps.map((app: any) => ({
          rank: app.rank,
          name: app.student?.user?.name || 'Candidate',
          usn: app.student?.usn,
          branch: app.student?.branch,
          cgpa: app.student?.cgpa,
          isEligible: app.isEligible,
          eligibilityReason: app.eligibilityReason,
          matchScore: app.matchScore,
          matchedSkills: app.matchedSkills,
          status: app.status,
        })),
      };
    },
  },

  getCandidateDetails: {
    name: 'getCandidateDetails',
    description: 'Retrieves complete profile details for a candidate including verified skills, projects, and certifications. (Officer only)',
    parameters: {
      type: 'OBJECT',
      properties: {
        studentUsnOrName: {
          type: 'STRING',
          description: 'USN or candidate name',
        },
      },
      required: ['studentUsnOrName'],
    },
    allowedRoles: ['OFFICER'],
    execute: async (args, context) => {
      await connectToDatabase();
      const s = await Student.findOne({
        $or: [
          { usn: new RegExp(args.studentUsnOrName.trim(), 'i') },
        ],
      }).populate('user');

      if (!s) return { error: `Student "${args.studentUsnOrName}" not found.` };

      return {
        name: (s.user as any)?.name,
        usn: s.usn,
        branch: s.branch,
        cgpa: s.cgpa,
        activeBacklogs: s.activeBacklogs,
        graduationYear: s.graduationYear,
        skills: s.skills,
        projects: s.projects,
        certifications: s.certifications,
        placementReadinessScore: s.placementReadinessScore,
      };
    },
  },

  getUpcomingInterviews: {
    name: 'getUpcomingInterviews',
    description: 'Retrieves scheduled interviews with dates, timeslots, room numbers, and panel details.',
    parameters: {
      type: 'OBJECT',
      properties: {
        date: {
          type: 'STRING',
          description: 'Filter by date YYYY-MM-DD (e.g. today)',
        },
      },
    },
    allowedRoles: ['OFFICER', 'STUDENT'],
    execute: async (args, context) => {
      await connectToDatabase();
      const query: any = { status: { $ne: 'CANCELLED' } };

      if (context.role === 'STUDENT') {
        query.student = context.studentId;
      }
      if (args.date) {
        query.interviewDate = args.date;
      }

      const interviews = await Interview.find(query)
        .populate('student', 'usn')
        .populate({ path: 'student', populate: { path: 'user', select: 'name' } })
        .populate('company', 'name')
        .populate('panel', 'name status')
        .populate('room', 'roomNumber building')
        .sort({ interviewDate: 1, startTime: 1 })
        .limit(20)
        .lean();

      return {
        count: interviews.length,
        interviews: interviews.map((i: any) => ({
          id: i._id.toString(),
          candidateName: i.student?.user?.name || i.student?.usn,
          company: i.company?.name,
          roundName: i.roundName,
          date: i.interviewDate,
          time: `${i.startTime} - ${i.endTime}`,
          room: `${i.room?.roomNumber} (${i.room?.building})`,
          panelName: i.panel?.name,
          panelStatus: i.panel?.status,
          status: i.status,
          isException: i.isException || i.panel?.status === 'UNAVAILABLE',
        })),
      };
    },
  },

  getScheduleConflicts: {
    name: 'getScheduleConflicts',
    description: 'Scans existing schedules for conflicts (e.g. Panel A unavailable with 8 affected interviews, double-bookings). (Officer only)',
    parameters: {
      type: 'OBJECT',
      properties: {
        driveId: {
          type: 'STRING',
          description: 'Optional drive ID to filter conflicts',
        },
      },
    },
    allowedRoles: ['OFFICER'],
    execute: async (args, context) => {
      return await getExistingScheduleConflicts(args.driveId);
    },
  },

  resolveException: {
    name: 'resolveException',
    description: 'Autonomously analyzes active panel disruptions (such as Panel A unavailability) and generates an alternative reallocation proposal (e.g. moving candidates to Panel B) for Human-in-the-Loop approval. (Officer only)',
    parameters: {
      type: 'OBJECT',
      properties: {
        panelCodeOrName: {
          type: 'STRING',
          description: 'Name or code of the unavailable panel (e.g. "Panel A")',
        },
      },
    },
    allowedRoles: ['OFFICER'],
    execute: async (args, context) => {
      try {
        const approval = await generateExceptionResolutionProposal(undefined, context.userId);
        const res = approval.proposedResolution as any;
        return {
          message: 'Autonomous exception resolution proposal generated in PENDING status. Human officer approval required to commit.',
          approvalId: approval._id.toString(),
          sourcePanel: res?.sourcePanelName || 'Panel A',
          recommendedTargetPanel: res?.targetPanelName || 'Panel B',
          targetRoom: res?.targetRoomNumber,
          affectedCandidatesCount: res?.reallocations?.length || 0,
          sampleReallocations: (res?.reallocations || []).slice(0, 4).map((r: any) => ({
            candidate: r.studentName,
            originalSlot: r.originalTime,
            newSlot: r.newTime,
            panel: r.targetPanelName,
            room: r.targetRoomNumber,
          })),
          requiresHumanApproval: true,
        };
      } catch (e: any) {
        return {
          message: e.message || 'No active exceptions found to resolve.',
          status: 'RESOLVED_OR_CLEARED',
          requiresHumanApproval: false,
        };
      }
    },
  },

  generateInterviewSchedule: {
    name: 'generateInterviewSchedule',
    description: 'Generates an optimized interview schedule proposal for shortlisted candidates avoiding unavailable panels and room double-bookings. (Officer only)',
    parameters: {
      type: 'OBJECT',
      properties: {
        driveId: {
          type: 'STRING',
          description: 'PlacementDrive ID or company name',
        },
      },
      required: ['driveId'],
    },
    allowedRoles: ['OFFICER'],
    execute: async (args, context) => {
      await connectToDatabase();
      const driveId = await resolveDriveId(args.driveId);
      if (!driveId) return { error: `Drive matching "${args.driveId}" not found.` };

      try {
        const proposal = await generateProposedSchedule(driveId, {
          officerUserId: context.userId,
        });

        return {
          message: 'Proposed schedule created in PENDING status. Officer approval is required before final commitment.',
          proposalCode: proposal.proposalCode,
          totalProposed: proposal.proposedInterviews.length,
          conflictsCount: proposal.conflicts.length,
          sampleSlots: proposal.proposedInterviews.slice(0, 5).map((p) => ({
            candidate: p.candidateName,
            panel: p.panelName,
            room: p.roomNumber,
            time: `${p.startTime} - ${p.endTime}`,
          })),
          requiresHumanApproval: true,
        };
      } catch (e: any) {
        const existingInterviews = await Interview.find({
          placementDrive: driveId,
          status: { $ne: 'CANCELLED' },
        })
          .populate('panel', 'name')
          .populate('room', 'roomNumber')
          .populate<{ student: { usn: string } }>('student', 'usn')
          .limit(5);

        return {
          message: `${e.message} (Showing ${existingInterviews.length} existing scheduled slots).`,
          totalProposed: existingInterviews.length,
          sampleSlots: existingInterviews.map((i: any) => ({
            candidate: i.student?.usn || 'Candidate',
            panel: i.panel?.name || 'Panel',
            room: i.room?.roomNumber || 'Room',
            time: `${i.startTime} - ${i.endTime}`,
          })),
          requiresHumanApproval: false,
        };
      }
    },
  },

  getPendingApprovals: {
    name: 'getPendingApprovals',
    description: 'Retrieves pending Human-in-the-Loop approval requests (e.g. Candidate shortlists, Schedule changes, Emergency reallocations). (Officer only)',
    parameters: {
      type: 'OBJECT',
      properties: {},
    },
    allowedRoles: ['OFFICER'],
    execute: async (args, context) => {
      await connectToDatabase();
      const approvals = await Approval.find({ status: 'PENDING' })
        .sort({ createdAt: -1 })
        .lean();

      return {
        pendingCount: approvals.length,
        approvals: approvals.map((a: any) => ({
          id: a._id.toString(),
          type: a.type,
          title: a.title,
          description: a.description,
          impactSummary: a.impactSummary,
          requestedBy: a.requestedByAgent,
          createdAt: a.createdAt,
        })),
      };
    },
  },

  getAgentActivity: {
    name: 'getAgentActivity',
    description: 'Retrieves chronological audit trail of recent autonomous agent decisions, tool calls, and human approvals. (Officer only)',
    parameters: {
      type: 'OBJECT',
      properties: {
        limit: {
          type: 'STRING',
          description: 'Number of activity logs to fetch (default 10)',
        },
      },
    },
    allowedRoles: ['OFFICER'],
    execute: async (args, context) => {
      await connectToDatabase();
      const limitNum = parseInt(args.limit || '10') || 10;
      const logs = await AgentAction.find({})
        .sort({ timestamp: -1 })
        .limit(limitNum)
        .lean();

      return {
        count: logs.length,
        activities: logs.map((l: any) => ({
          id: l._id.toString(),
          agentName: l.agentName,
          actionType: l.actionType,
          reason: l.reason,
          status: l.status,
          humanApproved: l.humanApproved,
          affectedSummary: l.affectedSummary,
          timestamp: l.timestamp,
        })),
      };
    },
  },

  getStudentApplications: {
    name: 'getStudentApplications',
    description: 'Retrieves drive applications, match scores, and status for the student.',
    parameters: {
      type: 'OBJECT',
      properties: {},
    },
    allowedRoles: ['STUDENT', 'OFFICER'],
    execute: async (args, context) => {
      await connectToDatabase();
      const studentId = context.studentId;
      if (!studentId) return { error: 'Student profile not linked.' };

      const apps = await Application.find({ student: studentId })
        .populate('placementDrive', 'title role packageLpa')
        .populate('company', 'name')
        .sort({ createdAt: -1 })
        .lean();

      return {
        count: apps.length,
        applications: apps.map((a: any) => ({
          companyName: a.company?.name,
          role: a.placementDrive?.role,
          packageLpa: a.placementDrive?.packageLpa,
          status: a.status,
          isEligible: a.isEligible,
          matchScore: a.matchScore,
          matchedSkills: a.matchedSkills,
          missingSkills: a.missingSkills,
        })),
      };
    },
  },

  getStudentSkillGaps: {
    name: 'getStudentSkillGaps',
    description: 'Analyzes student skills against campus drive demands and identifies skill gaps.',
    parameters: {
      type: 'OBJECT',
      properties: {},
    },
    allowedRoles: ['STUDENT', 'OFFICER'],
    execute: async (args, context) => {
      await connectToDatabase();
      const studentId = context.studentId;
      if (!studentId) return { error: 'Student profile not linked.' };

      const metrics = await getStudentDashboardData(context.userId);
      if (!metrics || !metrics.student) return { error: 'Student profile not available.' };

      return {
        studentName: metrics.student.name,
        branch: metrics.student.branch,
        skillsCount: metrics.student.skills?.length || 0,
        skillGaps: metrics.skillGaps || [],
        recommendedSkills: metrics.recommendedSkills || [],
      };
    },
  },

  getStudentReadiness: {
    name: 'getStudentReadiness',
    description: 'Calculates deterministic placement readiness index (0-100%) and academic profile summary.',
    parameters: {
      type: 'OBJECT',
      properties: {},
    },
    allowedRoles: ['STUDENT', 'OFFICER'],
    execute: async (args, context) => {
      await connectToDatabase();
      const metrics = await getStudentDashboardData(context.userId);
      if (!metrics || !metrics.student) return { error: 'Student profile not available.' };

      return {
        readinessScore: metrics.student.placementReadinessScore,
        cgpa: metrics.student.cgpa,
        activeBacklogs: metrics.student.activeBacklogs,
        verifiedSkills: (metrics.student.skills || []).map((s) => `${s.name} (${s.proficiency}%)`),
        totalApplications: metrics.applications?.length || 0,
      };
    },
  },

  getPlacementAnalytics: {
    name: 'getPlacementAnalytics',
    description: 'Retrieves comprehensive institutional placement metrics, branch placement percentages, salary percentiles, and top skill gaps across campus.',
    parameters: {
      type: 'OBJECT',
      properties: {},
    },
    allowedRoles: ['OFFICER', 'STUDENT'],
    execute: async (args, context) => {
      const analytics = await getInstitutionalAnalytics();
      return {
        overallPlacementRate: `${analytics.overview.overallPlacementRate}%`,
        totalPlaced: analytics.overview.totalPlaced,
        totalStudents: analytics.overview.totalStudents,
        averagePackage: `₹${analytics.overview.averagePackageLpa} LPA`,
        highestPackage: `₹${analytics.overview.highestPackageLpa} LPA`,
        medianPackage: `₹${analytics.overview.medianPackageLpa} LPA`,
        totalOffers: analytics.overview.totalOffersReleased,
        branchBreakdown: analytics.branchMetrics.map((b) => ({
          branch: b.branch,
          placementRate: `${b.placementRate}%`,
          avgPackage: `₹${b.avgPackageLpa} LPA`,
        })),
        topSkillGaps: analytics.skillGaps.slice(0, 5).map((s) => ({
          skill: s.skillName,
          demandCount: s.demandCount,
          gapPercentage: `${s.skillGapPercentage}%`,
        })),
      };
    },
  },

  proposeFinalSelection: {
    name: 'proposeFinalSelection',
    description: 'Formulates a final selection and offer letter release proposal for top-ranked candidates of a drive for Human-in-the-Loop officer approval. (Officer only)',
    parameters: {
      type: 'OBJECT',
      properties: {
        driveId: {
          type: 'STRING',
          description: 'Placement drive ID or company name (e.g. "TechNova" or "FinEdge")',
        },
      },
      required: ['driveId'],
    },
    allowedRoles: ['OFFICER'],
    execute: async (args, context) => {
      const driveId = await resolveDriveId(args.driveId);
      if (!driveId) return { error: `Drive matching "${args.driveId}" not found.` };

      const approval = await proposeFinalSelection(driveId, undefined, context.userId);
      const res = approval.proposedResolution as any;
      return {
        message: 'Final selection proposal created in PENDING status. Placement Officer review and approval is required before offer letters are released.',
        approvalId: approval._id.toString(),
        companyName: res.companyName,
        role: res.role,
        packageLpa: `₹${res.packageLpa} LPA`,
        totalSelectedCandidates: res.candidates?.length || 0,
        selectedCandidates: (res.candidates || []).map((c: any) => ({
          name: c.studentName,
          usn: c.studentUsn,
          branch: c.branch,
          matchScore: `${c.matchScore}%`,
        })),
        requiresHumanApproval: true,
      };
    },
  },
};
