import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { connectToDatabase } from '@/lib/db';
import { Panel } from '@/models/Panel';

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
    const panels = await Panel.find({}).sort({ name: 1 }).lean();

    return NextResponse.json({
      success: true,
      data: panels.map((p: any) => ({
        id: p._id.toString(),
        name: p.name,
        code: p.code,
        members: p.members || [],
        specialization: p.specialization || [],
        maxDailyInterviews: p.maxDailyInterviews,
        status: p.status,
        statusReason: p.statusReason,
        availability: p.availability || [],
      })),
    });
  } catch (error: unknown) {
    console.error('Panels fetch error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to retrieve panels.',
      },
      { status: 500 }
    );
  }
}
