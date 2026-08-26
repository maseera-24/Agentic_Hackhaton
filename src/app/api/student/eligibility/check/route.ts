import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { connectToDatabase } from '@/lib/db';
import { Student } from '@/models/Student';
import { checkSingleStudentEligibility } from '@/lib/services/eligibilityService';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'STUDENT') {
      return NextResponse.json(
        { success: false, error: 'Forbidden. Student credentials required.' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const driveId = searchParams.get('driveId');

    if (!driveId) {
      return NextResponse.json(
        { success: false, error: 'driveId parameter is required.' },
        { status: 400 }
      );
    }

    await connectToDatabase();

    // Look up student by logged in user ID
    const student = await Student.findOne({ user: session.userId });
    if (!student) {
      return NextResponse.json(
        { success: false, error: 'Student profile not linked to user account.' },
        { status: 404 }
      );
    }

    const result = await checkSingleStudentEligibility(student._id.toString(), driveId);

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error: unknown) {
    console.error('Student check eligibility error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to evaluate eligibility.',
      },
      { status: 500 }
    );
  }
}
