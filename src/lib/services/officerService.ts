import { connectToDatabase } from '@/lib/db';
import { PlacementDrive } from '@/models/PlacementDrive';
import { Application } from '@/models/Application';
import { Interview } from '@/models/Interview';
import { Approval } from '@/models/Approval';
import { AgentAction } from '@/models/AgentAction';
import { Panel } from '@/models/Panel';
import { Student } from '@/models/Student';
import { Company } from '@/models/Company';
import { Room } from '@/models/Room';

export async function getOfficerDashboardData() {
  await connectToDatabase();

  const todayStr = new Date().toISOString().split('T')[0];

  // 1. Calculate Real Metric Counts from MongoDB
  const [
    activeDrivesCount,
    totalStudentsCount,
    eligibleApplicationsCount,
    interviewsTodayCount,
    pendingApprovalsCount,
    exceptionsCount,
    activeDrives,
    upcomingInterviews,
    pendingApprovals,
    exceptionInterviews,
    recentAgentActions,
    unavailablePanels,
  ] = await Promise.all([
    PlacementDrive.countDocuments({ status: { $in: ['ACTIVE', 'IN_PROGRESS'] } }),
    Student.countDocuments({}),
    Application.countDocuments({ isEligible: true }),
    Interview.countDocuments({ interviewDate: todayStr }),
    Approval.countDocuments({ status: 'PENDING' }),
    Interview.countDocuments({ isException: true }),
    // Active Drives List
    PlacementDrive.find({ status: { $in: ['ACTIVE', 'IN_PROGRESS', 'UPCOMING'] } })
      .populate('company', 'name logoUrl tier industry')
      .populate('jobDescription', 'requiredSkills minCgpa')
      .sort({ createdAt: -1 })
      .limit(6)
      .lean(),
    // Upcoming / Today's Interviews List
    Interview.find({ interviewDate: todayStr })
      .populate({
        path: 'student',
        populate: { path: 'user', select: 'name email' },
      })
      .populate('company', 'name')
      .populate('panel', 'name status code')
      .populate('room', 'roomNumber building')
      .sort({ startTime: 1 })
      .limit(10)
      .lean(),
    // Pending Approvals Queue
    Approval.find({ status: 'PENDING' })
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    // Exception-affected Interviews (Panel A issue)
    Interview.find({ isException: true })
      .populate({
        path: 'student',
        populate: { path: 'user', select: 'name email' },
      })
      .populate('company', 'name')
      .populate('panel', 'name status statusReason')
      .populate('room', 'roomNumber building')
      .sort({ startTime: 1 })
      .lean(),
    // Recent Agent Activity Logs
    AgentAction.find({})
      .sort({ timestamp: -1 })
      .limit(6)
      .lean(),
    // Unavailable Panels
    Panel.find({ status: 'UNAVAILABLE' })
      .lean(),
  ]);

  // Derived unique eligible candidates count
  const distinctEligibleStudents = await Application.distinct('student', { isEligible: true });

  return {
    metrics: {
      activeDrives: activeDrivesCount,
      totalStudents: totalStudentsCount,
      eligibleCandidates: distinctEligibleStudents.length || eligibleApplicationsCount,
      interviewsToday: interviewsTodayCount,
      pendingApprovals: pendingApprovalsCount,
      exceptions: exceptionsCount,
    },
    activeDrives: activeDrives.map((d: any) => ({
      id: d._id.toString(),
      companyName: d.company?.name || 'Company',
      role: d.role,
      packageLpa: d.packageLpa,
      location: d.location,
      status: d.status,
      applicationCount: d.applicationCount || 0,
      eligibleCount: d.eligibleCount || 0,
      shortlistedCount: d.shortlistedCount || 0,
      driveDate: d.driveDate,
    })),
    upcomingInterviews: upcomingInterviews.map((inv: any) => ({
      id: inv._id.toString(),
      studentName: inv.student?.user?.name || 'Candidate',
      studentUsn: inv.student?.usn || '',
      companyName: inv.company?.name || 'Company',
      roundName: inv.roundName,
      date: inv.interviewDate,
      startTime: inv.startTime,
      endTime: inv.endTime,
      room: inv.room ? `${inv.room.roomNumber} (${inv.room.building})` : 'TBD',
      panelName: inv.panel?.name || 'Panel',
      panelStatus: inv.panel?.status || 'ACTIVE',
      status: inv.status,
      isException: inv.isException,
    })),
    pendingApprovals: pendingApprovals.map((appr: any) => ({
      id: appr._id.toString(),
      type: appr.type,
      title: appr.title,
      description: appr.description,
      impactSummary: appr.impactSummary,
      requestedByAgent: appr.requestedByAgent,
      status: appr.status,
      createdAt: appr.createdAt,
      proposedResolution: appr.proposedResolution,
    })),
    exceptions: {
      count: exceptionsCount,
      affectedInterviewsCount: exceptionInterviews.length,
      unavailablePanels: unavailablePanels.map((p: any) => ({
        name: p.name,
        code: p.code,
        reason: p.statusReason || 'Panel lead unavailable',
      })),
      affectedInterviews: exceptionInterviews.map((inv: any) => ({
        id: inv._id.toString(),
        studentName: inv.student?.user?.name || 'Candidate',
        studentUsn: inv.student?.usn || '',
        companyName: inv.company?.name || 'TechNova',
        startTime: inv.startTime,
        endTime: inv.endTime,
        panelName: inv.panel?.name || 'Panel A',
        exceptionType: inv.exceptionType,
        exceptionMessage: inv.exceptionMessage,
      })),
    },
    recentAgentActions: recentAgentActions.map((act: any) => ({
      id: act._id.toString(),
      agentName: act.agentName,
      actionType: act.actionType,
      reason: act.reason,
      status: act.status,
      affectedEntitiesCount: act.affectedEntitiesCount,
      affectedSummary: act.affectedSummary,
      timestamp: act.timestamp,
    })),
  };
}
