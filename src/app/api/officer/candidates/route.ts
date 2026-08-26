import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { connectToDatabase } from '@/lib/db';
import { Application } from '@/models/Application';
import { Student } from '@/models/Student';
import { PlacementDrive } from '@/models/PlacementDrive';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'OFFICER') {
      return NextResponse.json(
        { success: false, error: 'Forbidden. Placement Officer credentials required.' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const driveId = searchParams.get('driveId');

    await connectToDatabase();

    const query: any = {};
    if (driveId) {
      query.placementDrive = driveId;
    }

    const applications = await Application.find(query)
      .populate({
        path: 'student',
        populate: { path: 'user', select: 'name email avatarUrl' },
      })
      .populate('placementDrive', 'title role packageLpa status')
      .populate('company', 'name code tier')
      .sort({ rank: 1, matchScore: -1 })
      .lean();

    const candidates = applications.map((app: any) => {
      const s = app.student || {};
      const u = s.user || {};

      return {
        id: app._id.toString(),
        studentId: s._id?.toString() || '',
        name: u.name || 'Student Candidate',
        email: u.email || '',
        usn: s.usn || '',
        branch: s.branch || '',
        cgpa: s.cgpa || 0,
        activeBacklogs: s.activeBacklogs || 0,
        graduationYear: s.graduationYear || 2026,
        skills: s.skills || [],
        projects: s.projects || [],
        certifications: s.certifications || [],
        driveId: app.placementDrive?._id?.toString() || '',
        driveTitle: app.placementDrive?.title || '',
        companyName: app.company?.name || '',
        isEligible: app.isEligible,
        eligibilityReason: app.eligibilityReason,
        failedRules: app.failedRules || [],
        status: app.status,
        matchScore: app.matchScore || 0,
        matchedSkills: app.matchedSkills || [],
        missingSkills: app.missingSkills || [],
        scoreBreakdown: app.scoreBreakdown || {
          skillsScore: 0,
          cgpaScore: 0,
          projectsScore: 0,
          certsScore: 0,
        },
        rank: app.rank || null,
        shortlistRecommendation: app.shortlistRecommendation || false,
        explanation: app.explanation || '',
        appliedAt: app.appliedAt,
      };
    });

    return NextResponse.json({
      success: true,
      data: candidates,
    });
  } catch (error: unknown) {
    console.error('Fetch candidates error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch candidate applications.' },
      { status: 500 }
    );
  }
}
