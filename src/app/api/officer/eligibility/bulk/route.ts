import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { runBulkEligibilityCheck } from '@/lib/services/eligibilityService';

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

    const summary = await runBulkEligibilityCheck(driveId, session.userId);

    return NextResponse.json({
      success: true,
      message: `Bulk eligibility check completed: ${summary.eligibleCount} of ${summary.totalChecked} students eligible.`,
      data: summary,
    });
  } catch (error: unknown) {
    console.error('Bulk eligibility check error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to execute bulk eligibility check.',
      },
      { status: 500 }
    );
  }
}
