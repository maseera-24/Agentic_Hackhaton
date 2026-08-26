import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { connectToDatabase } from '@/lib/db';
import { PlacementDrive } from '@/models/PlacementDrive';
import { Approval } from '@/models/Approval';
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
    const { driveId, candidateIds, reason } = body;

    if (!driveId || !Array.isArray(candidateIds) || candidateIds.length === 0) {
      return NextResponse.json(
        { success: false, error: 'driveId and an array of candidateIds are required.' },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const drive = await PlacementDrive.findById(driveId).populate<{ company: { name: string } }>(
      'company'
    );
    if (!drive) {
      return NextResponse.json(
        { success: false, error: 'Placement drive not found.' },
        { status: 404 }
      );
    }

    const title = `Shortlist Approval: ${candidateIds.length} Candidates for ${drive.title}`;
    const desc =
      reason ||
      `Autonomous candidate matching recommended ${candidateIds.length} eligible candidates meeting technical skill thresholds and academic requirements.`;

    const approval = await Approval.create({
      type: 'SHORTLIST',
      title,
      description: desc,
      affectedEntityType: 'DRIVE',
      affectedEntityId: drive._id,
      affectedEntityName: drive.title,
      proposedResolution: {
        candidateIds,
        count: candidateIds.length,
        driveId: drive._id.toString(),
      },
      impactSummary: `${candidateIds.length} candidate(s) will be committed to SHORTLISTED stage and notified for assessments.`,
      status: 'PENDING',
      requestedByAgent: 'Candidate Matching & Ranking Engine',
    });

    // Audit Log in AgentAction
    await AgentAction.create({
      agentName: 'Candidate Matching & Ranking Engine',
      actionType: 'REQUEST_SHORTLIST_APPROVAL',
      reason: `Submitted ${candidateIds.length} candidates for human placement officer approval for ${drive.title}.`,
      status: 'REQUIRES_APPROVAL',
      humanApproved: false,
      affectedEntitiesCount: candidateIds.length,
      affectedSummary: `${candidateIds.length} candidates pending officer shortlist approval.`,
      inputData: { driveId, candidateIdsCount: candidateIds.length },
      outputData: { approvalId: approval._id.toString() },
      timestamp: new Date(),
    });

    return NextResponse.json({
      success: true,
      message: `${candidateIds.length} candidates submitted for shortlist approval.`,
      data: approval,
    });
  } catch (error: unknown) {
    console.error('Request shortlist error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to request shortlist approval.',
      },
      { status: 500 }
    );
  }
}
