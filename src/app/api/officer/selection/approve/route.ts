import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { executeFinalSelectionApproval } from '@/lib/services/selectionService';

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
    const { approvalId, decisionNotes } = body;

    if (!approvalId) {
      return NextResponse.json(
        { success: false, error: 'approvalId parameter is required.' },
        { status: 400 }
      );
    }

    const result = await executeFinalSelectionApproval(approvalId, session.userId, decisionNotes);

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error: unknown) {
    console.error('Approve final selection error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to approve final selection.',
      },
      { status: 500 }
    );
  }
}
