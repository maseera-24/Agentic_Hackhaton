import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { getStudentDashboardData } from '@/lib/services/studentService';

export async function GET() {
  try {
    const session = await getSession();

    if (!session || session.role !== 'STUDENT') {
      return NextResponse.json(
        { success: false, error: 'Forbidden. Student credentials required.' },
        { status: 403 }
      );
    }

    const data = await getStudentDashboardData(session.userId);

    if (!data) {
      return NextResponse.json(
        { success: false, error: 'Student profile not found.' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data,
    });
  } catch (error: unknown) {
    console.error('Error fetching student dashboard data:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unable to load student dashboard data.',
      },
      { status: 500 }
    );
  }
}
