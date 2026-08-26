import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { connectToDatabase } from '@/lib/db';
import { Student } from '@/models/Student';
import { checkSingleStudentEligibility } from '@/lib/services/eligibilityService';

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized. Authentication session required.' },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { studentId, driveId } = body;

    if (!studentId || !driveId) {
      return NextResponse.json(
        { success: false, error: 'Both studentId and driveId are required.' },
        { status: 400 }
      );
    }

    await connectToDatabase();

    // If logged in as student, ensure student can only query own profile
    if (session.role === 'STUDENT') {
      const student = await Student.findOne({ user: session.userId });
      if (!student || student._id.toString() !== studentId) {
        return NextResponse.json(
          { success: false, error: 'Forbidden. Students can only query their own eligibility.' },
          { status: 403 }
        );
      }
    }

    const result = await checkSingleStudentEligibility(studentId, driveId);

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error: unknown) {
    console.error('Check eligibility error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to evaluate candidate eligibility.',
      },
      { status: 500 }
    );
  }
}
