import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { generateProposedSchedule } from '@/lib/services/schedulingService';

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
    const { driveId, dateStr } = body;

    if (!driveId) {
      return NextResponse.json(
        { success: false, error: 'Placement Drive ID is required.' },
        { status: 400 }
      );
    }

    const proposal = await generateProposedSchedule(driveId, {
      dateStr,
      officerUserId: session.userId,
    });

    return NextResponse.json({
      success: true,
      message: `Generated schedule proposal (${proposal.proposedInterviews.length} slots proposed).`,
      data: proposal,
    });
  } catch (error: unknown) {
    console.error('Generate schedule proposal error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to generate schedule proposal.',
      },
      { status: 500 }
    );
  }
}
