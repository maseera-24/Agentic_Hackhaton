import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { getInstitutionalAnalytics } from '@/lib/services/analyticsService';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'OFFICER') {
      return NextResponse.json(
        { success: false, error: 'Forbidden. Placement Officer credentials required.' },
        { status: 403 }
      );
    }

    const data = await getInstitutionalAnalytics();

    return NextResponse.json({
      success: true,
      data,
    });
  } catch (error: unknown) {
    console.error('Analytics fetch error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to retrieve analytics.',
      },
      { status: 500 }
    );
  }
}
