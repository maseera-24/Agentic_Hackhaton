import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { getOfficerDashboardData } from '@/lib/services/officerService';

export async function GET() {
  try {
    const session = await getSession();

    if (!session || session.role !== 'OFFICER') {
      return NextResponse.json(
        { success: false, error: 'Forbidden. Placement Officer credentials required.' },
        { status: 403 }
      );
    }

    const data = await getOfficerDashboardData();

    return NextResponse.json({
      success: true,
      data,
    });
  } catch (error: unknown) {
    console.error('Error fetching officer dashboard data:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unable to load officer dashboard data.',
      },
      { status: 500 }
    );
  }
}
