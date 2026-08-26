import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { connectToDatabase } from '@/lib/db';
import { Notification } from '@/models/Notification';
import mongoose from 'mongoose';

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const { notificationId, markAll } = body;

    await connectToDatabase();

    if (markAll) {
      await Notification.updateMany(
        { recipientUser: new mongoose.Types.ObjectId(session.userId), isRead: false },
        { isRead: true }
      );
      return NextResponse.json({ success: true, message: 'All notifications marked as read.' });
    }

    if (notificationId) {
      await Notification.findOneAndUpdate(
        {
          _id: new mongoose.Types.ObjectId(notificationId),
          recipientUser: new mongoose.Types.ObjectId(session.userId),
        },
        { isRead: true }
      );
      return NextResponse.json({ success: true, message: 'Notification marked as read.' });
    }

    return NextResponse.json({ success: false, error: 'Invalid parameters.' }, { status: 400 });
  } catch (error: unknown) {
    console.error('Mark notification read error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update notification.',
      },
      { status: 500 }
    );
  }
}
