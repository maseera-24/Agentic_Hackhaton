import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { rankCandidatesForDrive } from '@/lib/services/rankingService';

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
    const { driveId } = body;

    if (!driveId) {
      return NextResponse.json(
        { success: false, error: 'Placement Drive ID is required.' },
        { status: 400 }
      );
    }

    const rankSummary = await rankCandidatesForDrive(driveId, session.userId);

    return NextResponse.json({
      success: true,
      message: `Successfully calculated match scores and ranked ${rankSummary.totalRanked} candidates.`,
      data: rankSummary,
    });
  } catch (error: unknown) {
    console.error('Candidate ranking error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to calculate candidate rankings.',
      },
      { status: 500 }
    );
  }
}
