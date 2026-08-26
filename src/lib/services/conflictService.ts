import { IPanel } from '@/models/Panel';
import { IRoom } from '@/models/Room';

export interface ScheduleConflict {
  type:
    | 'PANEL_DOUBLE_BOOKED'
    | 'ROOM_DOUBLE_BOOKED'
    | 'STUDENT_DOUBLE_BOOKED'
    | 'PANEL_UNAVAILABLE'
    | 'ROOM_UNAVAILABLE'
    | 'ROOM_CAPACITY_EXCEEDED'
    | 'ROOM_EQUIPMENT_MISMATCH'
    | 'OUTSIDE_DRIVE_TIMELINE'
    | 'DUPLICATE_INTERVIEW';
  severity: 'ERROR' | 'WARNING' | 'INFO';
  message: string;
  affectedInterviewId?: string;
  affectedCandidateId?: string;
  affectedCandidateName?: string;
  affectedPanelId?: string;
  affectedPanelName?: string;
  affectedRoomId?: string;
  affectedRoomNumber?: string;
  suggestedResolution?: string;
}

export interface ConflictCheckItem {
  id?: string;
  studentId: string;
  candidateName?: string;
  panelId: string;
  panelName?: string;
  roomId: string;
  roomNumber?: string;
  interviewDate: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  driveId?: string;
  status?: string;
}

/**
 * Checks if two time intervals on the same date overlap.
 * Format: "HH:mm"
 */
export function isTimeOverlapping(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  return startA < endB && startB < endA;
}

/**
 * Validates a collection of interview slots and detects all hard and soft scheduling conflicts.
 */
export function detectInterviewConflicts(
  interviewsToCheck: ConflictCheckItem[],
  existingDatabaseInterviews: ConflictCheckItem[] = [],
  panelsMap: Map<string, IPanel> = new Map(),
  roomsMap: Map<string, IRoom> = new Map()
): ScheduleConflict[] {
  const conflicts: ScheduleConflict[] = [];

  // Combine to check cross-conflicts
  const allInterviews = [...interviewsToCheck];

  // 1. Check Panel and Room specific availability rules
  for (const item of interviewsToCheck) {
    const panel = panelsMap.get(item.panelId);
    if (panel) {
      if (panel.status === 'UNAVAILABLE') {
        conflicts.push({
          type: 'PANEL_UNAVAILABLE',
          severity: 'ERROR',
          message: `Panel ${panel.name} is currently marked UNAVAILABLE (${panel.statusReason || 'Lead unavailable'}).`,
          affectedInterviewId: item.id,
          affectedCandidateId: item.studentId,
          affectedCandidateName: item.candidateName,
          affectedPanelId: item.panelId,
          affectedPanelName: panel.name,
          suggestedResolution: 'Reallocate interview session to an active panel (e.g. Panel B or Panel C).',
        });
      }

      // Check slot availability override
      if (panel.availability && panel.availability.length > 0) {
        const slotAvail = panel.availability.find(
          (a) =>
            a.date === item.interviewDate &&
            isTimeOverlapping(item.startTime, item.endTime, a.startTime, a.endTime)
        );
        if (slotAvail && slotAvail.isAvailable === false) {
          conflicts.push({
            type: 'PANEL_UNAVAILABLE',
            severity: 'ERROR',
            message: `Panel ${panel.name} is unavailable for timeslot ${item.startTime}-${item.endTime} on ${item.interviewDate}.`,
            affectedInterviewId: item.id,
            affectedCandidateId: item.studentId,
            affectedCandidateName: item.candidateName,
            affectedPanelId: item.panelId,
            affectedPanelName: panel.name,
            suggestedResolution: 'Reschedule to panel available hours or assign alternative panel.',
          });
        }
      }
    }

    const room = roomsMap.get(item.roomId);
    if (room) {
      if (room.capacity < 2) {
        conflicts.push({
          type: 'ROOM_CAPACITY_EXCEEDED',
          severity: 'ERROR',
          message: `Room ${room.roomNumber} capacity (${room.capacity}) is insufficient for interview evaluation.`,
          affectedInterviewId: item.id,
          affectedRoomId: item.roomId,
          affectedRoomNumber: room.roomNumber,
          suggestedResolution: 'Assign standard interview room with capacity >= 4.',
        });
      }
    }
  }

  // 2. Check Overlaps against Existing DB Interviews
  for (let i = 0; i < interviewsToCheck.length; i++) {
    const a = interviewsToCheck[i];

    for (const b of existingDatabaseInterviews) {
      // Ignore same interview ID
      if (a.id && b.id && a.id === b.id) continue;
      if (a.interviewDate !== b.interviewDate) continue;

      if (isTimeOverlapping(a.startTime, a.endTime, b.startTime, b.endTime)) {
        // Panel Double Booking
        if (a.panelId === b.panelId) {
          conflicts.push({
            type: 'PANEL_DOUBLE_BOOKED',
            severity: 'ERROR',
            message: `Panel ${a.panelName || a.panelId} is already booked from ${b.startTime} to ${b.endTime} on ${b.interviewDate}.`,
            affectedInterviewId: a.id,
            affectedCandidateId: a.studentId,
            affectedCandidateName: a.candidateName,
            affectedPanelId: a.panelId,
            affectedPanelName: a.panelName,
            suggestedResolution: 'Select an available panel with zero time overlap.',
          });
        }

        // Room Double Booking
        if (a.roomId === b.roomId) {
          conflicts.push({
            type: 'ROOM_DOUBLE_BOOKED',
            severity: 'ERROR',
            message: `Room ${a.roomNumber || a.roomId} is already occupied by another session from ${b.startTime} to ${b.endTime}.`,
            affectedInterviewId: a.id,
            affectedCandidateId: a.studentId,
            affectedCandidateName: a.candidateName,
            affectedRoomId: a.roomId,
            affectedRoomNumber: a.roomNumber,
            suggestedResolution: 'Assign alternative unoccupied campus room.',
          });
        }

        // Student Double Booking
        if (a.studentId === b.studentId) {
          conflicts.push({
            type: 'STUDENT_DOUBLE_BOOKED',
            severity: 'ERROR',
            message: `Candidate ${a.candidateName || a.studentId} has another interview scheduled from ${b.startTime} to ${b.endTime}.`,
            affectedInterviewId: a.id,
            affectedCandidateId: a.studentId,
            affectedCandidateName: a.candidateName,
            suggestedResolution: 'Move candidate interview to non-overlapping timeslot.',
          });
        }
      }
    }
  }

  // 3. Check Intra-batch Overlaps
  for (let i = 0; i < interviewsToCheck.length; i++) {
    for (let j = i + 1; j < interviewsToCheck.length; j++) {
      const a = interviewsToCheck[i];
      const b = interviewsToCheck[j];

      if (a.interviewDate !== b.interviewDate) continue;

      if (isTimeOverlapping(a.startTime, a.endTime, b.startTime, b.endTime)) {
        if (a.panelId === b.panelId) {
          conflicts.push({
            type: 'PANEL_DOUBLE_BOOKED',
            severity: 'ERROR',
            message: `Panel double-booking within proposal for ${a.panelName || 'Panel'} at ${a.startTime}-${a.endTime}.`,
            affectedCandidateName: `${a.candidateName} & ${b.candidateName}`,
            affectedPanelName: a.panelName,
            suggestedResolution: 'Distribute across separate active panels.',
          });
        }
        if (a.roomId === b.roomId) {
          conflicts.push({
            type: 'ROOM_DOUBLE_BOOKED',
            severity: 'ERROR',
            message: `Room double-booking within proposal for ${a.roomNumber || 'Room'} at ${a.startTime}-${a.endTime}.`,
            affectedRoomNumber: a.roomNumber,
            suggestedResolution: 'Assign different campus interview rooms.',
          });
        }
        if (a.studentId === b.studentId) {
          conflicts.push({
            type: 'STUDENT_DOUBLE_BOOKED',
            severity: 'ERROR',
            message: `Candidate ${a.candidateName || 'Candidate'} assigned two simultaneous sessions at ${a.startTime}.`,
            affectedCandidateName: a.candidateName,
            suggestedResolution: 'Stagger candidate interview slots.',
          });
        }
      }
    }
  }

  return conflicts;
}
