import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { getExistingScheduleConflicts } from '@/lib/services/schedulingService';

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'OFFICER') {
      return NextResponse.json(
        { success: false, error: 'Forbidden. Placement Officer credentials required.' },
        { status: 403 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const { driveId } = body;

    const result = await getExistingScheduleConflicts(driveId);

    return NextResponse.json({
      success: true,
      message: `Conflict check complete. ${result.totalConflicts} conflict(s) detected across ${result.totalInterviews} interviews.`,
      data: result,
    });
  } catch (error: unknown) {
    console.error('Check conflicts error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to check schedule conflicts.',
      },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  return POST(req);
}
