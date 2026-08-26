import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { finalizeApprovedSchedule } from '@/lib/services/schedulingService';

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
    const { proposalId, decisionNotes } = body;

    if (!proposalId) {
      return NextResponse.json(
        { success: false, error: 'proposalId is required.' },
        { status: 400 }
      );
    }

    const result = await finalizeApprovedSchedule(proposalId, session.userId, decisionNotes);

    return NextResponse.json({
      success: true,
      message: `Schedule approved! ${result.committedInterviewsCount} interviews committed and candidates notified.`,
      data: result,
    });
  } catch (error: unknown) {
    console.error('Approve schedule error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to approve schedule proposal.',
      },
      { status: 500 }
    );
  }
}
