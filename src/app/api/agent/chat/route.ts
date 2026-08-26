import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { connectToDatabase } from '@/lib/db';
import { AgentConversation } from '@/models/AgentConversation';
import { executeAgentChat } from '@/lib/ai/agentService';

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
    const { message, conversationId } = body;

    if (!message || typeof message !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Message string is required.' },
        { status: 400 }
      );
    }

    await connectToDatabase();

    // Find or create conversation
    let convId = conversationId;
    if (!convId) {
      const conv = await AgentConversation.create({
        user: session.userId,
        role: session.role,
        title: message.slice(0, 40) + '...',
        messages: [],
      });
      convId = conv._id.toString();
    }

    const result = await executeAgentChat(
      session.userId,
      session.role,
      message,
      convId
    );

    return NextResponse.json({
      success: true,
      data: {
        response: result.response,
        toolCalls: result.toolCalls,
        requiresApproval: result.requiresApproval,
        conversationId: convId,
      },
    });
  } catch (error: unknown) {
    console.error('Agent chat route error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Agent execution failed.',
      },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized.' },
        { status: 401 }
      );
    }

    await connectToDatabase();
    const conversations = await AgentConversation.find({ user: session.userId })
      .sort({ updatedAt: -1 })
      .limit(15)
      .lean();

    return NextResponse.json({
      success: true,
      data: conversations,
    });
  } catch (error: unknown) {
    console.error('Fetch agent conversations error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch conversations.' },
      { status: 500 }
    );
  }
}
