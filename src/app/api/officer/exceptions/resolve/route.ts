import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { generateExceptionResolutionProposal } from '@/lib/services/exceptionService';

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'OFFICER') {
      return NextResponse.json(
        { success: false, error: 'Forbidden. Placement Officer credentials required.' },
        { status: 403 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const { panelId } = body;

    const proposal = await generateExceptionResolutionProposal(panelId, session.userId);

    return NextResponse.json({
      success: true,
      message: 'Autonomous resolution proposal generated. Human officer approval required to commit reallocations.',
      data: proposal,
    });
  } catch (error: unknown) {
    console.error('Resolve exception proposal error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to generate exception resolution proposal.',
      },
      { status: 500 }
    );
  }
}
