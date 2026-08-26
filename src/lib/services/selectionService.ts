import mongoose from 'mongoose';
import { connectToDatabase } from '@/lib/db';
import { PlacementDrive } from '@/models/PlacementDrive';
import { Application } from '@/models/Application';
import { Student } from '@/models/Student';
import { Approval, IApproval } from '@/models/Approval';
import { Notification } from '@/models/Notification';
import { AgentAction } from '@/models/AgentAction';

export interface SelectedCandidateSummary {
  studentId: string;
  applicationId: string;
  studentName: string;
  studentUsn: string;
  studentEmail: string;
  branch: string;
  cgpa: number;
  matchScore: number;
  offeredRole: string;
  packageLpa: number;
}

/**
 * Evaluates shortlisted / interviewed candidates for a drive and creates a PENDING Final Selection approval proposal.
 */
export async function proposeFinalSelection(
  driveId: string,
  candidateIds?: string[],
  officerUserId?: string
): Promise<IApproval> {
  await connectToDatabase();

  let targetDriveId = driveId;
  if (!mongoose.Types.ObjectId.isValid(driveId)) {
    const drive = await PlacementDrive.findOne({
      $or: [{ title: new RegExp(driveId, 'i') }, { role: new RegExp(driveId, 'i') }],
    });
    if (!drive) throw new Error(`Placement drive "${driveId}" not found.`);
    targetDriveId = drive._id.toString();
  }

  const drive = await PlacementDrive.findById(targetDriveId).populate('company', 'name').lean();
  if (!drive) throw new Error('Placement drive not found.');

  // Find candidate applications for this drive
  let appQuery: any = {
    placementDrive: drive._id,
    status: { $in: ['SHORTLISTED', 'INTERVIEW_SCHEDULED', 'ASSESSMENT', 'ELIGIBLE'] },
  };

  if (candidateIds && candidateIds.length > 0) {
    const objectIds = candidateIds.map((id) => new mongoose.Types.ObjectId(id));
    appQuery.student = { $in: objectIds };
  }

  const applications = await Application.find(appQuery)
    .populate({
      path: 'student',
      populate: { path: 'user', select: 'name email' },
    })
    .sort({ matchScore: -1 })
    .limit(candidateIds?.length || 5)
    .lean();

  if (applications.length === 0) {
    throw new Error('No eligible or shortlisted candidates found for final offer selection.');
  }

  const selectedCandidates: SelectedCandidateSummary[] = applications.map((app: any) => ({
    studentId: app.student?._id?.toString() || '',
    applicationId: app._id.toString(),
    studentName: app.student?.user?.name || app.student?.usn || 'Candidate',
    studentUsn: app.student?.usn || '',
    studentEmail: app.student?.user?.email || '',
    branch: app.student?.branch || 'Engineering',
    cgpa: app.student?.cgpa || 8.0,
    matchScore: app.matchScore || 85,
    offeredRole: drive.role,
    packageLpa: drive.packageLpa,
  }));

  const companyName = (drive.company as any)?.name || 'Company';
  const namesPreview = selectedCandidates.map((c) => c.studentName).slice(0, 3).join(', ');

  const approval = await Approval.create({
    type: 'FINAL_SELECTION' as const,
    title: `Final Selection & Offer Letter Release: ${selectedCandidates.length} Offers for ${companyName}`,
    description: `Autonomous evaluation selected top ${selectedCandidates.length} candidate(s) based on interview assessments and skill rankings for ${drive.role} (₹${drive.packageLpa} LPA).`,
    affectedEntityType: 'DRIVE' as const,
    affectedEntityId: drive._id,
    affectedEntityName: `${companyName} — ${drive.title}`,
    impactSummary: `${selectedCandidates.length} candidates (${namesPreview}${selectedCandidates.length > 3 ? ' +' + (selectedCandidates.length - 3) + ' more' : ''}) will receive formal Offer Letters and status updated to Placed.`,
    status: 'PENDING' as const,
    requestedByAgent: 'Autonomous Offer Management Agent',
    proposedResolution: {
      driveId: drive._id.toString(),
      companyName,
      role: drive.role,
      packageLpa: drive.packageLpa,
      candidates: selectedCandidates,
    },
  });

  // Audit Log
  await AgentAction.create({
    agentName: 'Autonomous Offer Management Agent',
    actionType: 'PROPOSE_FINAL_SELECTION',
    reason: `Formulated final selection proposal for ${selectedCandidates.length} candidates for ${companyName}.`,
    status: 'REQUIRES_APPROVAL',
    humanApproved: false,
    affectedEntitiesCount: selectedCandidates.length,
    affectedSummary: `Generated offer release proposal for ${selectedCandidates.length} students at ₹${drive.packageLpa} LPA.`,
    inputData: { driveId: drive._id.toString(), candidateCount: selectedCandidates.length },
    outputData: { approvalId: approval._id.toString() },
    timestamp: new Date(),
  });

  return approval;
}

/**
 * Executes human approval for final selections, updates student placement status, and sends offer notifications.
 */
export async function executeFinalSelectionApproval(
  approvalId: string,
  officerUserId: string,
  decisionNotes?: string
): Promise<{
  success: boolean;
  offeredCount: number;
  message: string;
}> {
  await connectToDatabase();

  const approval = await Approval.findById(approvalId);
  if (!approval) {
    throw new Error('Final selection approval record not found.');
  }

  if (approval.status !== 'PENDING') {
    throw new Error(`Approval has already been decided with status: ${approval.status}`);
  }

  const resData = approval.proposedResolution as any;
  const candidates: SelectedCandidateSummary[] = resData?.candidates || [];

  if (candidates.length === 0) {
    throw new Error('Approval record does not contain candidate offer data.');
  }

  const now = new Date();
  let updatedCount = 0;

  for (const c of candidates) {
    // 1. Update Application status
    await Application.findByIdAndUpdate(c.applicationId, {
      status: 'SELECTED',
      statusUpdatedAt: now,
    });

    // 2. Update Student status
    const student = await Student.findByIdAndUpdate(c.studentId, {
      placementStatus: 'PLACED',
      placedCompany: resData.companyName,
      placedPackage: c.packageLpa,
    });

    // 3. Dispatch Official In-App Offer Notification
    if (student && student.user) {
      await Notification.create({
        recipientUser: student.user,
        title: `🎉 Congratulations! Official Offer from ${resData.companyName}`,
        message: `You have been officially selected for the position of ${resData.role} with an offered package of ₹${c.packageLpa} LPA. Check your email and student portal for onboarding details.`,
        type: 'SUCCESS',
        isRead: false,
        actionUrl: '/student/applications',
        relatedEntityType: 'DRIVE',
        relatedEntityId: new mongoose.Types.ObjectId(resData.driveId),
      });
    }

    updatedCount++;
  }

  // 4. Update Drive Selected Count
  if (resData.driveId) {
    await PlacementDrive.findByIdAndUpdate(resData.driveId, {
      $inc: { selectedCount: updatedCount },
    });
  }

  // 5. Update Approval Record
  approval.status = 'APPROVED';
  approval.decidedBy = new mongoose.Types.ObjectId(officerUserId);
  approval.decidedAt = now;
  approval.decisionNotes = decisionNotes || 'Approved by Placement Officer. Final offers released.';
  await approval.save();

  // 6. Audit Log
  await AgentAction.create({
    agentName: 'Placement Officer',
    actionType: 'RELEASE_OFFER_LETTERS',
    reason: `Placement Officer approved final selection of ${updatedCount} candidates for ${resData.companyName}.`,
    status: 'SUCCESS',
    humanApproved: true,
    affectedEntitiesCount: updatedCount,
    affectedSummary: `Committed ${updatedCount} student offers to MongoDB and dispatched official offer release notifications.`,
    inputData: { approvalId: approval._id.toString(), driveId: resData.driveId },
    outputData: { offeredCount: updatedCount, companyName: resData.companyName },
    timestamp: now,
  });

  return {
    success: true,
    offeredCount: updatedCount,
    message: `Successfully released ${updatedCount} official offer(s) for ${resData.companyName} and notified candidates.`,
  };
}
