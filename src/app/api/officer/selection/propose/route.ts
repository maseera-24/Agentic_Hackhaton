import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { proposeFinalSelection } from '@/lib/services/selectionService';

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'OFFICER') {
      return NextResponse.json(
        { success: false, error: 'Forbidden. Placement Officer credentials required.' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { driveId, candidateIds } = body;

    if (!driveId) {
      return NextResponse.json(
        { success: false, error: 'driveId parameter is required.' },
        { status: 400 }
      );
    }

    const approval = await proposeFinalSelection(driveId, candidateIds, session.userId);

    return NextResponse.json({
      success: true,
      message: 'Final selection proposal formulated. Human officer approval required before offer letters are released.',
      data: approval,
    });
  } catch (error: unknown) {
    console.error('Propose final selection error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to generate final selection proposal.',
      },
      { status: 500 }
    );
  }
}
