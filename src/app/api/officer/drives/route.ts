import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { connectToDatabase } from '@/lib/db';
import { PlacementDrive } from '@/models/PlacementDrive';
import { Company } from '@/models/Company';
import { JobDescription } from '@/models/JobDescription';

export async function GET() {
  try {
    const session = await getSession();
    if (!session || session.role !== 'OFFICER') {
      return NextResponse.json(
        { success: false, error: 'Forbidden. Placement Officer credentials required.' },
        { status: 403 }
      );
    }

    await connectToDatabase();

    const drives = await PlacementDrive.find({})
      .populate('company', 'name code industry tier website logoUrl')
      .populate('jobDescription', 'requiredSkills preferredSkills eligibility interviewRounds')
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({
      success: true,
      data: drives.map((d: any) => ({
        id: d._id.toString(),
        title: d.title,
        companyName: d.company?.name || 'Company',
        companyTier: d.company?.tier || 'TIER_1',
        role: d.role,
        packageLpa: d.packageLpa,
        location: d.location,
        status: d.status,
        deadline: d.applicationDeadline,
        driveDate: d.driveDate,
        applicationCount: d.applicationCount || 0,
        eligibleCount: d.eligibleCount || 0,
        shortlistedCount: d.shortlistedCount || 0,
        requiredSkills: d.jobDescription?.requiredSkills || [],
        minCgpa: d.jobDescription?.eligibility?.minCgpa || 7.0,
        allowedBranches: d.jobDescription?.eligibility?.allowedBranches || [],
        interviewRounds: d.jobDescription?.interviewRounds || [],
        createdAt: d.createdAt,
      })),
    });
  } catch (error: unknown) {
    console.error('Fetch drives error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch placement drives.' },
      { status: 500 }
    );
  }
}
