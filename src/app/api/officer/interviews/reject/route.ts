import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { rejectScheduleProposal } from '@/lib/services/schedulingService';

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
    const { proposalId, reason } = body;

    if (!proposalId) {
      return NextResponse.json(
        { success: false, error: 'proposalId is required.' },
        { status: 400 }
      );
    }

    const proposal = await rejectScheduleProposal(proposalId, session.userId, reason);

    return NextResponse.json({
      success: true,
      message: `Schedule proposal ${proposal.proposalCode} rejected.`,
      data: proposal,
    });
  } catch (error: unknown) {
    console.error('Reject schedule error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to reject schedule proposal.',
      },
      { status: 500 }
    );
  }
}
