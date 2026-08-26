import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { connectToDatabase } from '@/lib/db';
import { ScheduleProposal } from '@/models/ScheduleProposal';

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
    if (driveId) query.placementDrive = driveId;

    const proposals = await ScheduleProposal.find(query)
      .populate('placementDrive', 'title role packageLpa')
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({
      success: true,
      data: proposals,
    });
  } catch (error: unknown) {
    console.error('Fetch schedule proposals error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch schedule proposals.' },
      { status: 500 }
    );
  }
}
