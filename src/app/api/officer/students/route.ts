import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { connectToDatabase } from '@/lib/db';
import { Student } from '@/models/Student';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'OFFICER') {
      return NextResponse.json(
        { success: false, error: 'Forbidden. Placement Officer credentials required.' },
        { status: 403 }
      );
    }

    await connectToDatabase();
    const students = await Student.find({})
      .populate('user', 'name email phone avatar')
      .sort({ cgpa: -1 })
      .lean();

    return NextResponse.json({
      success: true,
      data: students.map((s: any) => ({
        id: s._id.toString(),
        name: s.user?.name || s.usn,
        email: s.user?.email,
        phone: s.user?.phone,
        usn: s.usn,
        branch: s.branch,
        graduationYear: s.graduationYear,
        cgpa: s.cgpa,
        tenthPercentage: s.tenthPercentage,
        twelfthPercentage: s.twelfthPercentage,
        activeBacklogs: s.activeBacklogs,
        historyOfBacklogs: s.historyOfBacklogs,
        isPlaced: s.isPlaced,
        placedCompany: s.placedCompany,
        placedPackageLpa: s.placedPackageLpa,
        skillsCount: s.skills?.length || 0,
        skills: s.skills || [],
        placementReadinessScore: s.placementReadinessScore || 75,
      })),
    });
  } catch (error: unknown) {
    console.error('Students directory fetch error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to retrieve students.',
      },
      { status: 500 }
    );
  }
}
