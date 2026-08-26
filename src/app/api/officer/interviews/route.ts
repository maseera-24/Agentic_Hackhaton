import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { connectToDatabase } from '@/lib/db';
import { Interview } from '@/models/Interview';
import { Panel } from '@/models/Panel';
import { Room } from '@/models/Room';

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
    const date = searchParams.get('date');
    const status = searchParams.get('status');

    await connectToDatabase();

    const query: any = {};
    if (driveId) query.placementDrive = driveId;
    if (date) query.interviewDate = date;
    if (status && status !== 'ALL') query.status = status;

    const interviews = await Interview.find(query)
      .populate({
        path: 'student',
        populate: { path: 'user', select: 'name email' },
      })
      .populate('placementDrive', 'title role packageLpa')
      .populate('company', 'name code tier')
      .populate('panel', 'name code specialization status statusReason')
      .populate('room', 'roomNumber building capacity equipment')
      .sort({ interviewDate: 1, startTime: 1 })
      .lean();

    const data = interviews.map((i: any) => ({
      id: i._id.toString(),
      studentId: i.student?._id?.toString() || '',
      studentName: i.student?.user?.name || 'Student Candidate',
      studentUsn: i.student?.usn || '',
      studentEmail: i.student?.user?.email || '',
      driveId: i.placementDrive?._id?.toString() || '',
      driveTitle: i.placementDrive?.title || '',
      companyName: i.company?.name || '',
      panelId: i.panel?._id?.toString() || '',
      panelName: i.panel?.name || 'Panel',
      panelStatus: i.panel?.status || 'ACTIVE',
      panelSpecialization: i.panel?.specialization || [],
      roomId: i.room?._id?.toString() || '',
      roomNumber: i.room?.roomNumber || 'Room',
      roomBuilding: i.room?.building || '',
      roundName: i.roundName,
      interviewDate: i.interviewDate,
      startTime: i.startTime,
      endTime: i.endTime,
      durationMinutes: i.durationMinutes,
      status: i.status,
      isException: i.isException || i.panel?.status === 'UNAVAILABLE',
      exceptionType: i.exceptionType || (i.panel?.status === 'UNAVAILABLE' ? 'PANEL_UNAVAILABLE' : undefined),
      exceptionMessage: i.exceptionMessage || (i.panel?.status === 'UNAVAILABLE' ? 'Panel A is unavailable. Needs resolution.' : undefined),
      schedulingReason: i.schedulingReason || '',
      conflictStatus: i.conflictStatus || (i.panel?.status === 'UNAVAILABLE' ? 'CONFLICT' : 'NONE'),
      createdAt: i.createdAt,
    }));

    return NextResponse.json({
      success: true,
      data,
    });
  } catch (error: unknown) {
    console.error('Fetch interviews error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch interview schedules.' },
      { status: 500 }
    );
  }
}
