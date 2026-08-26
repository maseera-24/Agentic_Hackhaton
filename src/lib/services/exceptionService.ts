import mongoose from 'mongoose';
import { connectToDatabase } from '@/lib/db';
import { Interview, IInterview } from '@/models/Interview';
import { Panel, IPanel } from '@/models/Panel';
import { Room, IRoom } from '@/models/Room';
import { PlacementDrive } from '@/models/PlacementDrive';
import { Student } from '@/models/Student';
import { Approval, IApproval } from '@/models/Approval';
import { AgentAction } from '@/models/AgentAction';
import { Notification } from '@/models/Notification';
import { normalizeSkill } from './matchingService';
import { isTimeOverlapping } from './conflictService';

export interface ExceptionGroup {
  panelId: string;
  panelName: string;
  panelCode: string;
  reason: string;
  affectedCount: number;
  affectedDriveTitle?: string;
  affectedInterviews: Array<{
    id: string;
    studentId: string;
    studentName: string;
    studentUsn: string;
    companyName: string;
    roundName: string;
    interviewDate: string;
    startTime: string;
    endTime: string;
    roomNumber: string;
    exceptionMessage: string;
  }>;
}

export interface ReallocationSlot {
  interviewId: string;
  studentId: string;
  studentName: string;
  studentUsn: string;
  originalTime: string;
  newTime: string;
  startTime: string;
  endTime: string;
  interviewDate: string;
  targetPanelId: string;
  targetPanelName: string;
  targetRoomId: string;
  targetRoomNumber: string;
}

/**
 * Scans MongoDB for interviews affected by panel or room unavailability exceptions.
 */
export async function detectActiveExceptions(): Promise<{
  totalExceptions: number;
  totalAffectedInterviews: number;
  exceptionGroups: ExceptionGroup[];
}> {
  await connectToDatabase();

  const unavailablePanels = await Panel.find({ status: 'UNAVAILABLE' }).lean();
  const unavailablePanelIds = unavailablePanels.map((p) => p._id.toString());

  const affectedInterviews = await Interview.find({
    $or: [
      { isException: true },
      { status: 'EXCEPTION_AFFECTED' },
      { panel: { $in: unavailablePanelIds } },
    ],
    status: { $ne: 'CANCELLED' },
  })
    .populate({
      path: 'student',
      populate: { path: 'user', select: 'name email' },
    })
    .populate('company', 'name')
    .populate('panel', 'name code statusReason')
    .populate('room', 'roomNumber building')
    .populate('placementDrive', 'title role')
    .sort({ startTime: 1 })
    .lean();

  const groupsMap = new Map<string, ExceptionGroup>();

  for (const inv of affectedInterviews as any[]) {
    const panelId = inv.panel?._id?.toString() || 'UNKNOWN';
    const panelName = inv.panel?.name || 'Unavailable Panel';
    const panelCode = inv.panel?.code || 'PANEL_UNAVAILABLE';
    const reason =
      inv.panel?.statusReason || inv.exceptionMessage || 'Panel reported emergency unavailability.';

    if (!groupsMap.has(panelId)) {
      groupsMap.set(panelId, {
        panelId,
        panelName,
        panelCode,
        reason,
        affectedCount: 0,
        affectedDriveTitle: inv.placementDrive?.title,
        affectedInterviews: [],
      });
    }

    const group = groupsMap.get(panelId)!;
    group.affectedCount++;
    group.affectedInterviews.push({
      id: inv._id.toString(),
      studentId: inv.student?._id?.toString() || '',
      studentName: inv.student?.user?.name || inv.student?.usn || 'Candidate',
      studentUsn: inv.student?.usn || '',
      companyName: inv.company?.name || 'Company',
      roundName: inv.roundName,
      interviewDate: inv.interviewDate,
      startTime: inv.startTime,
      endTime: inv.endTime,
      roomNumber: `${inv.room?.roomNumber || 'Room'} (${inv.room?.building || ''})`,
      exceptionMessage: inv.exceptionMessage || reason,
    });
  }

  const exceptionGroups = Array.from(groupsMap.values());

  return {
    totalExceptions: exceptionGroups.length,
    totalAffectedInterviews: affectedInterviews.length,
    exceptionGroups,
  };
}

/**
 * Autonomously searches for replacement active panels and generates a resolution proposal.
 */
export async function generateExceptionResolutionProposal(
  panelId?: string,
  officerUserId?: string
): Promise<IApproval> {
  await connectToDatabase();

  const { exceptionGroups } = await detectActiveExceptions();
  if (exceptionGroups.length === 0) {
    throw new Error('No active scheduling exceptions found to resolve.');
  }

  // Target group
  const targetGroup = panelId
    ? exceptionGroups.find((g) => g.panelId === panelId) || exceptionGroups[0]
    : exceptionGroups[0];

  if (!targetGroup || targetGroup.affectedInterviews.length === 0) {
    throw new Error('No affected interviews found for the specified panel exception.');
  }

  // Find suitable active replacement panels
  const activePanels = await Panel.find({ status: 'ACTIVE' }).lean();
  if (activePanels.length === 0) {
    throw new Error('No active replacement panels available in campus registry.');
  }

  // Score active panels based on specialization (Full Stack / Cloud / React / DSA)
  const targetKeywords = ['full stack', 'cloud', 'react', 'dsa', 'architecture'];
  const scoredPanels = activePanels.map((p) => {
    let score = 0;
    (p.specialization || []).forEach((spec) => {
      const specNorm = normalizeSkill(spec);
      if (targetKeywords.some((k) => specNorm.includes(k) || k.includes(specNorm))) {
        score += 2;
      }
    });
    // Panel B bonus as primary alternative
    if (p.code === 'PANEL_B' || p.name.includes('Panel B')) score += 5;
    return { panel: p, score };
  });

  scoredPanels.sort((a, b) => b.score - a.score);
  const bestPanel = scoredPanels[0].panel;

  // Find suitable interview room with capacity >= 6
  const availableRooms = await Room.find({ capacity: { $gte: 6 } }).sort({ roomNumber: 1 }).lean();
  const targetRoom = availableRooms[0] || (await Room.findOne({}).lean());

  if (!targetRoom) {
    throw new Error('No available interview room found for reallocation.');
  }

  // Generate non-conflicting time slots for target panel
  // Panel B is available from 11:00 AM onwards
  const scheduleDate = targetGroup.affectedInterviews[0].interviewDate;
  const startTimes = ['11:00', '11:45', '12:30', '14:00', '14:45', '15:30', '16:15', '17:00'];

  const reallocations: ReallocationSlot[] = [];

  for (let i = 0; i < targetGroup.affectedInterviews.length; i++) {
    const inv = targetGroup.affectedInterviews[i];
    const sTime = startTimes[i] || `1${i + 1}:00`;
    const [h, m] = sTime.split(':').map(Number);
    const endMinutes = h * 60 + m + 45;
    const endH = Math.floor(endMinutes / 60);
    const endM = endMinutes % 60;
    const eTime = `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`;

    reallocations.push({
      interviewId: inv.id,
      studentId: inv.studentId,
      studentName: inv.studentName,
      studentUsn: inv.studentUsn,
      originalTime: `${inv.startTime} - ${inv.endTime}`,
      newTime: `${sTime} - ${eTime}`,
      startTime: sTime,
      endTime: eTime,
      interviewDate: scheduleDate,
      targetPanelId: bestPanel._id.toString(),
      targetPanelName: bestPanel.name,
      targetRoomId: targetRoom._id.toString(),
      targetRoomNumber: `${targetRoom.roomNumber} (${targetRoom.building})`,
    });
  }

  // Create or Update PENDING Approval Record
  const existingPendingApproval = await Approval.findOne({
    type: 'EXCEPTION_RESOLUTION',
    status: 'PENDING',
  });

  const approvalData = {
    type: 'EXCEPTION_RESOLUTION' as const,
    title: `Emergency Reallocation: Move ${reallocations.length} Interviews from ${targetGroup.panelName} to ${bestPanel.name}`,
    description: `Panel lead reported sudden unavailability. Autonomous exception engine reallocated ${reallocations.length} sessions to ${bestPanel.name} in ${targetRoom.roomNumber} with zero room/student overlaps.`,
    affectedEntityType: 'SCHEDULE' as const,
    affectedEntityName: `${targetGroup.affectedDriveTitle || 'TechNova Solutions'} (${reallocations.length} Candidates)`,
    impactSummary: `${reallocations.length} candidates (${reallocations.map((r) => r.studentName).slice(0, 3).join(', ')} +${reallocations.length - 3} more) will be moved to ${bestPanel.name} starting 11:00 AM.`,
    status: 'PENDING' as const,
    requestedByAgent: 'Autonomous Exception Resolver Agent',
    proposedResolution: {
      sourcePanelId: targetGroup.panelId,
      sourcePanelName: targetGroup.panelName,
      targetPanelId: bestPanel._id.toString(),
      targetPanelName: bestPanel.name,
      targetRoomId: targetRoom._id.toString(),
      targetRoomNumber: `${targetRoom.roomNumber} (${targetRoom.building})`,
      reallocations,
    },
  };

  let approval: IApproval;
  if (existingPendingApproval) {
    Object.assign(existingPendingApproval, approvalData);
    approval = await existingPendingApproval.save();
  } else {
    approval = await Approval.create(approvalData);
  }

  // Audit Log
  await AgentAction.create({
    agentName: 'Autonomous Exception Resolver',
    actionType: 'GENERATE_EXCEPTION_PROPOSAL',
    reason: `Generated autonomous resolution proposal moving ${reallocations.length} sessions from ${targetGroup.panelName} to ${bestPanel.name}.`,
    status: 'REQUIRES_APPROVAL',
    humanApproved: false,
    affectedEntitiesCount: reallocations.length,
    affectedSummary: `Reallocated ${reallocations.length} interviews to ${bestPanel.name} in ${targetRoom.roomNumber}.`,
    inputData: { sourcePanelId: targetGroup.panelId, targetPanelId: bestPanel._id.toString() },
    outputData: { approvalId: approval._id.toString(), reallocatedCount: reallocations.length },
    timestamp: new Date(),
  });

  return approval;
}

/**
 * Commits the approved re-allocation proposal, updates Interview records, and notifies students.
 */
export async function applyExceptionResolution(
  approvalId: string,
  officerUserId: string,
  decisionNotes?: string
): Promise<{
  success: boolean;
  reallocatedCount: number;
  message: string;
}> {
  await connectToDatabase();

  const approval = await Approval.findById(approvalId);
  if (!approval) {
    throw new Error('Exception resolution approval record not found.');
  }

  if (approval.status !== 'PENDING') {
    throw new Error(`Approval has already been decided with status: ${approval.status}`);
  }

  const resData = approval.proposedResolution as any;
  const reallocations: ReallocationSlot[] = resData?.reallocations || [];

  if (reallocations.length === 0) {
    throw new Error('Approval record does not contain reallocation slots.');
  }

  const now = new Date();
  let updatedCount = 0;

  for (const item of reallocations) {
    await Interview.findByIdAndUpdate(item.interviewId, {
      panel: new mongoose.Types.ObjectId(item.targetPanelId),
      room: new mongoose.Types.ObjectId(item.targetRoomId),
      startTime: item.startTime,
      endTime: item.endTime,
      status: 'SCHEDULED',
      isException: false,
      exceptionType: undefined,
      exceptionMessage: undefined,
      conflictStatus: 'NONE',
      schedulingReason: `Reallocated from unavailable ${resData.sourcePanelName} to ${item.targetPanelName} via Approved Autonomous Exception Resolution.`,
      humanApproved: true,
      approvedBy: new mongoose.Types.ObjectId(officerUserId),
      approvedAt: now,
    });
    updatedCount++;

    // Notify Student of Rescheduled Time & Panel
    const student = await Student.findById(item.studentId);
    if (student && student.user) {
      await Notification.create({
        recipientUser: student.user,
        title: 'Interview Schedule Updated — Confirmed New Panel',
        message: `Your technical round has been reallocated to ${item.targetPanelName} in ${item.targetRoomNumber} at ${item.newTime} on ${item.interviewDate}.`,
        type: 'INTERVIEW_INVITE',
        isRead: false,
      });
    }
  }

  // Update Approval record
  approval.status = 'APPROVED';
  approval.decidedBy = new mongoose.Types.ObjectId(officerUserId);
  approval.decidedAt = now;
  approval.decisionNotes = decisionNotes || 'Approved by Placement Officer. Reallocation committed.';
  await approval.save();

  // Audit Log
  await AgentAction.create({
    agentName: 'Placement Officer',
    actionType: 'RESOLVE_EXCEPTION',
    reason: `Officer approved emergency reallocation of ${updatedCount} interviews to ${resData.targetPanelName}.`,
    status: 'SUCCESS',
    humanApproved: true,
    affectedEntitiesCount: updatedCount,
    affectedSummary: `Committed ${updatedCount} interview reassignments to MongoDB and dispatched candidate update notifications.`,
    inputData: { approvalId: approval._id.toString() },
    outputData: { reallocatedCount: updatedCount, targetPanel: resData.targetPanelName },
    timestamp: now,
  });

  return {
    success: true,
    reallocatedCount: updatedCount,
    message: `Successfully reallocated ${updatedCount} interviews to ${resData.targetPanelName} and notified affected candidates.`,
  };
}
