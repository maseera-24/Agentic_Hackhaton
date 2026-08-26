import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { connectToDatabase } from '@/lib/db';
import { AgentAction } from '@/models/AgentAction';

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
    const limit = parseInt(searchParams.get('limit') || '50') || 50;

    await connectToDatabase();

    const actions = await AgentAction.find({})
      .sort({ timestamp: -1 })
      .limit(limit)
      .lean();

    return NextResponse.json({
      success: true,
      data: actions,
    });
  } catch (error: unknown) {
    console.error('Fetch agent activity error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch agent activities.' },
      { status: 500 }
    );
  }
}
