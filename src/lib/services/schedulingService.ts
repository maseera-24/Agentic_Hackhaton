import mongoose from 'mongoose';
import { connectToDatabase } from '@/lib/db';
import { PlacementDrive, IPlacementDrive } from '@/models/PlacementDrive';
import { JobDescription, IJobDescription } from '@/models/JobDescription';
import { Application, IApplication } from '@/models/Application';
import { Student, IStudent } from '@/models/Student';
import { Panel, IPanel } from '@/models/Panel';
import { Room, IRoom } from '@/models/Room';
import { Interview, IInterview } from '@/models/Interview';
import { ScheduleProposal, IScheduleProposal, IProposedInterview } from '@/models/ScheduleProposal';
import { AgentAction } from '@/models/AgentAction';
import { Notification } from '@/models/Notification';
import { detectInterviewConflicts, ConflictCheckItem, ScheduleConflict, isTimeOverlapping } from './conflictService';
import { normalizeSkill } from './matchingService';

export interface SchedulingConfig {
  interviewDurationMinutes: number; // 45
  bufferMinutes: number; // 15
  workingStart: string; // "09:00"
  workingEnd: string; // "17:00"
  lunchStart: string; // "13:00"
  lunchEnd: string; // "14:00"
}

export const DEFAULT_SCHEDULING_CONFIG: SchedulingConfig = {
  interviewDurationMinutes: 45,
  bufferMinutes: 15,
  workingStart: '09:00',
  workingEnd: '17:00',
  lunchStart: '13:00',
  lunchEnd: '14:00',
};

export interface TimeSlot {
  startTime: string;
  endTime: string;
}

/**
 * Deterministically generates time slots for an interview day based on configuration.
 */
export function generateTimeSlots(config: SchedulingConfig = DEFAULT_SCHEDULING_CONFIG): TimeSlot[] {
  const slots: TimeSlot[] = [];

  const [startH, startM] = config.workingStart.split(':').map(Number);
  const [endH, endM] = config.workingEnd.split(':').map(Number);

  let currentMinutes = startH * 60 + startM;
  const endMinutes = endH * 60 + endM;

  const [lunchStartH, lunchStartM] = config.lunchStart.split(':').map(Number);
  const [lunchEndH, lunchEndM] = config.lunchEnd.split(':').map(Number);
  const lunchStartMinutes = lunchStartH * 60 + lunchStartM;
  const lunchEndMinutes = lunchEndH * 60 + lunchEndM;

  while (currentMinutes + config.interviewDurationMinutes <= endMinutes) {
    const slotEndMinutes = currentMinutes + config.interviewDurationMinutes;

    // Skip slots that overlap with lunch
    const overlapsLunch =
      currentMinutes < lunchEndMinutes && lunchStartMinutes < slotEndMinutes;

    if (!overlapsLunch) {
      const formatTime = (min: number) => {
        const h = Math.floor(min / 60);
        const m = min % 60;
        return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
      };

      slots.push({
        startTime: formatTime(currentMinutes),
        endTime: formatTime(slotEndMinutes),
      });
    }

    currentMinutes += config.interviewDurationMinutes + config.bufferMinutes;
  }

  return slots;
}

/**
 * Generates an optimized, deterministic interview schedule proposal for shortlisted candidates.
 */
export async function generateProposedSchedule(
  driveId: string,
  options?: {
    dateStr?: string;
    config?: SchedulingConfig;
    officerUserId?: string;
  }
): Promise<IScheduleProposal> {
  await connectToDatabase();

  const drive = await PlacementDrive.findById(driveId)
    .populate<{ jobDescription: IJobDescription }>('jobDescription')
    .populate<{ company: { _id: mongoose.Types.ObjectId; name: string } }>('company');

  if (!drive || !drive.jobDescription) {
    throw new Error('Placement drive or job description not found.');
  }

  const jd = drive.jobDescription;
  const company = drive.company as any;

  // 1. Load Shortlisted Candidates
  const shortlistedApps = await Application.find({
    placementDrive: drive._id,
    isEligible: true,
    status: { $in: ['SHORTLISTED', 'ASSESSMENT', 'ELIGIBLE'] },
  })
    .populate<{ student: IStudent }>({
      path: 'student',
      populate: { path: 'user', select: 'name email' },
    })
    .sort({ rank: 1, matchScore: -1 });

  if (shortlistedApps.length === 0) {
    throw new Error('No eligible/shortlisted candidates available to schedule.');
  }

  // Filter out candidates already scheduled for this drive
  const existingDriveInterviews = await Interview.find({
    placementDrive: drive._id,
    status: { $in: ['SCHEDULED', 'IN_PROGRESS', 'COMPLETED'] },
  }).select('student');

  const scheduledStudentIdSet = new Set(
    existingDriveInterviews.map((i) => i.student.toString())
  );

  const unallocatedCandidates = shortlistedApps.filter(
    (app) => !scheduledStudentIdSet.has((app.student as any)._id.toString())
  );

  const candidatesToSchedule =
    unallocatedCandidates.length > 0 ? unallocatedCandidates : shortlistedApps;

  if (candidatesToSchedule.length === 0) {
    throw new Error('No shortlisted candidates available to schedule.');
  }

  // 2. Load ACTIVE Panels only (Strictly exclude UNAVAILABLE panels like Panel A)
  const activePanels = await Panel.find({ status: 'ACTIVE' }).lean();
  if (activePanels.length === 0) {
    throw new Error('No active interview panels available in database.');
  }

  // 3. Load Available Campus Rooms (capacity >= 4)
  const rooms = await Room.find({ capacity: { $gte: 4 } }).sort({ roomNumber: 1 }).lean();
  if (rooms.length === 0) {
    throw new Error('No campus interview rooms with capacity >= 4 available.');
  }

  // 4. Time Slots
  const scheduleDate =
    options?.dateStr ||
    new Date(drive.driveDate || Date.now() + 86400000).toISOString().split('T')[0];

  const slots = generateTimeSlots(options?.config || DEFAULT_SCHEDULING_CONFIG);

  // 5. Load Existing Database Interviews to Prevent Cross-Drive Overlaps
  const allExistingDbInterviews = await Interview.find({
    interviewDate: scheduleDate,
    status: { $ne: 'CANCELLED' },
  }).lean();

  const existingConflictItems: ConflictCheckItem[] = allExistingDbInterviews.map((i) => ({
    id: i._id.toString(),
    studentId: i.student.toString(),
    panelId: i.panel.toString(),
    roomId: i.room.toString(),
    interviewDate: i.interviewDate,
    startTime: i.startTime,
    endTime: i.endTime,
    status: i.status,
  }));

  // Panels specialization score matching
  const requiredSkillsNorm = (jd.requiredSkills || []).map(normalizeSkill);
  const scoredPanels = activePanels.map((p) => {
    let specMatchCount = 0;
    (p.specialization || []).forEach((spec) => {
      if (requiredSkillsNorm.some((r) => normalizeSkill(spec) === r)) {
        specMatchCount++;
      }
    });
    return {
      panel: p,
      score: specMatchCount,
    };
  });

  // Sort panels: highest specialization match first, then by name
  scoredPanels.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.panel.name.localeCompare(b.panel.name);
  });

  const panelsMap = new Map<string, IPanel>();
  activePanels.forEach((p) => panelsMap.set(p._id.toString(), p as unknown as IPanel));

  const roomsMap = new Map<string, IRoom>();
  rooms.forEach((r) => roomsMap.set(r._id.toString(), r as unknown as IRoom));

  // 6. Greedy Deterministic Constraint Allocation
  const proposedInterviews: IProposedInterview[] = [];
  const allocatedSlotsSet = new Set<string>(); // "DATE_START_END_PANEL" and "DATE_START_END_ROOM" and "DATE_START_END_STUDENT"

  // Pre-seed with existing database interviews
  allExistingDbInterviews.forEach((ex) => {
    allocatedSlotsSet.add(`${ex.interviewDate}_${ex.startTime}_${ex.endTime}_PANEL_${ex.panel.toString()}`);
    allocatedSlotsSet.add(`${ex.interviewDate}_${ex.startTime}_${ex.endTime}_ROOM_${ex.room.toString()}`);
    allocatedSlotsSet.add(`${ex.interviewDate}_${ex.startTime}_${ex.endTime}_STUDENT_${ex.student.toString()}`);
  });

  for (let cIdx = 0; cIdx < candidatesToSchedule.length; cIdx++) {
    const app = candidatesToSchedule[cIdx];
    const s = app.student as unknown as IStudent & { user?: { name: string; email: string } };
    const studentIdStr = s._id.toString();
    const studentName = s.user?.name || 'Candidate';
    const studentUsn = s.usn;

    let assigned = false;

    for (const slot of slots) {
      if (assigned) break;

      const studentKey = `${scheduleDate}_${slot.startTime}_${slot.endTime}_STUDENT_${studentIdStr}`;
      if (allocatedSlotsSet.has(studentKey)) continue;

      for (const pObj of scoredPanels) {
        if (assigned) break;

        const panelIdStr = pObj.panel._id.toString();
        const panelKey = `${scheduleDate}_${slot.startTime}_${slot.endTime}_PANEL_${panelIdStr}`;
        if (allocatedSlotsSet.has(panelKey)) continue;

        for (const room of rooms) {
          const roomIdStr = room._id.toString();
          const roomKey = `${scheduleDate}_${slot.startTime}_${slot.endTime}_ROOM_${roomIdStr}`;
          if (allocatedSlotsSet.has(roomKey)) continue;

          // Allocate
          allocatedSlotsSet.add(studentKey);
          allocatedSlotsSet.add(panelKey);
          allocatedSlotsSet.add(roomKey);

          const reason = `Shortlisted candidate (Rank #${app.rank || cIdx + 1}). Allocated active ${pObj.panel.name} (${pObj.score > 0 ? 'matching technical domain' : 'available active panel'}) in ${room.roomNumber} (${room.building}).`;

          proposedInterviews.push({
            student: s._id,
            candidateName: studentName,
            candidateUsn: studentUsn,
            placementDrive: drive._id,
            company: company._id,
            companyName: company.name,
            panel: pObj.panel._id,
            panelName: pObj.panel.name,
            room: room._id,
            roomNumber: `${room.roomNumber} (${room.building})`,
            roundName: jd.interviewRounds?.[0] || 'Technical Round 1',
            interviewDate: scheduleDate,
            startTime: slot.startTime,
            endTime: slot.endTime,
            durationMinutes: 45,
            reason,
          });

          assigned = true;
          break;
        }
      }
    }
  }

  // 7. Detect Conflicts within Proposal
  const checkItems: ConflictCheckItem[] = proposedInterviews.map((p) => ({
    studentId: p.student.toString(),
    candidateName: p.candidateName,
    panelId: p.panel.toString(),
    panelName: p.panelName,
    roomId: p.room.toString(),
    roomNumber: p.roomNumber,
    interviewDate: p.interviewDate,
    startTime: p.startTime,
    endTime: p.endTime,
  }));

  const conflicts = detectInterviewConflicts(
    checkItems,
    existingConflictItems,
    panelsMap,
    roomsMap
  );

  const proposalCode = `SP-${Date.now().toString().slice(-6)}`;

  // 8. Save ScheduleProposal
  const proposal = await ScheduleProposal.create({
    proposalCode,
    placementDrive: drive._id,
    driveTitle: drive.title,
    companyName: company.name,
    proposedInterviews,
    conflicts: conflicts.map((c) => ({
      type: c.type,
      severity: c.severity,
      message: c.message,
      affectedCandidateName: c.affectedCandidateName,
      affectedPanelName: c.affectedPanelName,
      affectedRoomNumber: c.affectedRoomNumber,
      suggestedResolution: c.suggestedResolution,
    })),
    status: 'PENDING',
    generatedBy: 'Interview Scheduling Engine',
  });

  // 9. Audit Log
  await AgentAction.create({
    agentName: 'Interview Scheduling Engine',
    actionType: 'CREATE_SCHEDULE_PROPOSAL',
    reason: `Generated deterministic proposed schedule for ${proposedInterviews.length} candidates for ${drive.title}.`,
    status: 'REQUIRES_APPROVAL',
    humanApproved: false,
    affectedEntitiesCount: proposedInterviews.length,
    affectedSummary: `Generated ${proposedInterviews.length} interview slots across active panels. ${conflicts.length} conflicts flagged.`,
    inputData: { driveId, scheduleDate, candidatesCount: candidatesToSchedule.length },
    outputData: { proposalId: proposal._id.toString(), proposalCode, slotsProposed: proposedInterviews.length },
    timestamp: new Date(),
  });

  return proposal;
}

/**
 * Finalizes and commits an approved schedule proposal to MongoDB.
 */
export async function finalizeApprovedSchedule(
  proposalId: string,
  officerUserId: string,
  decisionNotes?: string
): Promise<{
  proposal: IScheduleProposal;
  committedInterviewsCount: number;
}> {
  await connectToDatabase();

  const proposal = await ScheduleProposal.findById(proposalId);
  if (!proposal) {
    throw new Error('Schedule proposal not found.');
  }

  if (proposal.status !== 'PENDING') {
    throw new Error(`Schedule proposal has already been processed (status: ${proposal.status}).`);
  }

  // Revalidate ALL conflicts immediately before approval
  const activePanels = await Panel.find({}).lean();
  const rooms = await Room.find({}).lean();

  const panelsMap = new Map<string, IPanel>();
  activePanels.forEach((p) => panelsMap.set(p._id.toString(), p as unknown as IPanel));

  const roomsMap = new Map<string, IRoom>();
  rooms.forEach((r) => roomsMap.set(r._id.toString(), r as unknown as IRoom));

  const existingInterviews = await Interview.find({
    interviewDate: proposal.proposedInterviews[0]?.interviewDate || '',
    status: { $ne: 'CANCELLED' },
  }).lean();

  const existingConflictItems: ConflictCheckItem[] = existingInterviews.map((i) => ({
    id: i._id.toString(),
    studentId: i.student.toString(),
    panelId: i.panel.toString(),
    roomId: i.room.toString(),
    interviewDate: i.interviewDate,
    startTime: i.startTime,
    endTime: i.endTime,
    status: i.status,
  }));

  const proposalCheckItems: ConflictCheckItem[] = proposal.proposedInterviews.map((p) => ({
    studentId: p.student.toString(),
    candidateName: p.candidateName,
    panelId: p.panel.toString(),
    panelName: p.panelName,
    roomId: p.room.toString(),
    roomNumber: p.roomNumber,
    interviewDate: p.interviewDate,
    startTime: p.startTime,
    endTime: p.endTime,
  }));

  const revalidatedConflicts = detectInterviewConflicts(
    proposalCheckItems,
    existingConflictItems,
    panelsMap,
    roomsMap
  );

  const hardErrors = revalidatedConflicts.filter((c) => c.severity === 'ERROR');
  if (hardErrors.length > 0) {
    throw new Error(`Cannot approve schedule proposal due to ${hardErrors.length} hard conflict(s): ${hardErrors[0].message}`);
  }

  const now = new Date();
  const createdInterviews = [];

  // Create Interview records
  for (const item of proposal.proposedInterviews) {
    const interview = await Interview.create({
      student: item.student,
      placementDrive: item.placementDrive,
      company: item.company,
      panel: item.panel,
      room: item.room,
      roundName: item.roundName,
      interviewDate: item.interviewDate,
      startTime: item.startTime,
      endTime: item.endTime,
      durationMinutes: item.durationMinutes,
      status: 'SCHEDULED',
      schedulingSource: 'Interview Scheduling Engine (Approved by Officer)',
      schedulingReason: item.reason,
      conflictStatus: 'NONE',
      proposedByAgent: true,
      humanApproved: true,
      approvedBy: new mongoose.Types.ObjectId(officerUserId),
      approvedAt: now,
    });
    createdInterviews.push(interview);

    // Update Application status
    await Application.findOneAndUpdate(
      { student: item.student, placementDrive: item.placementDrive },
      {
        status: 'INTERVIEW_SCHEDULED',
        statusUpdatedAt: now,
        officerRemarks: `Interview scheduled on ${item.interviewDate} at ${item.startTime} (${item.panelName})`,
      }
    );

    // Notify Student
    const studentDoc = await Student.findById(item.student);
    if (studentDoc) {
      await Notification.create({
        recipientUser: studentDoc.user,
        title: `Interview Scheduled — ${proposal.companyName || 'Placement Drive'}`,
        message: `Your ${item.roundName} is confirmed for ${item.interviewDate} at ${item.startTime}-${item.endTime} with ${item.panelName} in ${item.roomNumber}.`,
        type: 'INTERVIEW_INVITE',
        isRead: false,
      });
    }
  }

  // Update drive interviewScheduledCount
  const totalScheduled = await Interview.countDocuments({
    placementDrive: proposal.placementDrive,
    status: { $in: ['SCHEDULED', 'COMPLETED', 'EXCEPTION_AFFECTED'] },
  });
  await PlacementDrive.findByIdAndUpdate(proposal.placementDrive, {
    interviewScheduledCount: totalScheduled,
  });

  // Mark Proposal APPROVED
  proposal.status = 'APPROVED';
  proposal.approvedBy = new mongoose.Types.ObjectId(officerUserId);
  proposal.approvedAt = now;
  proposal.decisionNotes = decisionNotes || 'Approved by Placement Officer.';
  await proposal.save();

  // Audit Log
  await AgentAction.create({
    agentName: 'Placement Officer',
    actionType: 'APPROVE_SCHEDULE',
    reason: `Placement officer approved and committed ${createdInterviews.length} interviews for ${proposal.driveTitle}.`,
    status: 'SUCCESS',
    humanApproved: true,
    affectedEntitiesCount: createdInterviews.length,
    affectedSummary: `Committed ${createdInterviews.length} interviews to MongoDB and dispatched student notifications.`,
    inputData: { proposalId: proposal._id.toString(), proposalCode: proposal.proposalCode },
    outputData: { committedCount: createdInterviews.length },
    timestamp: now,
  });

  return {
    proposal,
    committedInterviewsCount: createdInterviews.length,
  };
}

/**
 * Rejects a proposed interview schedule.
 */
export async function rejectScheduleProposal(
  proposalId: string,
  officerUserId: string,
  reason?: string
): Promise<IScheduleProposal> {
  await connectToDatabase();

  const proposal = await ScheduleProposal.findById(proposalId);
  if (!proposal) {
    throw new Error('Schedule proposal not found.');
  }

  if (proposal.status !== 'PENDING') {
    throw new Error(`Schedule proposal has already been processed with status: ${proposal.status}`);
  }

  proposal.status = 'REJECTED';
  proposal.approvedBy = new mongoose.Types.ObjectId(officerUserId);
  proposal.approvedAt = new Date();
  proposal.decisionNotes = reason || 'Rejected by Placement Officer.';
  await proposal.save();

  await AgentAction.create({
    agentName: 'Placement Officer',
    actionType: 'REJECT_SCHEDULE',
    reason: `Placement officer rejected schedule proposal ${proposal.proposalCode}.`,
    status: 'SUCCESS',
    humanApproved: true,
    affectedEntitiesCount: proposal.proposedInterviews.length,
    affectedSummary: `Rejected schedule proposal with ${proposal.proposedInterviews.length} slots.`,
    inputData: { proposalId: proposal._id.toString(), reason },
    outputData: { status: 'REJECTED' },
    timestamp: new Date(),
  });

  return proposal;
}

/**
 * Scans all existing MongoDB interview records and detects active conflicts
 * (e.g. Panel A unavailable scenario).
 */
export async function getExistingScheduleConflicts(driveId?: string) {
  await connectToDatabase();

  const query: any = { status: { $ne: 'CANCELLED' } };
  if (driveId) {
    query.placementDrive = driveId;
  }

  const interviews = await Interview.find(query)
    .populate('student', 'usn')
    .populate('panel', 'name status statusReason availability')
    .populate('room', 'roomNumber building capacity equipment')
    .populate('placementDrive', 'title role')
    .lean();

  const panels = await Panel.find({}).lean();
  const rooms = await Room.find({}).lean();

  const panelsMap = new Map<string, IPanel>();
  panels.forEach((p) => panelsMap.set(p._id.toString(), p as unknown as IPanel));

  const roomsMap = new Map<string, IRoom>();
  rooms.forEach((r) => roomsMap.set(r._id.toString(), r as unknown as IRoom));

  const checkItems: ConflictCheckItem[] = interviews.map((i: any) => ({
    id: i._id.toString(),
    studentId: i.student?._id?.toString() || '',
    candidateName: i.student?.usn || 'Candidate',
    panelId: i.panel?._id?.toString() || '',
    panelName: i.panel?.name || 'Panel',
    roomId: i.room?._id?.toString() || '',
    roomNumber: i.room?.roomNumber || 'Room',
    interviewDate: i.interviewDate,
    startTime: i.startTime,
    endTime: i.endTime,
    status: i.status,
  }));

  const detectedConflicts = detectInterviewConflicts(
    checkItems,
    [],
    panelsMap,
    roomsMap
  );

  return {
    totalInterviews: interviews.length,
    totalConflicts: detectedConflicts.length,
    conflicts: detectedConflicts,
  };
}
