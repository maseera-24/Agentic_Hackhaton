import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { connectToDatabase } from '@/lib/db';
import { Approval } from '@/models/Approval';
import { Application } from '@/models/Application';
import { PlacementDrive } from '@/models/PlacementDrive';
import { AgentAction } from '@/models/AgentAction';

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'OFFICER') {
      return NextResponse.json(
        { success: false, error: 'Forbidden. Placement Officer credentials required.' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { approvalId, decision, decisionNotes } = body;

    if (!approvalId || !['APPROVE', 'REJECT'].includes(decision)) {
      return NextResponse.json(
        { success: false, error: 'approvalId and valid decision (APPROVE or REJECT) are required.' },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const approval = await Approval.findById(approvalId);
    if (!approval) {
      return NextResponse.json(
        { success: false, error: 'Approval request not found.' },
        { status: 404 }
      );
    }

    if (approval.status !== 'PENDING') {
      return NextResponse.json(
        { success: false, error: `Approval has already been processed with status: ${approval.status}` },
        { status: 400 }
      );
    }

    const now = new Date();
    const candidateIds = (approval.proposedResolution as any)?.candidateIds || [];
    const driveId = (approval.proposedResolution as any)?.driveId || approval.affectedEntityId;

    if (decision === 'APPROVE') {
      // 1. Commit status change to SHORTLISTED for selected application records
      let updatedCount = 0;
      if (candidateIds.length > 0) {
        const updateRes = await Application.updateMany(
          {
            _id: { $in: candidateIds },
            isEligible: true,
          },
          {
            $set: {
              status: 'SHORTLISTED',
              statusUpdatedAt: now,
              officerRemarks: decisionNotes || 'Shortlisted by Placement Officer.',
            },
          }
        );
        updatedCount = updateRes.modifiedCount;
      }

      // 2. Update PlacementDrive shortlistedCount
      if (driveId) {
        const totalShortlisted = await Application.countDocuments({
          placementDrive: driveId,
          status: 'SHORTLISTED',
        });
        await PlacementDrive.findByIdAndUpdate(driveId, {
          shortlistedCount: totalShortlisted,
        });
      }

      // 3. Mark approval APPROVED
      approval.status = 'APPROVED';
      approval.decidedBy = session.userId as any;
      approval.decidedAt = now;
      approval.decisionNotes = decisionNotes || 'Shortlist approved by Placement Officer.';
      await approval.save();

      // 4. Audit Log
      await AgentAction.create({
        agentName: 'Placement Officer',
        actionType: 'APPROVE_SHORTLIST',
        reason: `Officer approved candidate shortlist for ${approval.affectedEntityName}.`,
        status: 'SUCCESS',
        humanApproved: true,
        affectedEntitiesCount: updatedCount,
        affectedSummary: `${updatedCount} candidate(s) successfully marked as SHORTLISTED.`,
        inputData: { approvalId: approval._id.toString(), candidateIdsCount: candidateIds.length },
        outputData: { approvedCount: updatedCount },
        timestamp: now,
      });

      return NextResponse.json({
        success: true,
        message: `Successfully approved and committed ${updatedCount} candidates to SHORTLISTED stage.`,
        data: {
          approvalId: approval._id.toString(),
          status: 'APPROVED',
          shortlistedCount: updatedCount,
        },
      });
    } else {
      // REJECT
      approval.status = 'REJECTED';
      approval.decidedBy = session.userId as any;
      approval.decidedAt = now;
      approval.decisionNotes = decisionNotes || 'Shortlist request rejected by Placement Officer.';
      await approval.save();

      await AgentAction.create({
        agentName: 'Placement Officer',
        actionType: 'REJECT_SHORTLIST',
        reason: `Officer rejected shortlist request for ${approval.affectedEntityName}.`,
        status: 'SUCCESS',
        humanApproved: true,
        affectedEntitiesCount: candidateIds.length,
        affectedSummary: `Shortlist recommendation rejected by officer.`,
        inputData: { approvalId: approval._id.toString() },
        outputData: { status: 'REJECTED' },
        timestamp: now,
      });

      return NextResponse.json({
        success: true,
        message: 'Shortlist proposal rejected.',
        data: {
          approvalId: approval._id.toString(),
          status: 'REJECTED',
        },
      });
    }
  } catch (error: unknown) {
    console.error('Candidate approval error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to process candidate approval decision.',
      },
      { status: 500 }
    );
  }
}
